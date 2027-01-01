// NODI COSTRUTTIVI, seconda parte: aperture, tetti, giunti, scale. Voci del catalogo (37-libreria.js), una per variante. Motore, senza pagina.
// Come nella prima parte (37-libreria-nodi-terra.js) lo schema viene dalla fonte e gli strati dalle stratigrafie di {{NOME}}: nessuno spessore di strato è
// scritto nel disegno, tutto si ricava da n.ruolo.strati cercando ogni strato per quello che è (isolante, portante, guaina).
// Spalle, telaio della porta interna, persiana e giunto nel muro sono sezioni orizzontali, con l'esterno in alto: lo dice la nota.
// Gli aiuti comuni di segno sono in 37-dettagli.js; quelli qui sotto servono solo a questo file.

// come libNodo, che in questo punto non c'è ancora
const naltNodo = (nome, titolo, [w, h], ruoli, disegno, altro = {}) => [nome, titolo, 'nodi', w, h, 'DETTAGLI', 'dettaglio',
  (l, scelte) => disegno(l, nosRisolvi(nome, ruoli, scelte)), { vista: 'sezione', ruoli, ...altro }];
const NALT_INDICATIVE = 'misure indicative, non scritte nella fonte', NALT_PIANTA = 'Sezione orizzontale, con l\'esterno in alto; ' + NALT_INDICATIVE;

// ---------- gli strati di un nodo ----------
const naltGenere = s => mtrDi(s.materiale).categoria;
// naltTrova(posti, prova) -> il primo strato che passa la prova, con il suo posto i; se non c'è, uno di spessore zero prima di tutti (i: -1)
const naltTrova = (posti, prova) => { const i = posti.findIndex(prova); return i < 0 ? { ...posti[0], i, a: posti[0].da, spessore: 0 } : { ...posti[i], i }; };
// l'isolante che conta: il più spesso, se ce n'è più d'uno
const naltIsolante = posti => { const isolanti = posti.filter(s => naltGenere(s) === 'isolanti'), spesso = Math.max(0, ...isolanti.map(s => s.spessore)); return naltTrova(posti, s => isolanti.includes(s) && s.spessore === spesso); };
const naltGuaina = posti => naltTrova(posti, s => s.materiale === 'GUAINA');
// lo strato che porta: il più spesso fra murature, calcestruzzi e legno che viene dopo il posto dato
const naltPorta = (posti, dopo) => posti.map((s, i) => ({ ...s, i })).filter(s => s.i > dopo && ['murature', 'calcestruzzi', 'legno'].includes(naltGenere(s))).reduce((m, s) => (s.spessore > m.spessore ? s : m), { ...posti[posti.length - 1], i: posti.length - 1, spessore: 0 });
// naltMuro(strati) -> { p, iso, porta, est, mezzo, int, s, paramento }: dall'esterno, che sta a zero, verso l'interno
function naltMuro(strati) {
  const p = detPosti(strati), iso = naltIsolante(p), porta = naltPorta(p, iso.i), est = p.slice(0, Math.max(0, iso.i));
  return { p, iso, porta, est, mezzo: p.slice(iso.i + 1, porta.i), int: p.slice(porta.i + 1), s: detSpesso(strati), paramento: est.find(s => naltGenere(s) === 'murature') || null, cappotto: est.every(s => naltGenere(s) === 'malte') };
}
const naltIlCappotto = m => (m.cappotto ? 'Il cappotto' : 'L\'isolante');
// naltTetto(strati) -> { p, iso, gua, porta, sopra, mezzo, sotto, s }: dall'alto, che sta a zero, verso il basso
function naltTetto(strati) {
  const p = detPosti(strati), iso = naltIsolante(p), gua = naltGuaina(p), porta = naltPorta(p, iso.i);
  return { p, iso, gua, porta, sopra: p.slice(0, Math.max(0, iso.i)), mezzo: p.slice(iso.i + 1, porta.i), sotto: p.slice(porta.i + 1), s: detSpesso(strati) };
}
// a che profondità si disegna il telo i: più teli nello stesso punto si scostano di 0,9 mm di carta, se no se ne vedrebbe uno solo
function naltTelo(posti, i, l) {
  const c = (posti[i].da + posti[i].a) / 2, pari = posti.map((s, k) => k).filter(k => mtrDi(posti[k].materiale).linea && Math.abs((posti[k].da + posti[k].a) / 2 - c) < 1e-3);
  return c + (pari.indexOf(i) - (pari.length - 1) / 2) * detMm(0.9, l);
}

// ---------- il foglio su cui si disegna un nodo ----------
// naltTavola(l, f) -> i modi di disegnare. f porta i punti del nodo in quelli del disegno: serve a girare una sezione in pianta o lungo una falda.
//   taglio(a, b)    dove il nodo si interrompe: va detto per primo, perché i pezzi lì non hanno bordo
//   pezzo, rett, telo, stesi, inpiedi, vista, pieno, tondo      i segni; nota('sx' | 'dx', testo, punta)      un richiamo: il posto lo sceglie fine(); senza testo non c'è (nosDi)
function naltTavola(l, f = p => p, base = { segni: [], note: [], tagli: [] }) {
  const { segni, note, tagli } = base, zero = f([0, 0]), carta = 1000 / l;
  const gira = g => { const a = pMeno(f([Math.cos(disRad(g)), Math.sin(disRad(g))]), zero); return disGradi(Math.atan2(a[1], a[0])); };
  const interrotto = (p, q) => tagli.some(([a, b]) => { const via = r => Math.abs((b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0])) / pDist(a, b); return via(p) < 1e-5 && via(q) < 1e-5; });
  const orlo = (q, penna, senza) => {
    const n = q.length, via = q.map((p, i) => senza.includes(i) || interrotto(p, q[(i + 1) % n])), da = via.indexOf(true), giri = [];
    if (da < 0) return [{ tipo: 'polilinea', chiusa: true, punti: q, penna }];
    for (let k = 1, giro = null; k <= n; k++) { const i = (da + k) % n; if (via[i]) giro = null; else { if (!giro) giri.push(giro = [q[i]]); giro.push(q[(i + 1) % n]); } }
    return giri.map(punti => ({ tipo: 'polilinea', chiusa: false, punti, penna }));
  };
  const t = {
    l, segni, note, punto: f,
    con: g => naltTavola(l, p => f(g(p)), { segni, note, tagli }),
    metti: (...s) => { segni.push(...s.flat()); },
    taglio(a, b) { tagli.push([f(a), f(b)]); segni.push(...detTronco(f(a), f(b), l)); },
    // il verso g è quello dello strato, nelle coordinate del nodo; senza: i lati senza bordo
    pezzo(materiale, punti, g = 0, { senza = [] } = {}) {
      const m = mtrDi(materiale), q = punti.map(f), n = q.length, area = Math.abs(q.reduce((s, p, i) => s + p[0] * q[(i + 1) % n][1] - q[(i + 1) % n][0] * p[1], 0)) / 2;
      if (!(area > 1e-7) || m.linea || (m.categoria === 'aria' && !m.texture)) return;
      const sottile = area / Math.max(...q.map(p => pDist(p, q[0])), 1e-6) * carta;
      if (sottile >= 1) segni.push(...detPezzo(materiale, q, { angolo: gira(g), bordo: false }));
      if (m.categoria !== 'aria') segni.push(...orlo(q, sottile < 0.5 ? DET_PENNE.vista : DET_PENNE.taglio, senza));
    },
    rett(materiale, x1, y1, x2, y2, g, opz) { t.pezzo(materiale, [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], g, opz); },
    telo(materiale, ...punti) { segni.push(...detFoglio(materiale, punti.map(f))); },
    vista(...punti) { segni.push(...detVista({ tipo: 'polilinea', chiusa: false, punti: punti.map(f) })); },
    chiusa(penna, ...punti) { segni.push({ tipo: 'polilinea', chiusa: true, punti: punti.map(f), penna }); },
    pieno(...punti) { segni.push(libPieno(punti.map(f))); },
    tondo(c, r, { pieno = false, penna = DET_PENNE.taglio } = {}) { segni.push(pieno ? libPieno(libCurva(...f(c), r, r, 0, 337.5, 15)) : { ...libC(...f(c), r), penna }); },
    // strati stesi uno sull'altro: cima è la Y della prima faccia, lungo [da, a] vale per tutti e lunghi[i] per uno; un capo può essere una funzione della Y
    stesi(posti, lungo, { cima = 0, lunghi = {}, salta = [] } = {}) {
      posti.forEach((s, i) => {
        if (salta.includes(i) || salta.includes(s.i)) return;
        const m = mtrDi(s.materiale), capi = lunghi[i] || lungo, su = (k, y) => (typeof capi[k] === 'function' ? capi[k](y) : capi[k]);
        if (m.linea) { const y = cima - naltTelo(posti, i, l); t.telo(s.materiale, [su(0, y), y], [su(1, y), y]); return; }
        const y1 = cima - s.a, y2 = cima - s.da;
        if (s.materiale === 'PIGNATTE' && s.spessore * carta >= 8) segni.push(...libMossi(detPignatte(0, 0, su(1, y1) - su(0, y1), y2 - y1), gira(0), ...f([su(0, y1), y1])));
        else t.pezzo(s.materiale, [[su(0, y1), y1], [su(1, y1), y1], [su(1, y2), y2], [su(0, y2), y2]], 0);
      });
    },
    // strati in piedi, fra due quote
    inpiedi(posti, y1, y2) {
      posti.forEach((s, i) => { if (mtrDi(s.materiale).linea) { const x = naltTelo(posti, i, l); t.telo(s.materiale, [x, y1], [x, y2]); } else t.rett(s.materiale, s.da, y1, s.a, y2, 90); });
    },
    scritta(testo, pos) { if (l <= 20) segni.push({ tipo: 'testo', pos: f(pos), testo, altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, angolo: 0, all: 'centro' }); },
    nota(lato, testo, punta, minore = false) { if (testo && (l < 20 || (l === 20 && !minore))) note.push({ lato, testo: [].concat(testo), punta: f(punta) }); },
    fine: (elenco = null) => naltFine(t, elenco)
  };
  return t;
}
// naltColonna(voci, x, tetto): le Y a cui stanno i richiami di un lato, ognuno vicino alla sua punta e nessuno sull'altro; x è la colonna.
// Ogni voce: { ideale, alta, punta }. Se due linee vicine si incrociano, le due voci si scambiano di posto
function naltColonna(voci, x, tetto = Infinity) {
  voci.sort((a, b) => b.ideale - a.ideale);
  const disponi = () => {
    const giu = [], su = [];
    voci.forEach((v, i) => { giu[i] = i ? Math.min(v.ideale, giu[i - 1] - voci[i - 1].alta) : v.ideale; });
    for (let i = voci.length - 1; i >= 0; i--) su[i] = i < voci.length - 1 ? Math.max(voci[i].ideale, su[i + 1] + voci[i].alta) : voci[i].ideale;
    voci.forEach((v, i) => { v.y = Math.min((giu[i] + su[i]) / 2, i ? voci[i - 1].y - voci[i - 1].alta : tetto); });
  };
  const sopra = (v, w) => { const su = (k, X) => k.punta[1] + (k.y - k.punta[1]) * (X - k.punta[0]) / (x - k.punta[0] || 1e-9), X = Math.abs(v.punta[0] - x) < Math.abs(w.punta[0] - x) ? v.punta[0] : w.punta[0]; return su(v, X) < su(w, X) - 1e-6; };
  disponi();
  for (let giro = 0; giro < voci.length; giro++) { const i = voci.findIndex((v, k) => k && v.punta && voci[k - 1].punta && sopra(voci[k - 1], v)); if (i < 0) break; voci.splice(i - 1, 2, voci[i], voci[i - 1]); disponi(); }
  return voci;
}
// naltFine(t, elenco) -> tutti i segni, con i richiami in colonna ai lati, l'elenco degli strati e la scritta che dice che lo schema è adattato.
//   elenco: { strati, lungo, da, verso, asse }   'v' un muro: l'elenco sta nella colonna a destra; 'o' un solaio o un tetto: sta sopra, da cima in su,
//   a destra della linea o a sinistra (lato: 'sx'). pendenza: la tangente della falda
function naltFine({ segni, note, l }, elenco) {
  if (l > 20) return segni;
  const punti = segni.flatMap(o => o.punti || o.contorno || (o.da && o.a && Array.isArray(o.da) ? [o.da, o.a] : o.centro ? [[o.centro[0] - o.raggio, o.centro[1]], [o.centro[0] + o.raggio, o.centro[1]]] : []));
  const x1 = Math.min(...punti.map(p => p[0])), x2 = Math.max(...punti.map(p => p[0])), y1 = Math.min(...punti.map(p => p[1])), via = detMm(7, l), riga = detMm(DET_TESTO * 1.7, l), passo = detMm(DET_TESTO * 1.9, l), capo = e => (e.cima === undefined ? Infinity : e.cima - passo);
  const voci = lato => note.filter(n => n.lato === lato).map(n => ({ n, punta: n.punta, ideale: n.punta[1] + (n.testo.length - 1) * riga / 2, alta: n.testo.length * riga + detMm(1.5, l) })), destra = voci('dx'), piu = [];
  const e = elenco && { asse: 'v', da: 0, verso: 1, lato: 'dx', pendenza: 0, ...elenco };
  if (e && e.asse === 'v') destra.push({ e, ideale: e.lungo + e.strati.length * passo / 2, alta: (e.strati.length + 0.6) * passo });
  else if (e) {   // lungo una falda la linea resta dritta: gli strati presi in verticale sono più spessi, le scritte no
    const k = Math.hypot(1, e.pendenza); let i = 0;
    piu.push(...detElenco(e.strati.map(s => ({ ...s, spessore: s.spessore * k })), { asse: 'o', da: e.da, verso: e.verso, lungo: e.lungo, posto: [e.lungo + (e.lato === 'dx' ? 1 : -1) * detMm(6, l), e.cima + e.strati.length * passo], l }).map(o => (o.tipo === 'testo' ? { ...o, testo: detStratoTesto(e.strati[i++]) } : o)));
  }
  for (const [lato, x] of [[destra, x2 + via], [voci('sx'), x1 - via]]) for (const v of naltColonna(lato, x, e && e.asse === 'o' && (e.lato === 'dx') === (lato === destra) ? capo(e) : Infinity))
    piu.push(...(v.n ? detNota(v.n.testo, v.n.punta, [x, v.y], l) : detElenco(v.e.strati, { asse: 'v', da: v.e.da, verso: v.e.verso, lungo: v.e.lungo, posto: [x, v.y], l })));
  return [...segni, ...piu, ...detAdattato([x1, y1 - via], l)];
}

// ---------- i pezzi che tornano ----------
// naltInfisso(t, alto, { basso }): telaio fisso e anta in legno con doppio vetro, tagliati di traverso; generici. X dall'esterno (0) all'interno, Y dal muro verso il
// vetro, fino ad alto. basso: è il traverso di sotto, con il gocciolatoio. Profondo NALT_TELAIO, l'anta sporge all'interno fino a 0,09
const NALT_TELAIO = 0.07;
function naltInfisso(t, alto, { basso = false } = {}) {
  const semplice = t.l >= 20;
  if (semplice) { t.rett('LEGNO-TESTA', 0, 0, NALT_TELAIO, 0.055, 90); t.rett('LEGNO-TESTA', 0.01, 0.055, 0.09, 0.118, 90); }
  else {
    t.pezzo('LEGNO-TESTA', [[0, 0], [0.07, 0], [0.07, 0.035], [0.034, 0.035], [0.034, 0.06], [0, 0.06]]);
    t.pezzo('LEGNO-TESTA', [[0.01, 0.064], [0.038, 0.064], [0.038, 0.039], [0.074, 0.039], [0.074, 0.02], [0.09, 0.02], [0.09, 0.094], [0.036, 0.094], [0.036, 0.118], [0.01, 0.118]]);
    t.pezzo('LEGNO-TESTA', [[0.066, 0.094], [0.09, 0.094], [0.09, 0.112], [0.084, 0.118], [0.066, 0.118]]);
    for (const c of [[0.036, 0.05], [0.072, 0.029]]) t.tondo(c, 0.003, { pieno: true });
    t.pieno([0.043, 0.098], [0.059, 0.098], [0.059, 0.108], [0.043, 0.108]);
  }
  if (basso) t.chiusa(DET_PENNE.vista, [0.01, 0.086], [-0.014, 0.076], [-0.014, 0.07], [0.01, 0.07]);
  const piede = semplice ? 0.118 : 0.098;
  for (const x of [0.039, 0.059]) { if (semplice) t.vista([x, piede], [x, alto]); else { t.vista([x, alto], [x, piede], [x + 0.004, piede], [x + 0.004, alto]); } }
  for (const [x, da] of [[0, 0.06], [0.01, 0.118], [0.09, 0.118]]) t.vista([x, da], [x, alto]);
}

// ---------- aperture ----------
// naltFoderato(t, int, fuori, alto, dentro): gli strati interni scendono e girano sotto l'architrave, o dietro la spalla, fino al telaio (X = dentro)
function naltFoderato(t, m, alto, dentro) {
  for (const s of m.int) {
    const a = s.da - m.porta.a, b = s.a - m.porta.a;
    if (mtrDi(s.materiale).linea) t.telo(s.materiale, [s.da, alto], [s.da, -a], [dentro, -a]);
    else { t.pezzo(s.materiale, [[s.da, alto], [s.a, alto], [s.a, -b], [s.da, -a]], 90, { senza: [2] }); t.pezzo(s.materiale, [[s.a, -b], [dentro, -b], [dentro, -a], [s.da, -a]], 0, { senza: [3] }); }
  }
}
// Il telaio sta a filo della muratura portante, e con il doppio strato 4,50 cm più fuori, nel piano dell'isolante
const naltFilo = m => m.porta.da - (m.paramento ? 0.045 : 0);

function naltDavanzale(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), { iso, porta, paramento } = m, u0 = naltFilo(m), basso = -0.4, alto = 0.42, piano = !!paramento, hb = piano ? 0.06 : 0.05, xr = u0 + 0.02, xb = u0 + NALT_TELAIO, yb = -0.012;
  const su = x => hb - 0.004 - (xr - x) * 0.08, giu = x => (piano ? yb : su(x) - 0.03), xf = -0.04, ym = hb - 0.018;
  t.taglio([0, basso], [m.s, basso]); t.taglio([0, alto], [m.s, alto]);
  for (const s of [...m.est, iso]) {
    const malta = s === paramento ? 0.012 : 0;
    t.pezzo(s.materiale, [[s.da, basso], [s.a, basso], [s.a, giu(s.a) - malta], [s.da, giu(s.da) - malta]], 90);
    if (malta) t.rett('MALTA', s.da, yb - malta, s.a, yb);
  }
  t.inpiedi(m.mezzo, basso, 0); t.rett(porta.materiale, porta.da, basso, porta.a, 0); t.inpiedi(m.int, basso, ym);
  // sotto il telaio un blocco isolante: così l'isolante della parete arriva fino al serramento
  t.pezzo('XPS', piano ? [[xr, yb], [porta.da, yb], [porta.da, 0], [xb, 0], [xb, hb], [xr, hb]] : [[porta.da, 0], [xb, 0], [xb, hb], [xr, hb], [xr, giu(xr)], [porta.da, giu(porta.da)]]);
  // davanzale esterno in pendenza, con la gola del gocciolatoio; sotto, la guaina risvoltata contro il blocco
  const g = x => giu(xf) + (giu(0) - giu(xf)) * (x - xf) / -xf;
  t.pezzo('LASTRE-PIETRA', [[xf, g(xf)], [xf + 0.012, g(xf + 0.012)], [xf + 0.012, g(xf) + 0.008], [xf + 0.02, g(xf) + 0.008], [xf + 0.02, g(xf + 0.02)], [xr, giu(xr)], [xr, su(xr)], [xf, su(xf)]]);
  t.telo('GUAINA', ...(piano ? [[-0.014, yb - 0.012], [0, yb]] : [[iso.da, giu(iso.da)]]), [xr, giu(xr)], [xr, hb]);
  t.rett('MALTA', xb, 0, porta.a, ym); t.rett('LASTRE-PIETRA', xb, ym, m.s + 0.03, ym + 0.03);
  naltInfisso(t.con(([x, y]) => [u0 + x, hb + y]), alto - hb, { basso: true });
  t.vista([0, su(0)], [0, alto]); t.vista([m.s, ym + 0.03], [m.s, alto]);
  t.nota('sx', 'Davanzale in pendenza, con gocciolatoio', [piano ? 0.02 : 0.1, su(piano ? 0.02 : 0.1) - 0.012]);
  t.nota('sx', piano ? ['Guaina sotto il davanzale: esce', 'dal paramento e risvolta dietro'] : ['Guaina sotto il davanzale,', 'risvoltata contro il telaio'], [piano ? (iso.da + xr) / 2 : iso.da + 0.02, giu(piano ? 0 : iso.da + 0.02)]);
  t.nota('sx', nosDi(piano ? 'Isolante fino sotto il davanzale' : 'Cappotto fino sotto il davanzale', iso), [(iso.da + iso.a) / 2, -0.1]);
  t.nota('dx', 'Doppio vetro', [u0 + 0.061, 0.34]);
  t.nota('dx', 'Anta e telaio fisso in legno', [u0 + 0.082, hb + 0.055]);
  t.nota('dx', 'Davanzale interno', [m.s - 0.02, ym + 0.015]);
  t.nota('dx', ['Blocco isolante sotto il telaio:', 'ponte termico ridotto'], [xb - 0.02, 0.018]);
  return t.fine({ strati: n.parete.strati, lungo: basso + 0.07 });
}

// naltImbotte: architrave (sezione verticale) e spalla (in pianta) sono lo stesso nodo. X dall'esterno all'interno, Y dal vano verso il muro.
// altro(t, m, { alto, basso, u0 }) aggiunge ciò che vi si fissa davanti e dice da che quota in su va l'elenco;
// blocco: fra quali Y il cappotto lascia il posto a un blocco isolante che regge
function naltImbotte(l, n, { spalla = false, alto = 0.45, basso = -0.38, blocco = null, altro = null } = {}) {
  const t = naltTavola(l, spalla ? ([x, y]) => [-y, -x] : undefined), m = naltMuro(n.parete.strati), { iso, porta, paramento } = m, u0 = naltFilo(m), xi = iso.da, xp = porta.da, yf = -0.035, yi = -0.065, hl = 0.22;
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]);
  if (spalla) t.rett(porta.materiale, xp, 0, porta.a, alto);
  else { t.rett('CLS-ARMATO', xp, 0, porta.a, hl); t.rett(porta.materiale, xp, hl, porta.a, alto); }
  t.inpiedi(m.mezzo, 0, alto);
  if (paramento) {
    const a = paramento.a, ya = -0.05, b = spalla ? -0.05 : -0.02;
    t.inpiedi(m.est, b, alto);
    if (spalla) {   // il paramento fa da battuta; dietro, l'isolante chiude l'intercapedine fino al telaio
      t.pezzo(iso.materiale, [[xi, alto], [xp, alto], [xp, 0], [u0, 0], [u0, ya], [xi, ya]], 90);
      if (xi > a) t.rett('XPS', a, ya, xi, 0.06, 90);
      t.telo('GUAINA', [a, 0.16], [a, ya], [u0, ya]);
      t.nota('sx', 'Paramento che fa da battuta al telaio', [a / 2, 0.02]);
      t.nota('sx', ['Striscia impermeabile fra', 'paramento e isolante'], [a, 0.13]);
      t.nota('sx', nosDi('Isolante fino al telaio', iso), [(xi + u0) / 2, 0.015]);
    } else {        // l'angolare porta il paramento; la scossalina scende dal muro interno, passa l'isolante e butta fuori l'acqua
      const q = 0.008, xs = Math.max(xi, a + q), y1 = 0.2, y2 = 0.085, sc = x => y1 - (xp - x) * (y1 - y2) / (xp - a - q);
      t.pezzo(iso.materiale, [[xi, alto], [xp, alto], [xp, y1], [xs, sc(xs)], [xi, sc(xs)]], 90);
      t.pezzo(iso.materiale, [[xs, sc(xs)], [xp, y1], [xp, 0], [u0, 0], [u0, ya], [xs, ya]], 90);
      t.pezzo('ACCIAIO', [[0.02, b - q], [a + q, b - q], [a + q, 0.07], [a, 0.07], [a, b], [0.02, b]]);
      t.telo('LAMIERA', [xp + 0.05, y1], [xp, y1], [a + q, y2], [a, 0.07], [a, b], [-0.012, b], [-0.022, b - 0.012]);
      t.telo('LAMIERA', [a + q, b - q], [a + q, ya], [u0, ya]);
      t.nota('sx', ['Scossalina dal muro interno', 'al filo esterno, con gocciolatoio'], [(xi + xp) / 2, sc((xi + xp) / 2)]);
      t.nota('sx', ['Fori di scarico nel primo corso,', 'sopra la scossalina'], [0.03, b + 0.01]);
      t.nota('sx', 'Angolare che porta il paramento', [a + q / 2, 0.03]);
      t.nota('sx', nosDi('Isolante fino al telaio', iso), [(xs + u0) / 2, -0.03], true);
    }
  } else {          // il cappotto passa davanti al controtelaio e copre il bordo del telaio
    if (blocco) { t.rett(iso.materiale, xi, yi, xp, blocco[0], 90); t.rett('PUR', xi, blocco[0], xp, blocco[1], 90); t.rett(iso.materiale, xi, blocco[1], xp, alto, 90); } else t.rett(iso.materiale, xi, yi, xp, alto, 90);
    const e = m.est[0];
    if (e) {
      t.pezzo(e.materiale, [[0, alto], [e.a, alto], [e.a, yi], [u0, yi], [u0, yi - e.spessore], [0, yi - e.spessore]], 90);
      t.inpiedi(m.est.slice(1), yi, alto);
      if (!spalla) t.pieno([0, yi - e.spessore], [0.014, yi - e.spessore], [0.004, yi - e.spessore - 0.008], [0, yi - e.spessore - 0.008]);
    }
    t.nota('sx', nosDi(['Cappotto sul bordo del telaio:', 'ponte termico ridotto'], iso), [(xi + xp) / 2, yi + 0.03]);
    if (!spalla && e && !altro) t.nota('sx', 'Paraspigolo con gocciolatoio', [0.006, yi - e.spessore - 0.004]);
  }
  t.rett('LEGNO-TESTA', u0, -0.025, u0 + NALT_TELAIO, 0, 90); t.rett('PUR', u0, yf, u0 + NALT_TELAIO, -0.025);
  naltFoderato(t, m, alto, u0 + NALT_TELAIO);
  const ei = m.s - porta.a;
  t.rett('LEGNO-TESTA', u0 + NALT_TELAIO, yf - 0.012, u0 + NALT_TELAIO + 0.012, -ei, 90);
  naltInfisso(t.con(([x, y]) => [u0 + x, yf - y]), yf - basso);
  t.vista([0, paramento ? (spalla ? -0.05 : -0.028) : yi], [0, basso]); t.vista([m.s, -ei], [m.s, basso]);
  if (!altro) t.nota('dx', 'Controtelaio', [u0 + 0.055, -0.012]);
  if (!altro) t.nota('dx', ['Giunto di schiuma,', 'sigillato dai due lati'], [u0 + 0.058, -0.03], true);
  t.nota('dx', 'Anta e telaio fisso in legno', [u0 + 0.08, yf - 0.075]);
  t.nota('dx', 'Doppio vetro', [u0 + 0.061, basso + 0.06]);
  if (!spalla) t.nota('dx', 'Architrave in calcestruzzo armato', [(xp + porta.a) / 2, 0.11]);
  const cima = (altro && altro(t, m, { alto, basso, u0 })) || 0.03;
  if (spalla) { t.scritta('Esterno', [u0 * (altro ? 0.85 : 0.6), basso * 0.55]); t.scritta('Interno', [m.s - 0.04, basso * 0.45]); }
  return t.fine(spalla ? { asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: -alto + 0.08, cima } : { strati: n.parete.strati, lungo: alto - 0.07 });
}

// Ciò che si fissa alla parete passando il cappotto ha dietro un blocco isolante che regge: ponte termico ridotto. tipo: 'vetro' (pensilina) o 'lamelle'
function naltSporgente(l, n, tipo) {
  return naltImbotte(l, n, { alto: 0.4, basso: -0.24, blocco: [0.02, 0.2], altro: (t, m) => {
    const vetro = tipo === 'vetro', L = vetro ? 0.8 : 0.62, xp = m.porta.da;
    t.rett('ACCIAIO', -0.012, 0.03, 0, 0.19, 90);
    for (const y of [0.06, 0.16]) { t.chiusa(DET_PENNE.vista, [-0.024, y - 0.01], [-0.012, y - 0.01], [-0.012, y + 0.01], [-0.024, y + 0.01]); for (const d of [-0.006, 0.006]) t.vista([0, y + d], [xp + 0.13, y + d]); t.vista([xp + 0.13, y - 0.006], [xp + 0.13, y + 0.006]); }
    if (vetro) {
      const su = x => 0.215 + x * 0.03;
      t.chiusa(DET_PENNE.vista, [-0.012, 0.18], [-0.012, 0.04], [-0.05, 0.04], [-L, 0.14], [-L, su(-L) - 0.02], [-0.03, su(-0.03) - 0.02], [-0.03, 0.18]);
      t.pezzo('VETRO', [[-L - 0.05, su(-L - 0.05)], [-0.02, su(-0.02)], [-0.02, su(-0.02) + 0.018], [-L - 0.05, su(-L - 0.05) + 0.018]]);
      for (const x of [-0.12, -0.42, -L + 0.07]) t.rett('ACCIAIO', x - 0.02, su(x) - 0.02, x + 0.02, su(x));
      t.telo('LAMIERA', [0, 0.285], [-0.01, 0.28], [-0.01, su(-0.02) + 0.026], [-0.06, su(-0.06) + 0.024]);
      t.nota('sx', 'Vetro stratificato in pendenza', [-0.62, su(-0.62) + 0.01]);
      t.nota('sx', 'Mensola di acciaio', [-0.5, 0.15]);
      t.nota('sx', 'Scossalina contro la parete', [-0.01, 0.26]);
    } else {
      t.chiusa(DET_PENNE.vista, [-0.012, 0.085], [-L, 0.085], [-L, 0.135], [-0.012, 0.135]);
      const a = disRad(40);
      for (let x = -0.09; x > -L + 0.03; x -= 0.1) t.pezzo('ALLUMINIO', libCurva(0, 0, 0.055, 0.007, 0, 330, 11).map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), 0.11 + u * Math.sin(a) + v * Math.cos(a)]));
      t.nota('sx', 'Lamelle fisse, inclinate', [-0.39, 0.11]);
      t.nota('sx', 'Telaio laterale a sbalzo', [-0.55, 0.09]);
    }
    t.nota('dx', ['Blocco isolante che porta la piastra:', 'il cappotto non si interrompe'], [(m.iso.da + xp) / 2, 0.11]);
    t.nota('dx', 'Ancoraggi nell\'architrave', [xp + 0.1, 0.16]);
  } });
}
// la persiana in pianta: chiusa nel vano e, tratteggiata, aperta contro la facciata
function naltPersiana(l, n) {
  return naltImbotte(l, n, { spalla: true, alto: 0.45, blocco: [0, 0.13], altro: (t, m, { alto, basso }) => {
    const xp = m.porta.da, y = -0.065 - (m.est[0] ? m.est[0].spessore : 0), fuori = [-0.02, y + 0.014];
    t.taglio([0.008, basso], [0.05, basso]);
    t.rett('LEGNO-TESTA', 0.008, y - 0.085, 0.05, y - 0.006, 90);
    t.pezzo('LEGNO-LUNGO', [[0.02, y - 0.085], [0.038, y - 0.085], [0.038, basso], [0.02, basso]], 90);
    for (const x of [0.008, 0.05]) t.vista([x, y - 0.085], [x, basso]);
    t.rett('ACCIAIO', -0.006, y + 0.014, 0, 0.11, 90);
    for (const k of [0.03, 0.085]) t.vista([0, k], [xp + 0.07, k]);
    t.pezzo('ACCIAIO', [[0.002, y - 0.1], [0.008, y - 0.1], [0.008, y - 0.006], [-0.016, y + 0.016], [-0.02, y + 0.012], [0.002, y - 0.008]], 90);
    t.tondo(fuori, 0.007, { pieno: true });
    t.segni.push({ tipo: 'polilinea', chiusa: false, tipoLinea: 'tratteggiata', penna: DET_PENNE.vista, punti: [[-0.03, alto], [-0.03, y + 0.05], [-0.072, y + 0.05], [-0.072, alto]].map(t.punto) });
    t.nota('sx', 'Persiana aperta', [-0.05, 0.3]);
    t.nota('sx', ['Cardine su blocco isolante,', 'con viti fino alla muratura'], [-0.003, 0.06]);
    t.nota('dx', 'Persiana chiusa', [0.029, basso + 0.05]);
    return 0.09;
  } });
}

// cassonetto isolato, con il rullo nello spessore della parete e il telo davanti al telaio
function naltCassonetto(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), { iso, porta } = m, xp = porta.da, xq = porta.a, alto = 0.56, basso = -0.3, u0 = xp, R = 0.085, xs = u0 - 0.03, xa = xs - 0.022, xb = xs + 2 * R + 0.02, h = 0.25, hl = 0.3, yi = -0.045, e = m.est[0];
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]);
  t.rett(porta.materiale, xp, hl + 0.16, xq, alto); t.rett('CLS-ARMATO', xp, hl, xq, hl + 0.16);
  t.pezzo(iso.materiale, [[iso.da, alto], [xp, alto], [xp, h], [xa, h], [xa, yi], [iso.da, yi]], 90);
  t.inpiedi(m.mezzo, h, alto);
  if (e) { t.pezzo(e.materiale, [[0, alto], [e.a, alto], [e.a, yi], [xa, yi], [xa, yi - e.spessore], [0, yi - e.spessore]], 90); t.inpiedi(m.est.slice(1), yi, alto); }
  t.pezzo('XPS', [[xp, hl], [xq, hl], [xq, 0], [u0, 0], [u0, 0.03], [xb, 0.03], [xb, h], [xp, h]], 90);
  for (const s of m.int) if (mtrDi(s.materiale).linea) t.telo(s.materiale, [s.da, alto], [s.da, 0]); else t.rett(s.materiale, s.da, 0, s.a, alto, 90);
  t.rett('MULTISTRATO', u0 + 0.082, -0.016, m.s, 0);
  // rullo e telo avvolgibile
  const c = [xs + R - 0.006, 0.135], l2 = [0.085, 0.072, 0.059];
  for (const r of l2) t.tondo(c, r, { penna: DET_PENNE.taglio });
  t.tondo(c, 0.03); t.tondo(c, 0.006, { pieno: true });
  t.taglio([xs - 0.008, basso], [xs + 0.008, basso]);
  const stecca = l >= 20 ? 0.055 * 2 : 0.055;
  for (let y = 0.135; y > basso + 0.001; y -= stecca) t.chiusa(DET_PENNE.vista, ...[[xs - 0.006, y], [xs + 0.006, y], [xs + 0.006, Math.max(basso, y - stecca + 0.004)], [xs - 0.006, Math.max(basso, y - stecca + 0.004)]]);
  t.vista([xa, yi - (e ? e.spessore : 0)], [xa, basso]);
  for (const x of [xa + 0.006, xs + 0.014]) t.tondo([x, yi + 0.006], 0.004, { pieno: true });
  naltInfisso(t.con(([x, y]) => [u0 + x, -y]), -basso);
  t.vista([0, yi], [0, basso]); t.vista([m.s, -0.016], [m.s, basso]);
  t.nota('sx', nosDi('Isolante davanti al cassonetto', iso), [(iso.da + xa) / 2, 0.16]);
  t.nota('sx', 'Rullo e telo avvolgibile', [c[0] - 0.05, c[1] + 0.06]);
  t.nota('sx', 'Telo nelle guide, con spazzolini', [xs - 0.006, -0.1]);
  t.nota('dx', 'Cordolo in calcestruzzo armato', [(xp + xq) / 2, hl + 0.08]);
  t.nota('dx', ['Cassonetto isolato su tutti i lati', 'verso l\'interno'], [(xb + xq) / 2, 0.14]);
  t.nota('dx', 'Sportello per la manutenzione', [xq - 0.06, -0.008]);
  t.nota('dx', 'Anta e telaio fisso in legno', [u0 + 0.082, -0.075]);
  return t.fine({ strati: n.parete.strati, lungo: alto - 0.05 });
}

// portafinestra sulla terrazza: la soletta di fuori è più bassa, così l'isolante del tetto sale fino al telaio e la guaina risvolta sotto la soglia
function naltPortafinestra(l, n) {
  const t = naltTavola(l), E = naltTetto(n.terrazza.strati), pI = detPosti(n.solaio.strati), portaI = naltPorta(pI, -1), ye = -0.05, L = 0.55, D = 0.42, bx = 0.26, alto = 0.4, hb = -0.035, xi = NALT_TELAIO + 0.008;
  const e1 = ye - E.porta.da, e2 = ye - E.porta.a, i1 = -portaI.da, i2 = -portaI.a, sottoI = pI.slice(portaI.i + 1), yg = ye - naltTelo(E.p, Math.max(0, E.gua.i), l), grata = 0.24, sI = detSpesso(n.solaio.strati);
  t.taglio([-L, ye], [-L, ye - E.s]); t.taglio([D, 0], [D, -sI]); t.taglio([0, alto], [NALT_TELAIO, alto]);
  if (E.porta.materiale === portaI.materiale && portaI.materiale !== 'PIGNATTE') t.pezzo(portaI.materiale, [[-L, e2], [bx, e2], [bx, i2], [D, i2], [D, i1], [0, i1], [0, e1], [-L, e1]]);
  else { t.rett('CLS-ARMATO', 0, e2, bx, i1); t.stesi([E.porta], [-L, 0], { cima: ye }); t.stesi([portaI], [bx, D]); }
  t.stesi(pI.slice(0, portaI.i), [xi, D]);
  t.rett('XPS', 0, i1, NALT_TELAIO, hb, 90); t.rett('XPS', NALT_TELAIO, i1, xi, 0, 90);
  E.p.forEach((s, i) => {
    if (i >= E.porta.i || i === E.gua.i) return;
    if (mtrDi(s.materiale).linea) { const y = ye - naltTelo(E.p, i, l); if (i > E.iso.i) t.telo(s.materiale, [-L, y], [-0.008, y], [-0.008, yg]); else t.telo(s.materiale, [-L, y], [-0.03, y]); } else t.rett(s.materiale, -L, ye - s.a, i < E.gua.i ? -grata : 0, ye - s.da);
  });
  t.telo('GUAINA', [-L, yg], [-0.025, yg], [0, yg + 0.025], [0, hb], [0.05, hb]);
  // canaletta con griglia davanti alla soglia
  const fondo = yg + 0.014, sotto = -0.022;
  t.telo('LAMIERA', [-grata, ye], [-grata, fondo], [sotto, fondo], [sotto, ye]);
  t.chiusa(DET_PENNE.taglio, [-grata + 0.004, ye - 0.022], [sotto - 0.004, ye - 0.022], [sotto - 0.004, ye], [-grata + 0.004, ye]);
  for (let x = -grata + 0.024; x < sotto - 0.012; x += l >= 20 ? 0.04 : 0.02) t.vista([x, ye - 0.022], [x, ye]);
  t.telo('LAMIERA', [0.004, hb + 0.004], [-0.011, hb], [-0.011, ye - 0.008]);
  naltInfisso(t.con(([x, y]) => [x, hb + y]), alto - hb, { basso: true });
  // intonaco: sotto le due solette e sul fianco della trave
  const alza = s => s.da - E.porta.a;
  t.stesi(E.sotto, [-L, bx + detSpesso(E.sotto)], { cima: ye }); t.stesi(sottoI, [bx + (i2 > e2 ? detSpesso(E.sotto) : 0), D]);
  if (i2 > e2) for (const s of E.sotto) t.rett(s.materiale, bx + alza(s), e2, bx + alza(s) + s.spessore, i2, 90);
  t.nota('sx', ['Canaletta con griglia: l\'acqua', 'non si ferma contro la soglia'], [-0.15, ye - 0.011]);
  t.nota('sx', nosDi('Isolante del tetto', E.iso), [-0.3, ye - (E.iso.da + E.iso.a) / 2]);
  t.nota('sx', nosDi('Soletta ribassata', E.porta, 'calcestruzzi'), [-0.3, (e1 + e2) / 2]);
  t.nota('dx', 'Portafinestra', [0.084, 0.04]);
  t.nota('dx', ['Guaina risvoltata', 'fin sotto il telaio'], [0.03, hb]);
  t.nota('dx', ['Blocco isolante: unisce il tetto', 'al serramento'], [NALT_TELAIO - 0.02, (i1 + hb) / 2]);
  t.nota('dx', 'Trave di bordo', [0.17, (i1 + e2) / 2]);
  return t.fine({ asse: 'o', strati: n.terrazza.strati, da: ye, verso: -1, lungo: -L + 0.08, cima: ye + 0.03, lato: 'sx' });
}

// porta di ingresso: il percorso di fuori e il pavimento contro terra, con la soglia in pietra
function naltIngresso(l, n) {
  const t = naltTavola(l), pE = detPosti(n.percorso.strati), I = naltTetto(n.pavimento.strati), ye = -0.02, L = 0.5, D = 0.5, xs = 0.1, xc = 0.25, yc = -I.iso.a, sE = ye - detSpesso(pE), sI = -I.s, basso = Math.min(sE, sI) - 0.08, alto = 0.4, v = 0.06, hs = -0.034;
  t.taglio([-L, basso], [D, basso]); t.taglio([-L, ye], [-L, basso]); t.taglio([D, 0], [D, basso]); t.taglio([0.015, alto], [0.083, alto]);
  t.stesi(pE, [-L, -v], { cima: ye, lunghi: { 0: [-L, -v - 0.025] } }); t.pezzo('TERRENO', [[-L, basso], [0, basso], [0, sI], [-v, sI], [-v, sE], [-L, sE]]);
  t.stesi(I.p.slice(0, I.iso.i + 1), [xs, D]);
  t.rett('CLS-ARMATO', 0, basso, xc, yc);
  I.p.slice(I.iso.i + 1).forEach((s, k) => { if (mtrDi(s.materiale).linea) { const y = -naltTelo(I.p, I.iso.i + 1 + k, l); t.telo(s.materiale, [D, y], [0, y], [0, y - 0.12]); } else t.rett(s.materiale, xc, -s.a, D, -s.da); });
  t.rett('TERRENO', xc, basso, D, sI);
  t.pezzo('XPS', [[-v, sI], [0, sI], [0, yc], [xs, yc], [xs, hs], [-v, hs]], 90);
  // soglia: in piano sotto la porta, poi in pendenza fino alla gola del gocciolatoio
  const f = -v - 0.02;
  t.pezzo('LASTRE-PIETRA', [[f, hs], [f + 0.008, hs], [f + 0.008, hs + 0.006], [f + 0.014, hs + 0.006], [f + 0.014, hs], [xs, hs], [xs, 0], [0.02, 0], [f, -0.01]]);
  // porta a pannello isolato, con il listello che allontana l'acqua e la guarnizione a terra
  const q = t.con(([x, y]) => [0.015 + x, 0.008 + y]), H = alto - 0.008;
  q.rett('LEGNO-TESTA', 0, 0, 0.068, 0.1, 90); q.rett('PUR', 0.01, 0.1, 0.058, H, 90); q.rett('MULTISTRATO', 0, 0.1, 0.01, H, 90); q.rett('MULTISTRATO', 0.058, 0.1, 0.068, H, 90);
  q.pezzo('LEGNO-TESTA', [[0, 0.05], [0, 0.012], [-0.028, 0.012], [-0.028, 0.022]], 90);
  q.pieno([0.03, -0.007], [0.042, -0.007], [0.042, 0.006], [0.03, 0.006]);
  t.nota('sx', 'Porta con pannello isolato', [0.02, 0.25]);
  t.nota('sx', 'Listello che allontana l\'acqua', [-0.005, 0.028]);
  t.nota('sx', 'Soglia in pietra, in pendenza', [-0.05, -0.02]);
  t.nota('sx', 'Isolante davanti alla fondazione', [-v / 2, -0.28]);
  t.nota('sx', nosStrato(pE, 'SABBIA') && nosStrato(pE, 'GHIAIA') ? ['Percorso esterno su', 'sabbia e ghiaia'] : 'Percorso esterno', [-0.3, ye - detSpesso(pE) * 0.7]);
  t.nota('dx', 'Guarnizione a terra', [0.05, 0.004]);
  t.nota('dx', ['Blocco isolante', 'sotto la soglia'], [0.06, (yc + hs) / 2]);
  t.nota('dx', 'Trave di fondazione', [0.14, yc - 0.12]);
  return t.fine({ asse: 'o', strati: n.pavimento.strati, da: 0, verso: -1, lungo: D - 0.08, cima: 0.06 });
}

// telaio della porta interna, in pianta: il muro a sinistra, la porta a destra. In un tramezzo di lastre c'è un montante rinforzato, in muratura un falso telaio
function naltPortaInterna(l, n) {
  const t = naltTavola(l, ([x, y]) => [-y, -x]), p = detPosti(n.tramezzo.strati), s = detSpesso(p), muro = p.some(x => naltGenere(x) === 'murature'), alto = 0.3, basso = -0.34, f = muro ? 0.02 : 0, g = f + 0.01, a = 0.04;
  t.taglio([0, alto], [s, alto]); t.taglio([0.002, basso], [0.002 + a, basso]);
  if (muro) { t.inpiedi(p, 0, alto); t.rett('LEGNO-TESTA', 0, -f, s, 0, 90); }
  else {
    const primo = p[0], ultimo = p[p.length - 1], c = 0.05;
    p.forEach(x => t.rett(x.materiale, x.da, x === primo || x === ultimo ? 0 : c, x.a, alto, 90));
    t.rett('LEGNO-TESTA', primo.a + 0.002, 0.002, ultimo.da - 0.002, c, 90);
    t.telo('LAMIERA', [primo.a + 0.001, c], [primo.a + 0.001, 0.001], [ultimo.da - 0.001, 0.001], [ultimo.da - 0.001, c]);
  }
  t.rett('PUR', 0.012, -g, s - 0.012, -f);
  const b = a + 0.006, y1 = -g, y2 = -g - 0.026, y3 = -g - 0.04;
  t.pezzo('LEGNO-TESTA', [[0, y1], [s, y1], [s, y3], [b, y3], [b, y2], [0, y2]], 90);
  // mostrine, con il retro scavato perché il legno non si imbarchi
  for (const [x, v] of [[0, -1], [s, 1]]) t.pezzo('LEGNO-LUNGO', [[x, y2 + 0.006], [x, y2 + 0.016], [x + v * 0.003, y2 + 0.016], [x + v * 0.003, 0.022], [x, 0.022], [x, 0.034], [x + v * 0.012, 0.034], [x + v * 0.012, y2 + 0.006]], 90);
  const y4 = y2 - 0.003, y5 = y4 - 0.045, k = 0.005;
  t.rett('LEGNO-TESTA', 0.002 + k, y5, 0.002 + a - k, y4, 90);
  for (const x of [0.002, 0.002 + a - k]) t.rett('MULTISTRATO', x, basso, x + k, y4, 90);
  const zig = [[0.002 + k, y5]]; for (let y = y5 - 0.02, i = 0; y > basso; y -= 0.02, i++) zig.push([i % 2 ? 0.002 + k : 0.002 + a - k, y]);
  t.vista(...zig);
  t.tondo([b - 0.002, y2 - 0.008], 0.003, { pieno: true }); t.tondo([-0.018, y2 - 0.002], 0.007);
  t.nota('sx', muro ? 'Falso telaio' : 'Montante rinforzato con legno', muro ? [s / 2, -0.01] : [s / 2, 0.025]);
  t.nota('sx', ['Mostrina con il retro scavato,', 'copre il giunto con il muro'], [s + 0.008, 0.01]);
  t.nota('dx', 'Telaio con battuta e guarnizione', [s - 0.02, y3 + 0.015]);
  t.nota('dx', 'Cerniera', [-0.018, y2 - 0.002], true);
  t.nota('dx', 'Anta tamburata', [0.002 + a / 2, basso + 0.08]);
  return t.fine({ asse: 'o', strati: n.tramezzo.strati, da: 0, verso: -1, lungo: -alto + 0.06, cima: 0.045 });
}

// ---------- tetti piani ----------
// Il parapetto: il cappotto sale fuori, un pannello scende dentro e incontra l'isolante del tetto, sopra c'è un cuneo in pendenza verso il tetto.
// Se la guaina sta sotto l'isolante (tetto rovescio) risvolta contro la muratura, dietro il pannello. Zero: filo esterno della parete, faccia alta del tetto
function naltParapetto(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), c = naltTetto(n.tetto.strati), { iso, porta, paramento } = m, xp = porta.da, xq = porta.a, xr = xq + 0.05, R = m.s + 0.5, hp = 0.25, basso = -c.s - 0.25, y1 = -c.porta.da, y2 = -c.porta.a, rovescio = c.gua.i > c.iso.i, pietra = !!paramento, getto = naltGenere(porta) === 'calcestruzzi';
  const yg = -naltTelo(c.p, Math.max(0, c.gua.i), l), yi = -c.iso.a, xg = rovescio ? xq : xr, sm = 0.03;
  t.taglio([0, basso], [m.s, basso]); t.taglio([R, 0], [R, -c.s]);
  // struttura
  if (getto && c.porta.materiale === porta.materiale) t.pezzo(porta.materiale, [[xp, basso], [xq, basso], [xq, y2], [R, y2], [R, y1], [xq, y1], [xq, hp], [xp, hp]], 90);
  else {
    t.rett(porta.materiale, xp, basso, xq, y2, 90); t.rett(porta.materiale, xp, y1, xq, hp, 90);
    if (c.porta.materiale === 'CLS-ARMATO') t.pezzo('CLS-ARMATO', [[xp, y2], [R, y2], [R, y1], [xp, y1]]);
    else { t.rett('CLS-ARMATO', xp, y2, xq, y1, 0, c.porta.materiale === 'PIGNATTE' ? { senza: [1] } : {}); t.stesi([c.porta], [xq, R]); }
  }
  // parete: fuori, fino alla copertina
  const cuneo = x => hp + 0.065 - Math.max(0, x) * 0.06, xe = pietra ? paramento.a : iso.da;
  const hs = pietra ? 0.05 : 0;   // con la copertina in pietra l'isolante passa sopra il muro, e il paramento sale di altrettanto
  t.inpiedi(pietra ? m.est : [], basso, hp + hs); t.inpiedi([iso, ...m.mezzo], basso, hp);
  if (!pietra) m.est.forEach(s => t.pezzo(s.materiale, [[s.da, basso], [s.a, basso], [s.a, cuneo(s.a)], [s.da, cuneo(s.da)]], 90));
  t.inpiedi(m.int, basso, -c.s);
  // tetto: ogni strato fino al pannello del parapetto, o fino alla muratura se sta sotto l'isolante
  c.sopra.concat(c.iso, c.mezzo).forEach(s => {
    const i = c.p.findIndex(x => x.da === s.da && x.a === s.a && x.materiale === s.materiale);
    if (i === c.gua.i) return;
    if (mtrDi(s.materiale).linea) { const y = -naltTelo(c.p, i, l); if (i > c.iso.i) t.telo(s.materiale, [R, y], [xq + 0.004, y], [xq + 0.004, -c.iso.da]); else t.telo(s.materiale, [R, y], [xr + (rovescio ? 0 : sm), y]); return; }
    const dopo = !rovescio && c.gua.i >= 0 && Math.abs(s.a - c.gua.da) < 1e-6 && s.spessore > sm, x0 = i <= c.iso.i ? xr : xq;
    if (dopo) t.pezzo(s.materiale, [[xr + sm, -s.a], [R, -s.a], [R, -s.da], [xr, -s.da], [xr, -s.a + sm]]); else t.rett(s.materiale, x0, -s.a, R, -s.da);
  });
  t.stesi(c.sotto, [xq, R]);
  t.rett('XPS', xq, yi, xr, hp, 90);
  // in cima
  const sopra = x => cuneo(x) + (pietra ? 0 : 0.02), da = pietra ? xe : m.est.length ? m.est[m.est.length - 1].a : 0;
  if (pietra) { t.rett('MALTA', 0, hp + hs, xe, hp + hs + 0.012); t.rett('XPS', xe, hp, xr, hp + hs + 0.012); }
  else { t.pezzo('XPS', [[da, hp], [xr, hp], [xr, cuneo(xr)], [da, cuneo(da)]]); t.pezzo('MULTISTRATO', [[0, cuneo(0)], [xr, cuneo(xr)], [xr, sopra(xr)], [0, sopra(0)]], 0); }
  const yt = hp + hs + 0.012;
  t.telo('GUAINA', [R, yg], [xg + sm, yg], [xg, yg + sm], ...(rovescio ? [[xg, hp]] : [[xg, pietra ? yt : sopra(xg)]]), ...(rovescio ? [] : pietra ? [[0, yt], [-0.012, yt - 0.01]] : [[0, sopra(0)]]));
  if (!rovescio) t.pezzo('XPS', [[xr, yg], [xr + sm, yg], [xr, yg + sm]]);
  if (pietra) {
    const a = -0.035, b = xr + 0.035, s1 = yt + 0.075, s2 = yt + 0.05;
    t.pezzo('LASTRE-PIETRA', [[a, yt], [a + 0.01, yt], [a + 0.01, yt + 0.008], [a + 0.018, yt + 0.008], [a + 0.018, yt], [b - 0.018, yt], [b - 0.018, yt + 0.008], [b - 0.01, yt + 0.008], [b - 0.01, yt], [b, yt], [b, s2], [a, s1]]);
  } else t.telo('LAMIERA', [-0.03, sopra(0) - 0.082], [-0.018, sopra(0) - 0.07], [-0.018, sopra(0) + 0.01], [xr + 0.018, sopra(xr) + 0.01], [xr + 0.018, sopra(xr) - 0.07], [xr + 0.03, sopra(xr) - 0.082]);
  t.nota('sx', pietra ? ['Copertina in pietra, in pendenza', 'verso il tetto, con due gocciolatoi'] : ['Copertina in lamiera, in pendenza', 'verso il tetto'], [0.06, pietra ? yt + 0.035 : sopra(0.06) + 0.01]);
  t.nota('sx', nosDi(pietra ? 'Isolante nell\'intercapedine' : 'Cappotto fino in cima', iso), [(iso.da + iso.a) / 2, 0.1]);
  t.nota('sx', getto ? 'Parapetto in calcestruzzo armato' : 'Parapetto in muratura', [(xp + xq) / 2, -0.03]);
  t.nota('sx', 'Cordolo sul bordo del solaio', [(xp + xq) / 2, (y1 + y2) / 2]);
  t.nota('dx', rovescio ? ['Guaina sotto l\'isolante,', 'risvoltata fino alla copertina'] : ['Guaina risvoltata', 'fin sotto la copertina'], [xg, 0.14]);
  t.nota('dx', ['Isolante anche dal lato', 'del tetto'], [(xq + xr) / 2 + 0.008, 0.06]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: 0, verso: -1, lungo: R - 0.12, cima: hp - 0.06 });
}

// il tetto piano arriva contro una parete che sale: fuori a sinistra il tetto, a destra la stanza
function naltTettoParete(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), c = naltTetto(n.tetto.strati), pS = detPosti(n.solaio.strati), pS0 = naltPorta(pS, -1), { iso, porta } = m, xp = porta.da, xq = porta.a, L = 0.46, R = m.s + 0.28, alto = 0.42, hz = 0.18, basso = -c.s - 0.16, y1 = -c.porta.da, y2 = -c.porta.a, yS = y1 + pS0.da, xz = iso.da + 0.02, yg = -naltTelo(c.p, Math.max(0, c.gua.i), l), sm = 0.03;
  const sS = detSpesso(n.solaio.strati), intS = pS.slice(pS0.i + 1), x1 = xp - detSpesso(m.int);
  t.taglio([0, alto], [m.s, alto]); t.taglio([x1, basso], [m.s, basso]); t.taglio([-L, 0], [-L, -c.s]); t.taglio([R, yS], [R, yS - sS]);
  const pari = c.porta.materiale === 'CLS-ARMATO' && pS0.materiale === 'CLS-ARMATO' && Math.abs(c.porta.spessore - pS0.spessore) < 1e-6, yb = pari ? y2 : Math.min(y2, y1 - pS0.spessore);
  t.rett(porta.materiale, xp, basso, xq, yb, 90); t.rett(porta.materiale, xp, y1, xq, alto, 90);
  if (pari) t.rett('CLS-ARMATO', -L, y2, R, y1);
  else { t.rett('CLS-ARMATO', xp, yb, xq, y1); t.stesi([c.porta], [-L, xp]); t.stesi([pS0], [xq, R], { cima: yS }); }
  // la parete sopra il tetto: al piede uno zoccolo di isolante che non teme l'acqua, poi il cappotto
  t.rett('XPS', xz, y1, xp, hz, 90);
  t.inpiedi([...m.est, iso], hz, alto); t.inpiedi(m.mezzo, y1, alto); t.inpiedi(m.int, yS, alto); t.inpiedi(m.int, basso, y1 - pS0.spessore - detSpesso(intS));
  let x = xp; for (const s of m.int) { if (!mtrDi(s.materiale).linea) t.rett(s.materiale, x - s.spessore, basso, x, -c.s, 90); x -= s.spessore; }
  c.p.forEach((s, i) => {
    if (i >= c.porta.i || i === c.gua.i) return;
    if (mtrDi(s.materiale).linea) { const y = -naltTelo(c.p, i, l); if (i > c.iso.i) t.telo(s.materiale, [-L, y], [xz - 0.005, y], [xz - 0.005, -c.iso.da]); else t.telo(s.materiale, [-L, y], [xz - sm, y]); return; }
    if (c.gua.i >= 0 && Math.abs(s.a - c.gua.da) < 1e-6 && s.spessore > sm) t.pezzo(s.materiale, [[-L, -s.a], [xz - sm, -s.a], [xz, -s.a + sm], [xz, -s.da], [-L, -s.da]]); else t.rett(s.materiale, -L, -s.a, xz, -s.da);
  });
  t.stesi(c.sotto, [-L, xp]); t.stesi(pS.slice(0, pS0.i), [xq, R], { cima: yS }); t.stesi(intS, [xq, R], { cima: yS });
  t.pezzo('XPS', [[xz - sm, yg], [xz, yg], [xz, yg + sm]]);
  t.telo('GUAINA', [-L, yg], [xz - sm, yg], [xz, yg + sm], [xz, hz - 0.006]);
  t.telo('LAMIERA', [xp - 0.03, hz], [-0.012, hz], [-0.012, 0.075], [-0.022, 0.062]);
  t.pieno([xz - 0.008, 0.14], [xz, 0.14], [xz, 0.165], [xz - 0.008, 0.165]);
  if (l <= 10) t.metti(detQuota(t.punto([-0.06, 0]), t.punto([-0.06, hz]), 0, l));
  t.nota('sx', 'Scossalina sopra il risvolto', [-0.012, 0.12]);
  t.nota('sx', ['Guaina risvoltata e fermata', 'con una barra, almeno 15 cm'], [xz, 0.05]);
  t.nota('dx', nosDi('Cappotto della parete', iso), [(iso.da + iso.a) / 2, 0.32]);
  t.nota('dx', ['Zoccolo in polistirene estruso:', 'unisce i due isolanti'], [(xz + xp) / 2, 0.02]);
  t.nota('dx', 'Cordolo in calcestruzzo armato', [(xp + xq) / 2, (y1 + y2) / 2]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: 0, verso: -1, lungo: -L + 0.08, cima: hz + 0.02, lato: 'sx' });
}

// scarico del tetto piano: due imbuti, uno raccordato alla guaina e uno alla barriera al vapore, e il tubo isolato nel foro del solaio
function naltScarico(l, n) {
  const t = naltTavola(l), c = naltTetto(n.tetto.strati), L = 0.5, r = 0.05, k = 0.005, f = 0.12, fl = 0.17, basso = -c.s - 0.14, yg = -naltTelo(c.p, Math.max(0, c.gua.i), l), ib = c.p.findIndex((s, i) => i > c.iso.i && mtrDi(s.materiale).linea), yb = ib < 0 ? -c.iso.a : -naltTelo(c.p, ib, l), g = 0.105;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]);
    q.taglio([L, 0], [L, -c.s]);
    c.p.forEach((s, i) => {
      const x = i < c.gua.i ? g : i <= c.iso.i ? r + k : f;
      if (mtrDi(s.materiale).linea) q.telo(s.materiale, [i === c.gua.i || i === ib ? r + 0.02 : x, -naltTelo(c.p, i, l)], [L, -naltTelo(c.p, i, l)]);
      else if (s.materiale === 'PIGNATTE') { q.rett('CLS-ARMATO', f, -s.a, f + 0.12, -s.da, 0, { senza: [1] }); t.stesi([s], v < 0 ? [-L, -f - 0.12] : [f + 0.12, L]); }
      else q.rett(s.materiale, x, -s.a, L, -s.da);
    });
    // il foro intorno al tubo è riempito di isolante
    q.rett('PUR', r + k, -c.s, f, yb - k);
    // imbuto di sotto, con la flangia sulla barriera; imbuto di sopra, infilato nel primo, con la flangia sulla guaina
    q.pezzo('ALLUMINIO', [[r, basso], [r + k, basso], [r + k, yb - k], [fl, yb - k], [fl, yb], [r, yb]]);
    q.pezzo('ALLUMINIO', [[r - 0.008, yb - 0.06], [r - 0.003, yb - 0.06], [r - 0.003, yb + 0.03], [r + k, yb + 0.045], [r + k, yg - k], [fl, yg - k], [fl, yg], [r - 0.008 + k, yg], [r - 0.008, yg - 0.02]]);
    // paraghiaia: un cestello forato, più alto della ghiaia
    q.chiusa(DET_PENNE.taglio, [g - 0.006, yg + 0.004], [g, yg + 0.004], [g, 0.025], [0, 0.025], [0, 0.019], [g - 0.006, 0.019]);
    for (let y = yg + 0.014; y < 0.012; y += 0.014) q.vista([0, y], [g - 0.006, y]);
    q.tondo([r - 0.0045, yb - 0.03], 0.003, { pieno: true });
  }
  t.taglio([-r - 0.01, basso], [r + 0.01, basso]);
  t.segni.push({ tipo: 'linea', da: [0, basso - 0.03], a: [0, 0.06], penna: DET_PENNE.fine, tipoLinea: 'tratto-punto' });
  for (const v of [-1, 1]) { const y = 0.075, a = v * (L - 0.05), b = v * (L - 0.16); t.vista([a, y], [b, y]); t.vista([b + v * 0.02, y + 0.007], [b, y], [b + v * 0.02, y - 0.007]); }
  t.nota('sx', nosStrato(c.sopra, 'GHIAIA') ? 'Paraghiaia' : 'Griglia dello scarico', [-0.06, 0.022]);
  t.nota('sx', ['Imbuto di sopra, con la flangia', 'saldata alla guaina'], [-fl + 0.02, yg]);
  t.nota('sx', ib >= 0 && nosDi(['Imbuto di sotto, con la flangia', 'sulla barriera al vapore'], c.p[ib]), [-fl + 0.02, yb]);
  t.nota('sx', ['Isolante intorno al tubo,', 'contro la condensa'], [-(r + f) / 2, -c.porta.da - c.porta.spessore / 2]);
  t.nota('sx', 'Tubo di scarico', [-r - 0.003, basso + 0.04]);
  t.nota('sx', 'Pendenza verso lo scarico, almeno 2%', [-L + 0.1, 0.075]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: 0, verso: -1, lungo: L - 0.1, cima: 0.1 });
}

// ---------- tetti inclinati ----------
// naltFalda(t, [x, y], gradi) -> la tavola lungo la falda: X sale lungo la pendenza, Y è perpendicolare; più due aiuti per i tagli a piombo:
//   su(X) -> una funzione che a ogni Y della falda dà il punto sulla verticale X;   quota(X, y) -> la Y del disegno, sulla verticale X, del piano y
function naltFalda(t, [px, py], gradi) {
  const c = Math.cos(disRad(gradi)), s = Math.sin(disRad(gradi)), f = t.con(([x, y]) => [px + x * c - y * s, py + x * s + y * c]);
  const su = X => y => ((X - px) + y * s) / c;
  return Object.assign(f, { su, quota: (X, y) => py + su(X)(y) * s + y * c, tra: (materiale, X1, X2, y1, y2, g, opz) => f.pezzo(materiale, [[su(X1)(y1), y1], [su(X2)(y1), y1], [su(X2)(y2), y2], [su(X1)(y2), y2]], g, opz) });
}
// naltManto(f, strati, cima, da, a, tegole): gli strati sopra l'isolante. Le tegole si disegnano una per una, da "tegole" in su: la testa sul
// suo listello, la coda sopra la testa di quella più in basso;
// l'aria ventilata ha le sue frecce; il resto sono strati stesi da "da" ad "a", capi scritti come in stesi(). fine: dove si fermano tegole e aria, se prima di a; sinistra: un taglio sulle tegole;
// primo: il listello più alto in gronda
const naltCapo = (v, y) => (typeof v === 'function' ? v(y) : v);
const NALT_TEGOLA = { passo: 0.34, lunga: 0.4 };
function naltManto(f, strati, cima, da, a, tegole, { fine = null, sinistra = -Infinity, primo = true } = {}) {
  const val = naltCapo, { passo, lunga } = NALT_TEGOLA, i = strati.findIndex(s => s.materiale === 'TEGOLE'), ultimo = fine || a;
  strati.forEach((s, k) => {
    const y1 = cima - s.a, y2 = cima - s.da, sp = s.spessore;
    if (k === i) { for (let x = val(tegole, y1); x < val(ultimo, y1) - 0.1; x += passo) { const b = Math.max(x, sinistra), e = Math.min(x + lunga, val(ultimo, y1)), su = z => y1 + sp * 0.45 * (1 - (z - x) / lunga), g = sp * 0.3; if (e - b > 0.03) f.pezzo('MATTONI-PARAMENTO', [[b, su(b)], [e, su(e)], [e, su(e) + g], [b, su(b) + g]]); } }
    else if (s.materiale === 'ARIA-LISTELLI' && i >= 0) { if (primo) f.rett('LEGNO-TESTA', val(da, y1), y1, val(da, y1) + 0.04, y2 + 0.016); for (let x = val(tegole, y1) + lunga - 0.05; x < val(ultimo, y1) - 0.04; x += passo) if (x > sinistra) f.rett('LEGNO-TESTA', x, y1, x + 0.04, y2); }
    else f.stesi(strati, [da, a], { cima, salta: strati.map((x, j) => j).filter(j => j !== k), ...(s.materiale === 'ARIA-VENTILATA' && fine ? { lunghi: { [k]: [da, fine] } } : {}) });
    if (s.materiale === 'ARIA-VENTILATA') f.vista([val(da, y2), y2], [val(ultimo, y2), y2]);   // il controlistello, dietro il taglio
  });
}
// gli strati sotto l'isolante, verso la stanza: i listelli sono tagliati ogni 40 cm
function naltFodera(f, strati, cima, da, a) {
  strati.forEach((s, k) => {
    if (s.materiale === 'ARIA-LISTELLI') { const y1 = cima - s.a; for (let x = naltCapo(da, y1) + 0.06; x < naltCapo(a, y1) - 0.05; x += 0.4) f.rett('LEGNO-TESTA', x, y1, x + 0.05, cima - s.da); }
    else f.stesi(strati, [da, a], { cima, salta: strati.map((x, j) => j).filter(j => j !== k) });
  });
}
// canale di gronda mezzo tondo, con il bordo arrotolato e la staffa; lo zero è in alto al centro
function naltCanale(t, [x, y], r = 0.065) {
  const k = 0.006;
  t.telo('LAMIERA', [x - r - 0.004, y - 0.002], [x - r - 0.008, y + 0.006], [x - r, y + 0.01], ...libCurva(x, y, r, r, 180, 360, 14), [x + r, y + 0.02]);
  t.vista(...libCurva(x, y, r + k, r + k, 185, 360, 14), [x + r + k, y + 0.03]);
}
const NALT_PENDENZA = 20;   // gradi: circa 36 per cento, misura corrente per le tegole

// gronda con i travetti che sporgono: il cappotto sale fra i travetti e incontra l'isolante del tetto. Se negli strati c'è l'aria ventilata, entra dalla gronda.
// Zero: filo esterno della parete; la Y è quella del filo di sotto dei travetti sulla faccia esterna della muratura
function naltGronda(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), c = naltTetto(n.tetto.strati), { iso, porta } = m, xp = porta.da, xq = porta.a, D = c.iso.a, sp = c.iso.spessore, fondo = D - c.s, F = naltFalda(t, [xp, 0], NALT_PENDENZA), co = Math.cos(disRad(NALT_PENDENZA));
  const xG = -0.4, X2 = m.s + 0.42, S = (X2 - xp) / co, basso = -0.56, yc = -0.08, sotto = c.p.slice(c.iso.i + 1), q = (x, y) => F.quota(x, y), aria = c.sopra.find(s => s.materiale === 'ARIA-VENTILATA'), tavole = c.sopra.some(s => ['legno', 'lastre'].includes(naltGenere(s)));
  t.taglio([0, basso], [m.s, basso]); F.taglio([S, D], [S, fondo]);
  // parete
  for (const s of [...m.est, iso]) t.pezzo(s.materiale, [[s.da, basso], [s.a, basso], [s.a, q(s.a, sp)], [s.da, q(s.da, sp)]], 90);
  t.inpiedi(m.mezzo, basso, yc);
  t.rett(porta.materiale, xp, basso, xq, yc - 0.2, 90); t.rett('CLS-ARMATO', xp, yc - 0.2, xq, yc);
  for (const s of m.int) if (!mtrDi(s.materiale).linea) t.pezzo(s.materiale, [[s.da, basso], [s.a, basso], [s.a, q(s.a, fondo)], [s.da, q(s.da, fondo)]], 90);
  const x1 = xp + 0.05, x2 = Math.min(x1 + 0.12, xq - 0.02);
  t.pezzo('LEGNO-TESTA', [[x1, yc], [x2, yc], [x2, q(x2, 0)], [x1, q(x1, 0)]]);
  t.pezzo(c.iso.materiale, [[xp, yc], [x1, yc], [x1, q(x1, 0)], [xp, 0]]); t.pezzo(c.iso.materiale, [[x2, yc], [xq, yc], [xq, q(xq, 0)], [x2, q(x2, 0)]]);
  // tetto
  F.pezzo(c.iso.materiale, [[F.su(xp)(0), 0], [S, 0], [S, sp], [F.su(xp)(sp), sp]]);
  naltFodera(F, sotto, D, F.su(xq), S);
  const xf = xG - 0.022;
  naltManto(F, c.sopra, D, F.su(xf), S, F.su(xf - 0.055));
  if (!tavole) F.tra('LEGNO-LUNGO', xG, 0, sp - 0.02, sp);
  F.vista([F.su(xG)(0), 0], [F.su(0)(0), 0]);
  t.pezzo('LEGNO-LUNGO', [[xf, q(xG, 0) - 0.01], [xG, q(xG, 0) - 0.01], [xG, q(xG, sp)], [xf, q(xf, sp)]], 90);
  // canale, e la lamiera che ci porta l'acqua del telo
  const g = [xf - 0.072, q(xf - 0.072, D - c.p[0].a) - 0.05], yt = sp + (tavole ? c.sopra.filter(s => ['legno', 'lastre'].includes(naltGenere(s))).reduce((s, x) => s + x.spessore, 0) : 0) + detMm(0.5, l);
  naltCanale(t, g);
  t.telo('LAMIERA', F.punto([F.su(xG)(yt) + 0.14, yt]), [xf - 0.012, q(xf - 0.012, yt)], [xf - 0.012, g[1] - 0.012]);
  if (aria) t.segni.push({ tipo: 'polilinea', chiusa: false, tipoLinea: 'tratti-fitti', penna: DET_PENNE.taglio, punti: [D - aria.a, D - aria.da].map(y => F.punto([F.su(xf)(y), y])) });
  t.nota('sx', 'Canale di gronda', [g[0] - 0.03, g[1] - 0.058]);
  if (aria) t.nota('sx', ['Ingresso dell\'aria, con rete', 'contro insetti e uccelli'], [xf, q(xf, D - (aria.da + aria.a) / 2)]);
  t.nota('sx', nosDi(['Lamiera: porta nel canale', 'l\'acqua del telo'], nosStrato(c.sopra, 'teli')), [xf - 0.012, q(xf - 0.012, yt) - 0.02]);
  t.nota('sx', 'Travetto che sporge', [-0.2, q(-0.2, sp / 2)]);
  t.nota('sx', nosDi([naltIlCappotto(m) + ' sale fra i travetti e', 'incontra l\'isolante del tetto'], iso), [(iso.da + iso.a) / 2, 0.02]);
  t.nota('dx', 'Dormiente', [(x1 + x2) / 2, yc + 0.05]);
  t.nota('dx', 'Cordolo in calcestruzzo armato', [(xp + xq) / 2, yc - 0.12]);
  const X = X2 - 0.16;
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: q(X, D), verso: -1, lungo: X, cima: F.punto([S, D])[1] + 0.02, pendenza: Math.tan(disRad(NALT_PENDENZA)) });
}

// gronda a filo con solaio inclinato pesante: l'isolante gira l'angolo senza interrompersi
function naltGrondaPesante(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), c = naltTetto(n.tetto.strati), { iso, porta } = m, xp = porta.da, xq = porta.a, D = c.porta.a, sp = c.porta.spessore, fondo = D - c.s, F = naltFalda(t, [xp, 0], NALT_PENDENZA), co = Math.cos(disRad(NALT_PENDENZA)), q = (x, y) => F.quota(x, y);
  const X2 = m.s + 0.62, S = (X2 - xp) / co, basso = -0.5, yc = -0.12, i1 = D - c.iso.a, i2 = D - c.iso.da, xb = 0.05, s0 = F.su(xq)(0), g = [-0.082, q(-0.082, D - c.p[0].a) - 0.04];
  t.taglio([0, basso], [m.s, basso]); F.taglio([S, D], [S, fondo]);
  for (const s of [...m.est, iso]) t.pezzo(s.materiale, [[s.da, basso], [s.a, basso], [s.a, q(s.a, i1)], [s.da, q(s.da, i1)]], 90);
  t.inpiedi(m.mezzo, basso, yc); t.rett(porta.materiale, xp, basso, xq, yc, 90);
  for (const s of m.int) if (!mtrDi(s.materiale).linea) t.pezzo(s.materiale, [[s.da, basso], [s.a, basso], [s.a, q(s.a, fondo)], [s.da, q(s.da, fondo)]], 90);
  t.pezzo('CLS-ARMATO', [[xp, yc], [xq, yc], [xq, q(xq, 0)], F.punto([s0, sp]), [xp, q(xp, sp)]], 0, { senza: [2] });
  F.stesi([c.porta], [s0, S], { cima: D });
  F.stesi(c.mezzo, [F.su(0), S], { cima: D }); F.stesi(c.sotto, [F.su(xq), S], { cima: D });
  F.pezzo(c.iso.materiale, [[F.su(xb)(i1), i1], [S, i1], [S, i2], [F.su(xb)(i2), i2]]); F.tra('LEGNO-TESTA', 0, xb, i1, i2);
  naltManto(F, c.sopra, D, F.su(0), S, F.su(-0.06));
  naltCanale(t, g);
  const yt = i2 + detMm(0.5, l), a = F.punto([F.su(0)(yt) + 0.16, yt]);
  t.telo('LAMIERA', a, [-0.012, q(-0.012, yt)], [-0.012, g[1] - 0.012]);
  t.nota('sx', 'Canale di gronda', [g[0] - 0.03, g[1] - 0.058]);
  t.nota('sx', nosDi(['Lamiera: porta nel canale', 'l\'acqua della guaina'], c.gua), [-0.012, q(-0.012, yt) - 0.03]);
  t.nota('sx', 'Listello di bordo', [xb / 2, q(xb / 2, (i1 + i2) / 2)]);
  t.nota('sx', nosDi([(m.cappotto ? 'Cappotto' : 'Isolante della parete') + ' e isolante del tetto', 'si toccano: ponte termico ridotto'], iso), [(iso.da + iso.a) / 2, q((iso.da + iso.a) / 2, i1) - 0.03]);
  t.nota('dx', 'Cordolo in calcestruzzo armato', [(xp + xq) / 2, 0.06]);
  const X = X2 - 0.16;
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: q(X, D), verso: -1, lungo: X, cima: F.punto([S, D])[1] + 0.02, pendenza: Math.tan(disRad(NALT_PENDENZA)) });
}

// colmo ventilato, con la trave in vista. Zero: il punto in cui si incontrano le facce di sotto delle due falde
function naltColmo(l, n) {
  const t = naltTavola(l), c = naltTetto(n.tetto.strati), D = c.s, co = Math.cos(disRad(NALT_PENDENZA)), S = 0.6 / co, b = 0.08, hr = 0.16, xa = 0.05;
  const falde = [1, -1].map(v => naltFalda(t.con(([x, y]) => [v * x, y]), [0, 0], NALT_PENDENZA)), F = falde[0], q = (x, y) => F.quota(x, y), aria = c.sopra.find(s => s.materiale === 'ARIA-VENTILATA');
  for (const f of falde) {
    f.taglio([-S, D], [-S, -hr]);
    // dalla gronda al colmo: le tegole si contano dal basso, e la loro fila finisce vicino al colmo
    const fine = f.su(-xa);
    naltManto(f, c.sopra, D, -S, f.su(0), y => fine(y) - NALT_TEGOLA.lunga - 2 * NALT_TEGOLA.passo, { fine, sinistra: -S, primo: false });
    f.stesi(c.p.slice(c.iso.i), [-S, f.su(0)], { cima: D });
    f.vista([-S, -hr], [f.su(-b)(-hr), -hr]);
  }
  t.pezzo('LAMELLARE', [[-b, q(-b, 0)], [-b, -0.34], [b, -0.34], [b, q(-b, 0)], [0, 0]]);
  // listello di colmo, sottocolmo che lascia uscire l'aria, tegola di colmo
  const r = 0.12, ys = q(-r, D - c.p[0].spessore * 0.63), k = 0.015, yl = q(0, D - (c.sopra.length ? c.sopra[c.sopra.length - 1].a : 0));
  t.rett('LEGNO-TESTA', -0.02, yl, 0.02, ys + 0.075, 90);
  t.pezzo('MATTONI-PARAMENTO', [...libCurva(0, ys, r, r * 0.85, 0, 180, 16), ...libCurva(0, ys, r - k, r * 0.85 - k, 180, 0, 16)]);
  for (const v of [-1, 1]) { t.segni.push({ tipo: 'polilinea', chiusa: false, tipoLinea: 'tratti-fitti', penna: DET_PENNE.taglio, punti: [[v * 0.02, ys + 0.07], [v * 0.06, ys + 0.055], [v * 0.098, ys + 0.004]] }); }
  t.nota('sx', 'Tegola di colmo', [-0.07, ys + 0.085]);
  t.nota('sx', ['Sottocolmo traforato:', 'da qui esce l\'aria'], [-0.08, ys + 0.03]);
  if (aria) t.nota('sx', 'Aria ventilata sotto le tegole', [-0.32, q(-0.32, D - (aria.da + aria.a) / 2)]);
  t.nota('sx', nosDi('Telo continuo sopra il colmo', nosStrato(c.sopra, 'teli')), [-0.03, yl - 0.03 * Math.tan(disRad(NALT_PENDENZA))]);
  t.nota('sx', 'Travetto in vista', [-0.38, q(-0.38, -hr / 2)]);
  t.nota('dx', 'Trave di colmo in legno lamellare', [0.05, -0.24]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: q(-0.42, D), verso: -1, lungo: 0.42, cima: ys + r + 0.02, pendenza: Math.tan(disRad(NALT_PENDENZA)) });
}

// bordo laterale: la sezione è di traverso alla pendenza, quindi gli strati sono in piano e i travetti si vedono di testa. Zero: filo esterno, sotto i travetti
function naltBordo(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), c = naltTetto(n.tetto.strati), { iso, porta } = m, xp = porta.da, xq = porta.a, D = c.iso.a, sp = c.iso.spessore, xG = -0.24, R = m.s + 0.5, basso = -0.42, w = 0.08, bt = 0.05;
  t.taglio([0, basso], [m.s, basso]); t.taglio([R, D], [R, D - c.s]);
  t.inpiedi([...m.est, iso], basso, sp); t.inpiedi(m.mezzo, basso, 0);
  t.rett(porta.materiale, xp, basso, xq, -0.2, 90); t.rett('CLS-ARMATO', xp, -0.2, xq, 0); t.inpiedi(m.int, basso, D - c.s);
  const travi = [xp + 0.04, xp + 0.04 + 0.6].filter(x => x + w < R);
  let x = xp; for (const a of travi) { t.rett(c.iso.materiale, x, 0, a, sp); t.rett('LEGNO-TESTA', a, 0, a + w, sp); x = a + w; } t.rett(c.iso.materiale, x, 0, R, sp);
  naltFodera(t, c.p.slice(c.iso.i + 1), D, xq, R);
  const tavole = c.sopra.some(s => ['legno', 'lastre'].includes(naltGenere(s)));
  c.sopra.forEach((s, i) => {
    const y1 = D - s.a, y2 = D - s.da;
    if (s.materiale === 'TEGOLE') {   // tegole di traverso: piano e onda, una ogni 22 cm
      const g = s.spessore * 0.28, h = s.spessore - g, onda = u => { const k = ((u % 0.22) + 0.22) % 0.22; return k < 0.11 ? h * 0.12 : h * (0.12 + 0.88 * Math.sin(Math.PI * (k - 0.11) / 0.11)); }, pt = []; for (let u = 0; xG + 0.02 + u < R + 1e-9; u += 0.01) pt.push([xG + 0.02 + u, y1 + onda(u)]); pt.push([R, y1 + onda(R - xG - 0.02)]);
      t.pezzo('MATTONI-PARAMENTO', [...pt, ...pt.slice().reverse().map(([a, b]) => [a, b + g])]);
    } else if (s.materiale === 'ARIA-LISTELLI') t.rett('LEGNO-LUNGO', xG, y1, R, y2);
    else if (s.materiale === 'ARIA-VENTILATA') for (const a of [xG, ...travi.map(a => a + (w - bt) / 2)]) t.rett('LEGNO-TESTA', a, y1, a + bt, y2);
    else t.stesi(c.sopra, [xG, R], { cima: D, salta: c.sopra.map((z, j) => j).filter(j => j !== i) });
  });
  if (!tavole) t.rett('LEGNO-LUNGO', xG, sp - 0.02, 0, sp);
  t.vista([xG, sp - 0.11], [0, sp - 0.11]);
  t.rett('LEGNO-LUNGO', xG - 0.022, sp - 0.14, xG, D - c.p[0].a, 90);
  const ys = D - c.p[0].a + 0.003;
  t.telo('LAMIERA', [xG + 0.1, ys], [xG + 0.012, ys], [xG + 0.012, D + 0.012], [xG - 0.034, D + 0.012], [xG - 0.034, sp - 0.06], [xG - 0.044, sp - 0.072]);
  t.nota('sx', ['Scossalina laterale, risvoltata', 'sotto le tegole'], [xG - 0.034, D - 0.04]);
  t.nota('sx', 'Tavola di bordo', [xG - 0.011, sp - 0.1]);
  t.nota('sx', ['Travetti corti di traverso', 'che portano lo sporto'], [-0.12, sp - 0.07]);
  t.nota('sx', nosDi([naltIlCappotto(m) + ' sale fino al tavolato', 'e incontra l\'isolante del tetto'], iso), [(iso.da + iso.a) / 2, 0.02]);
  t.nota('dx', 'Travetto', [travi[travi.length - 1] + w / 2, sp / 2]);
  t.nota('dx', 'Cordolo in calcestruzzo armato', [(xp + xq) / 2, -0.1]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: D, verso: -1, lungo: R - 0.2, cima: D + 0.04 });
}

// ---------- canna fumaria ----------
// la canna fra due quote, tagliata sull'asse: condotto, isolante, camicia. Restituisce quanto è larga dal centro
function naltCanna(t, y1, y2) {
  const strati = [['MATTONI-PIENI', 0.02], ['LANA-PANNELLO', 0.03], ['CLS-LEGGERO', 0.05]];
  let x = 0.09; for (const [materiale, s] of strati) { for (const v of [-1, 1]) t.rett(materiale, v * x, y1, v * (x + s), y2, 90); x += s; }
  t.segni.push({ tipo: 'linea', da: [0, y1], a: [0, y2], penna: DET_PENNE.fine, tipoLinea: 'tratto-punto' });
  return x;
}
const NALT_DISTACCO = 0.05;   // dalla faccia della canna ai materiali che bruciano: la misura è della fonte
function naltCannaSolaio(l, n) {
  const t = naltTavola(l), c = naltTetto(n.solaio.strati), L = 0.66, alto = 0.3, basso = -c.s - 0.25, d = NALT_DISTACCO, w = 0.08, ya = -c.iso.da, yb = -c.iso.a;
  t.taglio([-0.2, alto], [0.2, alto]); t.taglio([-0.2, basso], [0.2, basso]);
  const r = naltCanna(t, basso, alto), x = r + d, sotto = c.p.slice(c.iso.i + 1);
  for (const v of [-1, 1]) {
    const q = t.con(([a, b]) => [v * a, b]);
    q.taglio([L, 0], [L, -c.s]);
    const ty = t.con(p => p), lungo = v < 0 ? [-L, -x] : [x, L];
    ty.stesi(c.sopra, lungo);
    q.rett('LEGNO-TESTA', x, yb, x + w, ya); q.rett(c.iso.materiale, x + w, yb, L, ya); naltFodera(q, sotto, 0, x, L);
    const p = Math.min(0.03, -ya / 2);
    q.rett('LASTRE-PIETRA', r, -p, x, 0); q.rett('CLS', r, yb, x, -p); q.telo('SEPARATORE', [r + detMm(0.5, l), -p], [r + detMm(0.5, l), yb]);
    q.telo('LAMIERA', [r, yb], [r, -c.s - 0.003], [x + 0.03, -c.s - 0.003]);
  }
  t.nota('sx', ['Fascia in materiale che', 'non brucia, almeno 5 cm'], [-r - d / 2, (ya + yb) / 2]);
  t.nota('sx', 'Strato separatore: la canna è libera di dilatarsi', [-r - detMm(0.5, l), yb + 0.04]);
  t.nota('sx', 'Travetto di bordo del foro', [-x - w / 2, yb + 0.05]);
  t.nota('sx', 'Lamiera di chiusura', [-x + 0.01, -c.s - 0.003]);
  t.nota('dx', 'Condotto', [0.1, basso + 0.1]); t.nota('dx', 'Isolante', [0.125, basso + 0.07]); t.nota('dx', 'Camicia in blocchi leggeri', [0.165, basso + 0.04]);
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: L - 0.1, cima: 0.05 });
}
function naltCannaTetto(l, n) {
  const t = naltTavola(l), c = naltTetto(n.tetto.strati), D = c.iso.a, sp = c.iso.spessore, fondo = D - c.s, F = naltFalda(t, [0, 0], NALT_PENDENZA), co = Math.cos(disRad(NALT_PENDENZA)), q = (x, y) => F.quota(x, y), L = 0.66, S = L / co, d = NALT_DISTACCO, w = 0.08, alto = q(0.2, D) + 0.34, basso = q(-0.2, fondo) - 0.2;
  t.taglio([-0.2, alto], [0.2, alto]); t.taglio([-0.2, basso], [0.2, basso]);
  const r = naltCanna(t, basso, alto), x = r + d, sotto = c.p.slice(c.iso.i + 1), manto = c.p[0].spessore, yt = D - manto;
  F.taglio([-S, D], [-S, fondo]); F.taglio([S, D], [S, fondo]);
  naltManto(F, c.sopra, D, -S, F.su(-x), y => F.su(-r - 0.03)(y) - NALT_TEGOLA.lunga - NALT_TEGOLA.passo, { fine: F.su(-r - 0.03), sinistra: -S, primo: false });
  naltManto(F, c.sopra, D, F.su(x), S, F.su(x + 0.06), { primo: false });
  for (const [a, b, e, v] of [[-x - w, -x, -S, -1], [x, x + w, S, 1]]) {
    F.tra('LEGNO-TESTA', a, b, 0, sp);
    const lato = v < 0 ? [[e, 0], [F.su(a)(0), 0], [F.su(a)(sp), sp], [e, sp]] : [[F.su(b)(0), 0], [e, 0], [e, sp], [F.su(b)(sp), sp]];
    F.pezzo(c.iso.materiale, lato);
    if (v > 0) naltFodera(F, sotto, D, F.su(x), S); else naltFodera(F, sotto, D, -S, F.su(-x));
    const su = sp + c.sopra.filter(s => ['legno', 'lastre'].includes(naltGenere(s))).reduce((k, s) => k + s.spessore, 0);
    F.tra('LANA-PANNELLO', v < 0 ? -x : r, v < 0 ? -r : x, fondo, su, 90);
  }
  // scossaline: a valle sopra le tegole, a monte sotto; una seconda lamiera infilata nella canna copre il bordo di entrambe
  const k = 0.005, y1 = q(-r, D) + 0.16, y2 = q(r, D) + 0.16;
  t.telo('LAMIERA', [-r - k, y1], [-r - k, q(-r - k, D - manto * 0.7) + 0.005], [-r - 0.2, q(-r - 0.2, D - manto * 0.5) + 0.005], [-r - 0.21, q(-r - 0.21, D - manto * 0.5) - 0.006]);
  t.telo('LAMIERA', [r + k, y2], [r + k, q(r + k, yt) + 0.006], [r + 0.07, q(r + 0.07, yt) + 0.004], [r + 0.26, q(r + 0.26, yt) + 0.004]);
  for (const [v, y] of [[-1, y1], [1, y2]]) t.telo('LAMIERA', [v * (r - 0.02), y + 0.02], [v * (r + 2.6 * k), y + 0.02], [v * (r + 2.6 * k), y - 0.05], [v * (r + 4.5 * k), y - 0.06]);
  t.nota('sx', ['Scossalina a valle,', 'sopra le tegole'], [-r - 0.12, q(-r - 0.12, D - manto * 0.58) + 0.005]);
  t.nota('sx', ['Lamiera infilata nella canna,', 'copre il risvolto'], [-r - 2.6 * k, y1]);
  t.nota('sx', ['Fascia in materiale che', 'non brucia, almeno 5 cm'], [-r - d / 2, q(-r - d / 2, sp / 2)]);
  t.nota('sx', 'Travetto di bordo del foro', [-x - w / 2, q(-x - w / 2, sp * 0.3)]);
  t.nota('dx', ['Scossalina a monte,', 'sotto le tegole'], [r + k, y2 - 0.08]);
  t.nota('dx', 'Condotto, isolante, camicia', [0.165, basso + 0.05]);
  const X = L - 0.1;
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: q(X, D), verso: -1, lungo: X, cima: Math.max(alto, F.punto([S, D])[1]) - 0.02, pendenza: Math.tan(disRad(NALT_PENDENZA)) });
}

// ---------- giunti fra corpi di fabbrica: due metà uguali, il taglio nel mezzo ----------
const NALT_GIUNTO = 0.025;   // mezza larghezza
function naltGiuntoTetto(l, n) {
  const t = naltTavola(l), c = naltTetto(n.tetto.strati), L = 0.56, j = NALT_GIUNTO, a = j + 0.12, b = a + 0.05, hc = 0.17, y1 = -c.porta.da, y2 = -c.porta.a, yg = -naltTelo(c.p, Math.max(0, c.gua.i), l), sm = 0.03, hb = hc + 0.02;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]);
    q.taglio([L, 0], [L, -c.s]);
    // solaio e cordolo rialzato, in un getto solo
    if (c.porta.materiale === 'CLS-ARMATO') q.pezzo('CLS-ARMATO', [[j, y2], [L, y2], [L, y1], [a, y1], [a, hc], [j, hc]]);
    else { q.pezzo('CLS-ARMATO', [[j, y2], [a + 0.1, y2], [a + 0.1, y1], [a, y1], [a, hc], [j, hc]], 0, c.porta.materiale === 'PIGNATTE' ? { senza: [1] } : {}); t.stesi([c.porta], v < 0 ? [-L, -a - 0.1] : [a + 0.1, L]); }
    c.p.forEach((s, i) => {
      if (i === c.porta.i || i === c.gua.i) return;
      const y = -naltTelo(c.p, i, l), fuori = i > c.porta.i;
      if (mtrDi(s.materiale).linea) { if (i > c.iso.i && !fuori) q.telo(s.materiale, [L, y], [a + 0.004, y], [a + 0.004, -c.iso.da]); else q.telo(s.materiale, [L, y], [b + sm, y]); }
      else if (c.gua.i >= 0 && Math.abs(s.a - c.gua.da) < 1e-6 && s.spessore > sm) q.pezzo(s.materiale, [[b + sm, -s.a], [L, -s.a], [L, -s.da], [b, -s.da], [b, -s.a + sm]]);
      else q.rett(s.materiale, fuori ? j : i <= c.iso.i ? b : a, -s.a, L, -s.da);
    });
    q.rett('XPS', a, -c.iso.a, b, hc, 90); q.pezzo('XPS', [[b, yg], [b + sm, yg], [b, yg + sm]]);
    q.rett('MULTISTRATO', j, hc, b, hb);
    q.telo('GUAINA', [L, yg], [b + sm, yg], [b, yg + sm], [b, hb], [j, hb], ...[[0.72, 0.03], [0, 0.045]].map(([x, d]) => [j * x, hb - d]));
    q.telo('LAMIERA', [b + 0.03, hb - 0.072], [b + 0.018, hb - 0.06], [b + 0.018, hb + 0.02], [v < 0 ? 0.012 : -0.045, hb + (v < 0 ? 0.042 : 0.048)]);
    q.pieno([b + 0.003, hb - 0.035], [b + 0.018, hb - 0.035], [b + 0.018, hb - 0.027], [b + 0.003, hb - 0.027]);
  }
  t.rett('LANA', -j, y2 + 0.03, j, hb - 0.06, 90);
  t.telo('BARRIERA-VAPORE', [-j, y2 + 0.05], [-j * 0.7, y2 + 0.022], [j * 0.7, y2 + 0.022], [j, y2 + 0.05]);
  const sotto = -c.s - 0.003;
  t.telo('LAMIERA', [-0.08, sotto], [0.08, sotto]); t.telo('LAMIERA', [-0.02, sotto], [-0.014, sotto + 0.03]); t.telo('LAMIERA', [0.02, sotto], [0.014, sotto + 0.03]);
  t.nota('sx', ['Lamiera in due pezzi che', 'scorrono uno sull\'altro'], [-0.1, hb + 0.032]);
  t.nota('sx', ['Guaina risvoltata, con un\'ansa', 'che segue i movimenti'], [-j * 0.7, hb - 0.031]);
  t.nota('sx', 'Cordolo rialzato, isolato verso il tetto', [-(j + a) / 2, 0.06]);
  t.nota('sx', ['Isolante comprimibile', 'nel giunto'], [0, y1 + 0.06]);
  t.nota('sx', 'Barriera al vapore, con ansa', [-j * 0.5, y2 + 0.022], true);
  t.nota('sx', ['Coprigiunto interno,', 'fissato da un lato solo'], [-0.06, sotto]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: 0, verso: -1, lungo: L - 0.1, cima: 0.06 });
}
function naltGiuntoMuro(l, n) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), m = naltMuro(n.parete.strati), { iso, porta, paramento } = m, L = 0.38, j = NALT_GIUNTO, f = paramento || porta, xi = iso.da, xp = porta.da;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]);
    q.taglio([L, 0], [L, m.s]);
    m.p.forEach((s, i) => { if (mtrDi(s.materiale).linea) q.telo(s.materiale, [j, naltTelo(m.p, i, l)], [L, naltTelo(m.p, i, l)]); else { const x = m.est.includes(s) && naltGenere(s) === 'aria' ? j + 0.05 : j; q.pezzo(s.materiale, [[x, s.da], [L, s.da], [L, s.a], [x, s.a]], 0); } });
    for (const s of m.est) if (naltGenere(s) === 'aria' && s.spessore > 0) q.rett('XPS', j, s.da, j + 0.05, s.a);   // l'intercapedine si chiude sul giunto
  }
  t.rett('LANA', -j, f.da + 0.035, j, xp - 0.005, 90); t.rett('LANA', -j, xp + 0.035, j, porta.a, 90);
  // nastro impermeabile a soffietto, fissato ai due muri interni
  t.telo('GUAINA', [-0.1, xp], [-j, xp], [-j * 0.6, xp + 0.03], [j * 0.6, xp + 0.03], [j, xp], [0.1, xp]);
  t.pieno([-j, f.da + 0.004], [-j * 0.5, f.da + 0.008], [j * 0.5, f.da + 0.008], [j, f.da + 0.004], [j, f.da + 0.016], [-j, f.da + 0.016]); t.tondo([0, f.da + 0.026], 0.0095);
  const d = m.s + 0.002;
  t.telo('LAMIERA', [-0.075, d], [0.075, d]); t.telo('LAMIERA', [-0.018, d], [-0.012, d - 0.03]); t.telo('LAMIERA', [0.018, d], [0.012, d - 0.03]);
  t.nota('sx', 'Sigillante su cordone di fondo', [-j * 0.6, f.da + 0.011]);
  t.nota('sx', ['Nastro impermeabile a soffietto,', 'fissato ai due muri'], [-0.07, xp]);
  t.nota('sx', ['Coprigiunto interno,', 'fissato da un lato solo'], [-0.055, d]);
  if (m.est.some(s => naltGenere(s) === 'aria')) t.nota('dx', 'Intercapedine chiusa sul giunto', [j + 0.03, (paramento ? paramento.a + xi : xi) / 2 || xi]);
  t.nota('dx', 'Isolante comprimibile', [0.008, xp + 0.12]);
  return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: L - 0.1, cima: 0.03 });
}
function naltGiuntoPavimento(l, n) {
  const t = naltTavola(l), p = detPosti(n.solaio.strati), porta = naltPorta(p, -1), s = detSpesso(p), L = 0.5, j = NALT_GIUNTO, w = 0.085, k = 0.006, h = 0.03;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]);
    q.taglio([L, 0], [L, -s]);
    p.forEach((x, i) => {
      const sopra = i < porta.i, da = sopra ? w + k : j;
      if (mtrDi(x.materiale).linea) q.telo(x.materiale, [da, -naltTelo(p, i, l)], [L, -naltTelo(p, i, l)]);
      else if (x.materiale === 'PIGNATTE') { q.rett('CLS-ARMATO', j, -x.a, j + 0.12, -x.da, 0, { senza: [1] }); t.stesi([x], v < 0 ? [-L, -j - 0.12] : [j + 0.12, L]); }
      else q.rett(x.materiale, da, -x.a, L, -x.da);
    });
    // profilo fissato al bordo del solaio: un'ala verticale contro il pavimento, un ripiano per la piastra
    q.pezzo('ALLUMINIO', [[j, -porta.da], [w + k, -porta.da], [w + k, 0], [w, 0], [w, -porta.da + k], [j + k, -porta.da + k], [j + k, -h], [j + 0.03, -h], [j + 0.03, -h + k], [j, -h + k]]);
    q.rett('MALTA', j + k, -porta.da + k, w, -h - 0.004);
    // soffietto di gomma fra la piastra e il profilo
    q.chiusa(DET_PENNE.taglio, [w - 0.016, -0.002], [w, -0.002], [w, -0.018], [w - 0.008, -0.012], [w - 0.016, -0.018]);
  }
  t.pezzo('ACCIAIO', [[-w + 0.016, -0.009], [w - 0.016, -0.009], [w - 0.016, 0], [-w + 0.016, 0]]);
  for (const x of [-j - 0.015, j + 0.015]) t.rett('ACCIAIO', x - 0.008, -h + k, x + 0.008, -0.009);
  t.rett('LANA', -j, -porta.a + 0.03, j, -porta.da - 0.005, 90);
  const d = -s - 0.003;
  t.telo('LAMIERA', [-0.08, d], [0.08, d]); t.telo('LAMIERA', [-0.02, d], [-0.014, d + 0.03]); t.telo('LAMIERA', [0.02, d], [0.014, d + 0.03]);
  t.nota('dx', ['Piastra a filo del pavimento,', 'libera di scorrere'], [0.03, -0.005]);
  t.nota('sx', 'Soffietto di gomma', [-w + 0.004, -0.008]);
  t.nota('sx', 'Profilo fissato al bordo del solaio', [-w - k / 2, -porta.da * 0.7]);
  t.nota('sx', ['Riempimento comprimibile,', 'resistente al fuoco se serve'], [0, -(porta.da + porta.a) / 2]);
  t.nota('sx', ['Coprigiunto nel soffitto,', 'fissato da un lato solo'], [-0.06, d]);
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: L - 0.1, cima: 0.04 });
}

// ---------- scale ----------
// gradini di una rampa in calcestruzzo con pedata e alzata in pietra: l'alzata rientra inclinata, così il piede non inciampa. Zero: il filo della prima pedata
function naltGradino(l) {
  const t = naltTavola(l), P = 0.3, H = 0.17, N = 3, lastra = 0.03, malta = 0.015, rientro = 0.025, sp = 0.02, soletta = 0.15, into = 0.015, g = Math.atan2(H, P), su = lastra + malta;
  // il filo inferiore della soletta: parallelo alla pendenza, a distanza "soletta" dagli spigoli interni dei gradini
  const fx = rientro + sp + 0.01, sotto = (x, d = 0) => (x - P - fx) * H / P + H - su - (soletta + d) / Math.cos(g), x0 = -0.1, x1 = (N - 1) * P + 0.24, y0 = -su, yN = N * H - su;
  const b1 = [x1, sotto(x1)], b0 = [x0, sotto(x0)], d1 = [x1, sotto(x1, into)], d0 = [x0, sotto(x0, into)];
  t.taglio([x1, yN + su], d1); t.taglio([x0, su + y0], d0);
  const cls = [[x0, y0]];
  for (let k = 0; k < N; k++) cls.push([k * P + fx, k * H - su], [k * P + fx, (k + 1) * H - su]);
  t.pezzo('CLS-ARMATO', [...cls, [x1, yN], b1, b0]);
  t.pezzo('INTONACO', [b0, b1, d1, d0], disGradi(g));
  for (let k = -1; k < N; k++) {
    const x = k * P, y = (k + 1) * H, a = k < 0 ? x0 : x, b = k < N - 1 ? (k + 1) * P + rientro + sp : x1;
    t.pezzo('LASTRE-PIETRA', k < 0 ? [[a, y - lastra], [b, y - lastra], [b, y], [a, y]] : [[a + 0.006, y - lastra], [b, y - lastra], [b, y], [a + 0.006, y], [a, y - 0.006], [a, y - lastra + 0.006]]);
    t.rett('MALTA', k < 0 ? a : x + fx, y - su, k < N - 1 ? (k + 1) * P + fx : x1, y - lastra);
    if (k >= 0) {
      t.pezzo('LASTRE-PIETRA', [[x + rientro, y - H], [x + rientro + sp, y - H], [x + rientro + sp, y - lastra], [x + 0.008, y - lastra]], 90);
      t.rett('MALTA', x + rientro + sp, y - H, x + fx, y - lastra, 90);
      for (const d of [0.03, 0.045, 0.06]) t.pieno([x + d, y - 0.002], [x + d + 0.008, y - 0.002], [x + d + 0.008, y + 0.002], [x + d, y + 0.002]);
    }
  }
  if (l <= 20) { t.metti(detQuota([P, 2 * H], [2 * P, 2 * H], 9, l)); t.metti(detQuota([P, H], [P, 2 * H], 6, l)); }
  t.nota('sx', ['Strisce contro lo scivolamento', 'vicino al bordo'], [0.045, H + 0.001]);
  t.nota('sx', ['Alzata inclinata: lo spigolo', 'sporge 2,50 cm e non fa inciampare'], [0.02, H * 0.45]);
  t.nota('dx', 'Pedata in pietra su malta', [2 * P + 0.14, N * H - lastra / 2]);
  t.nota('dx', 'Rampa in calcestruzzo armato', [P + 0.24, H + 0.03]);
  t.nota('dx', 'Intonaco', [(b0[0] + b1[0]) / 2 + 0.1, (d0[1] + d1[1]) / 2 + 0.1 * H / P + into / 2]);
  return t.fine();
}
// corrimano su una parete: staccato quanto basta alla mano, con la staffa che lo prende da sotto. Zero: la faccia della parete, al centro del corrimano
function naltCorrimano(l, n) {
  const t = naltTavola(l), p = detPosti(n.parete.strati), s = detSpesso(p), r = 0.02, d = 0.05, c = [-d - r, 0], h = 0.17, x1 = p[0].a, e = 0.006;
  t.taglio([0, h], [s, h]); t.taglio([0, -h], [s, -h]);
  t.inpiedi(p, -h, h);
  t.pezzo('LEGNO-TESTA', libCurva(c[0], c[1], r, r, 0, 345, 23));
  t.rett('ACCIAIO', c[0] - 0.014, -r - e, c[0] + 0.014, -r + 0.001); t.pezzo('ACCIAIO', [[c[0] - e, -r - e], [c[0] - e, -0.072], [c[0] + 0.006, -0.084], [-e, -0.084], [-e, -0.072], [c[0] + 0.012, -0.072], [c[0] + e, -0.066], [c[0] + e, -r - e]]);
  t.rett('ACCIAIO', -e, -0.115, 0, -0.045, 90);
  for (const y of [-0.1, -0.06]) { t.vista([-e - 0.004, y + 0.005], [-e - 0.004, y - 0.005]); t.vista([-e, y + 0.003], [x1 + 0.05, y + 0.003], [x1 + 0.055, y], [x1 + 0.05, y - 0.003], [-e, y - 0.003]); }
  if (l <= 5) { t.metti(detQuota([c[0] + r, 0], [0, 0], 9, l)); t.metti(detQuota([c[0] - r, 0], [c[0] + r, 0], 14, l)); }
  t.nota('sx', ['Corrimano in legno, diametro 4,00 cm,', 'staccato di 5,00 cm dalla parete'], [c[0] - 0.01, 0.004]);
  t.nota('sx', ['Staffa da sotto: la mano', 'scorre senza staccarsi'], [c[0], -0.06]);
  t.nota('sx', 'Piastra e tasselli', [-e / 2, -0.108]);
  return t.fine({ strati: n.parete.strati, lungo: h - 0.05 });
}

const LIB_NODI_ALTI = [
  naltNodo('NODO-DAVANZALE-CAPPOTTO', 'Davanzale con cappotto', [0.61, 0.97], { parete: 'M-CAPPOTTO-LATERIZIO' }, naltDavanzale, { serve: { parete: 'cappotto' }, fonte: [['allen', 7], ['allen', 285], ['allen', 305]], nota: NALT_INDICATIVE, parole: 'finestra soglia gocciolatoio isolamento esterno' }),
  naltNodo('NODO-DAVANZALE-DOPPIO-STRATO', 'Davanzale con muro a doppio strato', [0.72, 0.97], { parete: 'M-DOPPIO-ARIA' }, naltDavanzale, { serve: { parete: 'paramento' }, fonte: [['allen', 7], ['allen', 340]], nota: NALT_INDICATIVE, parole: 'finestra soglia gocciolatoio cassavuota intercapedine' }),
  naltNodo('NODO-ARCHITRAVE-CAPPOTTO', 'Architrave della finestra con cappotto', [0.61, 0.98], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => naltImbotte(l, n), { serve: { parete: 'cappotto muratura' }, fonte: [['allen', 285], ['allen', 305]], nota: NALT_INDICATIVE, parole: 'isolamento esterno voltino' }),
  naltNodo('NODO-ARCHITRAVE-DOPPIO-STRATO', 'Architrave con muro a doppio strato', [0.72, 0.98], { parete: 'M-DOPPIO-ARIA' }, (l, n) => naltImbotte(l, n), { serve: { parete: 'paramento' }, fonte: [['allen', 12], ['allen', 340]], nota: NALT_INDICATIVE, parole: 'finestra scossalina angolare cassavuota intercapedine' }),
  naltNodo('NODO-SPALLA-CAPPOTTO', 'Spalla della finestra con cappotto', [0.98, 0.61], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => naltImbotte(l, n, { spalla: true }), { serve: { parete: 'cappotto' }, fonte: [['neufert', 99], ['allen', 285]], nota: NALT_PIANTA, parole: 'pianta mazzetta imbotte' }),
  naltNodo('NODO-SPALLA-DOPPIO-STRATO', 'Spalla con muro a doppio strato', [0.98, 0.72], { parete: 'M-DOPPIO-ARIA' }, (l, n) => naltImbotte(l, n, { spalla: true }), { serve: { parete: 'paramento' }, fonte: [['neufert', 99], ['allen', 250], ['allen', 340]], nota: NALT_PIANTA, parole: 'pianta finestra mazzetta imbotte battuta cassavuota' }),
  naltNodo('NODO-CASSONETTO', 'Cassonetto della tapparella con cappotto', [0.61, 1.01], { parete: 'M-CAPPOTTO-LATERIZIO' }, naltCassonetto, { serve: { parete: 'cappotto muratura grosso' }, fonte: [['neufert', 500]], nota: NALT_INDICATIVE, parole: 'avvolgibile rullo oscuramento finestra' }),
  naltNodo('NODO-PERSIANA', 'Persiana sulla spalla della finestra', [0.98, 0.61], { parete: 'M-CAPPOTTO-LATERIZIO' }, naltPersiana, { serve: { parete: 'cappotto' }, fonte: [['neufert', 500]], nota: NALT_PIANTA, parole: 'scuro oscuramento cardine pianta' }),
  naltNodo('NODO-PENSILINA', 'Pensilina sopra un\'apertura', [1.36, 0.79], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => naltSporgente(l, n, 'vetro'), { serve: { parete: 'cappotto muratura' }, fonte: [['neufert', 500], ['allen', 18]], nota: NALT_INDICATIVE, parole: 'sporto schermo sole pioggia vetro acciaio' }),
  naltNodo('NODO-LAMELLE', 'Lamelle fisse sopra la finestra', [1.13, 0.79], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => naltSporgente(l, n, 'lamelle'), { serve: { parete: 'cappotto muratura' }, fonte: [['neufert', 500]], nota: NALT_INDICATIVE, parole: 'frangisole schermo sole brise soleil' }),
  naltNodo('NODO-SOGLIA-PORTAFINESTRA', 'Soglia della portafinestra in terrazza', [1.12, 1.09], { terrazza: 'C-TERRAZZA', solaio: 'S-SOLETTA-GALLEGGIANTE' }, naltPortafinestra, { serve: { terrazza: 'piano caldo sopra', solaio: 'soletta finito alto' }, fonte: [['neufert', 92], ['allen', '34-35']], nota: NALT_INDICATIVE, stato: 'verificare', parole: 'canaletta griglia guaina risvolto accessibilita' }),
  naltNodo('NODO-SOGLIA-INGRESSO', 'Soglia della porta di ingresso', [1.2, 1.27], { percorso: 'F-LASTRE-SU-SABBIA', pavimento: 'F-VESPAIO-AERATO' }, naltIngresso, { serve: { percorso: 'esterno', pavimento: 'soletta isolante finito' }, fonte: [['allen', '16-18'], ['allen', 130]], nota: NALT_INDICATIVE, stato: 'verificare', parole: 'portoncino gradino vespaio accessibilita' }),
  naltNodo('NODO-PORTA-INTERNA-FORATI', 'Telaio di porta interna in muratura', [0.79, 0.3], { tramezzo: 'T-FORATI-8' }, naltPortaInterna, { serve: { tramezzo: 'muro' }, fonte: [['neufert', 114], ['allen', 98]], nota: NALT_PIANTA, parole: 'pianta falso telaio mostrina coprifilo' }),
  naltNodo('NODO-PORTA-INTERNA-LASTRE', 'Telaio di porta interna in parete leggera', [0.79, 0.3], { tramezzo: 'T-LASTRE-LANA' }, naltPortaInterna, { serve: { tramezzo: 'telaio' }, fonte: [['neufert', 114], ['allen', 98]], nota: NALT_PIANTA, parole: 'pianta cartongesso mostrina coprifilo montante' }),
  naltNodo('NODO-PARAPETTO-CAPPOTTO', 'Parapetto in muratura con cappotto', [1.09, 1.17], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-PIANO-PIGNATTE' }, naltParapetto, { serve: { parete: 'cappotto muratura', tetto: 'piano' }, fonte: [['neufert', 92], ['allen', 8], ['allen', 149]], nota: NALT_INDICATIVE, parole: 'tetto piano copertina scossalina risvolto attico' }),
  naltNodo('NODO-PARAPETTO-DOPPIO-STRATO', 'Parapetto con muro a doppio strato', [1.2, 1.19], { parete: 'M-DOPPIO-ARIA', tetto: 'C-PIANO-CALDO' }, naltParapetto, { serve: { parete: 'paramento', tetto: 'piano' }, fonte: [['neufert', 92], ['allen', 8], ['allen', 341]], nota: NALT_INDICATIVE, parole: 'tetto piano copertina pietra risvolto attico cassavuota' }),
  naltNodo('NODO-PARAPETTO-ROVESCIO', 'Parapetto in calcestruzzo, tetto rovescio', [0.96, 1.13], { parete: 'M-CLS-CAPPOTTO', tetto: 'C-PIANO-ROVESCIO' }, naltParapetto, { serve: { parete: 'cappotto muratura', tetto: 'piano rovescio' }, fonte: [['allen', 306], ['neufert', 92], ['allen', '16-18']], nota: NALT_INDICATIVE, parole: 'tetto piano copertina scossalina risvolto attico' }),
  naltNodo('NODO-TETTO-PARETE', 'Tetto piano contro una parete', [1.3, 1.21], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-PIANO-CALDO', solaio: 'S-SOLETTA-GALLEGGIANTE' }, naltTettoParete, { serve: { parete: 'cappotto muratura', tetto: 'piano', solaio: 'soletta finito alto' }, fonte: [['neufert', 92]], nota: NALT_INDICATIVE, parole: 'risvolto zoccolo scossalina guaina' }),
  naltNodo('NODO-SCARICO-TETTO', 'Scarico del tetto piano', [1.15, 0.79], { tetto: 'C-PIANO-CALDO' }, naltScarico, { serve: { tetto: 'piano' }, fonte: [['neufert', 92]], nota: NALT_INDICATIVE, parole: 'pluviale bocchettone messicano paraghiaia pozzetto' }),
  naltNodo('NODO-GRONDA-TRAVETTI', 'Gronda con travetti, tetto caldo', [1.45, 1.24], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-INCLINATO-TRAVETTI' }, naltGronda, { serve: { parete: 'muratura fuori', tetto: 'telaio tegole' }, fonte: [['neufert', 90], ['allen', 281]], nota: NALT_INDICATIVE, parole: 'sporto canale falda dormiente legno' }),
  naltNodo('NODO-GRONDA-PIGNATTE', 'Gronda con solaio inclinato a pignatte', [1.23, 1.4], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-PIGNATTE-INCLINATO' }, naltGrondaPesante, { serve: { parete: 'muratura fuori', tetto: 'muro fuori tegole' }, fonte: [['neufert', 90]], nota: NALT_INDICATIVE, parole: 'tetto caldo canale falda cordolo laterocemento' }),
  naltNodo('NODO-GRONDA-VENTILATA', 'Gronda con travetti, tetto ventilato', [1.44, 1.31], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-INCLINATO-VENTILATO' }, naltGronda, { serve: { parete: 'muratura fuori', tetto: 'telaio tegole aria' }, fonte: [['neufert', 90], ['allen', '22-23'], ['allen', 281]], nota: NALT_INDICATIVE, parole: 'sporto canale falda dormiente legno tetto freddo' }),
  naltNodo('NODO-COLMO', 'Colmo ventilato con trave in vista', [1.48, 0.82], { tetto: 'C-TRAVI-A-VISTA' }, naltColmo, { serve: { tetto: 'isolante travi tegole aria' }, fonte: [['neufert', 90], ['allen', 282]], nota: NALT_INDICATIVE, parole: 'falda tetto inclinato tegole legno' }),
  naltNodo('NODO-BORDO-LATERALE', 'Bordo laterale del tetto', [1.27, 0.95], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-INCLINATO-VENTILATO' }, naltBordo, { serve: { parete: 'muratura fuori', tetto: 'telaio tegole' }, fonte: [['allen', 283]], nota: NALT_INDICATIVE, parole: 'timpano sporto scossalina falda' }),
  naltNodo('NODO-CANNA-SOLAIO', 'Canna fumaria che attraversa il solaio', [1.47, 1.03], { solaio: 'S-LEGNO-TRAVETTI' }, naltCannaSolaio, { serve: { solaio: 'telaio isolante' }, fonte: [['neufert', 537]], nota: 'Distacco di 5,00 cm dalla fonte; il resto misure indicative', stato: 'verificare', parole: 'camino distacco fuoco' }),
  naltNodo('NODO-CANNA-TETTO', 'Canna fumaria che attraversa il tetto', [1.51, 1.23], { tetto: 'C-INCLINATO-VENTILATO' }, naltCannaTetto, { serve: { tetto: 'telaio tegole' }, fonte: [['neufert', 537]], nota: 'Distacco di 5,00 cm dalla fonte; il resto misure indicative', stato: 'verificare', parole: 'camino comignolo distacco fuoco scossalina' }),
  naltNodo('NODO-GIUNTO-TETTO', 'Giunto fra due edifici, sul tetto', [1.27, 0.82], { tetto: 'C-PIANO-CALDO' }, naltGiuntoTetto, { serve: { tetto: 'piano' }, fonte: [['allen', 111]], nota: NALT_INDICATIVE, stato: 'verificare', parole: 'giunto sismico dilatazione copertura corpi di fabbrica' }),
  naltNodo('NODO-GIUNTO-MURO', 'Giunto fra due edifici, nel muro', [0.91, 0.72], { parete: 'M-DOPPIO-ARIA' }, naltGiuntoMuro, { serve: { parete: 'muro fuori' }, fonte: [['allen', 112]], nota: NALT_PIANTA, stato: 'verificare', parole: 'pianta giunto sismico dilatazione facciata corpi di fabbrica' }),
  naltNodo('NODO-GIUNTO-PAVIMENTO', 'Giunto fra due edifici, nel pavimento', [1.15, 0.56], { solaio: 'S-SOLETTA-GALLEGGIANTE' }, naltGiuntoPavimento, { serve: { solaio: 'soletta alto posto' }, fonte: [['allen', 112]], nota: NALT_INDICATIVE, stato: 'verificare', parole: 'giunto sismico dilatazione coprigiunto solaio corpi di fabbrica' }),
  naltNodo('NODO-GRADINO', 'Gradini di una rampa, in sezione', [1.09, 1.03], {}, naltGradino, { fonte: [['neufert', 122], ['allen', 140]], nota: NALT_INDICATIVE, stato: 'verificare', parole: 'scala pedata alzata antiscivolo pietra' }),
  naltNodo('NODO-CORRIMANO', 'Corrimano su una parete', [0.35, 0.49], { parete: 'T-FORATI-12' }, naltCorrimano, { serve: { parete: '' }, fonte: [['neufert', 122]], nota: 'Distacco di 5,00 cm e diametro di 4,00 cm dalla fonte; il resto misure indicative', stato: 'verificare', parole: 'scala staffa mancorrente' })
];
