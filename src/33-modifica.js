// MODIFICA: la geometria dei comandi che cambiano gli oggetti. Motore, senza pagina: si prova con node (prove/disegno.test.mjs).
// Ogni funzione riceve oggetti del documento e restituisce oggetti nuovi, fatti di soli dati: chi scrive nel disegno è il comando (63-modifica.js).
// Ciò che non si può fare è un erroreUtente con la frase da mostrare.
//   modOffset     la copia parallela di linea, polilinea, cerchio, arco
//   modTaglia     ciò che resta di un oggetto tolto il tratto indicato, fra i limiti che lo incrociano
//   modEstendi    l'oggetto allungato fino al primo limite
//   modRaccorda   due linee portate a incontrarsi, con un arco di raccordo o a spigolo (raggio zero)
//   modEsplodi    i pezzi semplici di un oggetto composto

const MOD_FINE = 1e-7;   // sotto questa misura due posizioni lungo un oggetto sono la stessa
const modTitolo = o => (TIPI[o.tipo] ? TIPI[o.tipo].titolo : o.tipo).toLowerCase();
// modStile(oggetto) -> lucido e stile proprio, da passare ai pezzi che nascono da lui
const modStile = o => Object.fromEntries(['lucido', 'colore', 'tipoLinea', 'penna'].filter(k => o[k] !== undefined && o[k] !== null).map(k => [k, o[k]]));
// modCampi(oggetto) -> solo i campi dichiarati dal suo tipo: ciò che si passa a t.cambia dopo una trasformazione
const modCampi = o => Object.fromEntries(Object.keys(TIPI[o.tipo].campi).filter(k => o[k] !== undefined).map(k => [k, o[k]]));
// modEredita(oggetto) -> tutto ciò che un pezzo nuovo prende dall'oggetto da cui nasce: lucido, stile e anche i campi che questa versione non
// conosce. Restano fuori l'id, il tipo e i campi propri del tipo.
const modEredita = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== undefined && v !== null && k !== 'id' && k !== 'tipo' && !(TIPI[o.tipo] && k in TIPI[o.tipo].campi)));
// modDiversi(prima, dopo) -> i campi che una trasformazione ha cambiato, anche quelli fuori dai campi dichiarati (lo specchio di un blocco)
const modDiversi = (prima, dopo) => Object.fromEntries(Object.keys(dopo).filter(k => k !== 'id' && k !== 'tipo' && dopo[k] !== prima[k]).map(k => [k, dopo[k]]));
// modSenzaDoppi(punti) -> la stessa spezzata senza punti ripetuti di seguito
const modSenzaDoppi = punti => punti.filter((p, i) => i === 0 || !pUguali(p, punti[i - 1], MOD_FINE));

// ---------- offset ----------
// modOffsetPunti(punti, chiusa, distanza, lato) -> i punti della spezzata parallela, dalla parte del punto "lato".
// Ogni lato si sposta della distanza e i lati vicini si incontrano a spigolo. Non toglie gli incroci che nascono quando la distanza è
// più grande delle rientranze della figura.
function modOffsetPunti(punti, chiusa, distanza, lato) {
  const p = modSenzaDoppi(punti);
  if (chiusa && p.length > 1 && pUguali(p[0], p[p.length - 1], MOD_FINE)) p.pop();
  if (p.length < 2) throw erroreUtente('Offset: la polilinea ha meno di due punti diversi');
  const quanti = chiusa ? p.length : p.length - 1, lati = [];
  const verso = modParte(disGiro(p, null, chiusa), chiusa, lato);
  for (let i = 0; i < quanti; i++) {
    const a = p[i], b = p[(i + 1) % p.length], u = disVersore(a, b), sposta = pPer([-u[1], u[0]], distanza * verso);
    lati.push([pSomma(a, sposta), pSomma(b, sposta)]);
  }
  const spigolo = (prima, dopo) => segIncrocio(prima[0], prima[1], dopo[0], dopo[1], true) || dopo[0];
  const nuovi = [];
  for (let i = 0; i < quanti; i++) nuovi.push(i === 0 && !chiusa ? lati[0][0] : spigolo(lati[(i - 1 + quanti) % quanti], lati[i]));
  if (!chiusa) nuovi.push(lati[quanti - 1][1]);
  return nuovi;
}
// modOffset(oggetto, 0.1, [2, 3]) -> l'oggetto parallelo, a quella distanza, dalla parte del punto. Senza id: è un oggetto da aggiungere.
function modOffset(o, distanza, lato) {
  const base = { ...modEredita(o), tipo: o.tipo };
  if (o.tipo === 'linea') { const [da, a] = modOffsetPunti([o.da, o.a], false, distanza, lato); return { ...base, da, a }; }
  if (o.tipo === 'polilinea' && disArchi(o.punti, o.archi)) return { ...base, ...modCampiGiro(modOffsetGiro(modGiro(null, o), o.chiusa, distanza, lato), o.chiusa) };
  if (o.tipo === 'polilinea') return { ...base, punti: modOffsetPunti(o.punti, o.chiusa, distanza, lato), chiusa: o.chiusa };
  if (o.tipo === 'cerchio' || o.tipo === 'arco') {
    const raggio = o.raggio + (pDist(lato, o.centro) < o.raggio ? -distanza : distanza);
    if (!(raggio > MOD_FINE)) throw erroreUtente('Offset: verso il centro la distanza è più grande del raggio');
    return o.tipo === 'cerchio' ? { ...base, centro: o.centro, raggio } : { ...base, centro: o.centro, raggio, da: o.da, a: o.a };
  }
  throw erroreUtente('Offset vale per linee, polilinee, cerchi e archi: ' + modTitolo(o) + ' non si può copiare in parallelo');
}

// ---------- limiti di taglio e di estensione ----------
const MOD_NON_LIMITI = ['testo', 'paragrafo', 'quota', 'quota-angolare', 'quota-raggiale', 'tratteggio', 'legenda'];   // ciò che spiega il disegno non lo taglia
// modBordi(doc, oggetto, limiti) -> le primitive degli oggetti che fanno da limite. Senza limiti valgono tutti gli oggetti dei lucidi visibili.
// L'oggetto stesso non fa da limite; testi, quote e tratteggi nemmeno.
function modBordi(doc, o, limiti) {
  const scelti = limiti && limiti.length ? limiti.map(id => docOggetto(doc, id)).filter(Boolean) : doc.oggetti.filter(x => lucidoUsabile(doc, x, true));
  return scelti.filter(x => x.id !== o.id && !MOD_NON_LIMITI.includes(x.tipo)).flatMap(x => oggettoPrimitive(doc, x)).filter(x => x.p !== 'testo');
}
// modOrdinati(numeri) -> in ordine e senza doppi
const modOrdinati = numeri => [...numeri].sort((a, b) => a - b).filter((n, i, tutti) => i === 0 || n - tutti[i - 1] > MOD_FINE);

// ---------- taglia ----------
// modTaglia(doc, oggetto, punto, limiti) -> i pezzi che restano dopo aver tolto il tratto su cui sta il punto, fra un limite e l'altro.
// Linea e polilinea aperta: uno o due pezzi. Arco: uno o due archi. Cerchio e polilinea chiusa: un pezzo solo, e servono due incroci.
function modTaglia(doc, o, punto, limiti) {
  const bordi = modBordi(doc, o, limiti), niente = () => erroreUtente('Taglia: ' + modTitolo(o) + ' non incontra nessun limite in quel tratto');
  const base = { ...modEredita(o), tipo: o.tipo };
  if (o.tipo === 'linea' || o.tipo === 'polilinea') {
    const giro = disGiroPulito(modGiro(doc, o)), lati = giro.archi.length, chiusa = o.tipo === 'polilinea' && o.chiusa && (lati > 2 || giro.archi.some(b => b)), tagli = [];
    if (!lati) throw niente();
    const { s } = disPosto(giro, punto);
    for (let i = 0; i < lati; i++) for (const b of bordi) for (const x of primIncroci(disLato(giro, i), b)) tagli.push(i + disFrazione(giro, i, x));
    const ordinati = modOrdinati(tagli), prima = ordinati.findLast(n => n < s - MOD_FINE), dopo = ordinati.find(n => n > s + MOD_FINE), pezzo = tratto => modDaGiro(o, tratto);
    if (chiusa) {
      const giri = ordinati.filter(n => n < lati - MOD_FINE || !ordinati.some(k => k < MOD_FINE));   // inizio e fine del giro sono lo stesso punto
      if (giri.length < 2) throw erroreUtente('Taglia: per aprire una figura chiusa servono due incroci con i limiti');
      const p = giri.findLast(n => n < s - MOD_FINE), d = giri.find(n => n > s + MOD_FINE);
      const da = d === undefined ? giri[0] : d, a = p === undefined ? giri[giri.length - 1] : p;
      return [pezzo(da < a ? disTratto(giro, da, a) : a < MOD_FINE ? disTratto(giro, da, lati) : disCuci(disTratto(giro, da, lati), disTratto(giro, 0, a)))];
    }
    if (prima === undefined && dopo === undefined) throw niente();
    const pezzi = [];
    if (prima !== undefined && prima > MOD_FINE) pezzi.push(pezzo(disTratto(giro, 0, prima)));
    if (dopo !== undefined && dopo < lati - MOD_FINE) pezzi.push(pezzo(disTratto(giro, dopo, lati)));
    if (!pezzi.length) throw niente();   // l'unico limite sta su un estremo: non c'è un tratto da togliere
    return pezzi;
  }
  if (o.tipo === 'cerchio' || o.tipo === 'arco') {
    const prim = o.tipo === 'cerchio' ? { p: 'cerchio', c: o.centro, r: o.raggio } : { p: 'arco', c: o.centro, r: o.raggio, da: o.da, a: o.a };
    const angoli = bordi.flatMap(b => primIncroci(prim, b)).map(x => pAngolo(o.centro, x)), verso = pAngolo(o.centro, punto);
    if (o.tipo === 'cerchio') {
      const giri = modOrdinati(angoli).filter((n, i, tutti) => !(i === tutti.length - 1 && tutti.length > 1 && n - tutti[0] > 360 - MOD_FINE));
      if (giri.length < 2) throw erroreUtente('Taglia: per aprire un cerchio servono due incroci con i limiti');
      const p = giri.findLast(n => n < verso - MOD_FINE), d = giri.find(n => n > verso + MOD_FINE);
      return [{ ...base, tipo: 'arco', centro: o.centro, raggio: o.raggio, da: d === undefined ? giri[0] : d, a: p === undefined ? giri[giri.length - 1] : p }];
    }
    const ampiezza = arcoAmpiezza(o.da, o.a);
    // la posizione lungo l'arco, in gradi dall'inizio; un angolo fuori dall'arco vale per l'estremo più vicino
    const lungo = angolo => { const dentro = aNorma(angolo - o.da); return dentro <= ampiezza ? dentro : (dentro - ampiezza < 360 - dentro ? ampiezza : 0); };
    const s = lungo(verso), ordinati = modOrdinati(angoli.map(lungo)), prima = ordinati.findLast(n => n < s - MOD_FINE), dopo = ordinati.find(n => n > s + MOD_FINE);
    if (prima === undefined && dopo === undefined) throw niente();
    const pezzi = [];
    if (prima !== undefined && prima > MOD_FINE) pezzi.push({ ...base, centro: o.centro, raggio: o.raggio, da: o.da, a: aNorma(o.da + prima) });
    if (dopo !== undefined && dopo < ampiezza - MOD_FINE) pezzi.push({ ...base, centro: o.centro, raggio: o.raggio, da: aNorma(o.da + dopo), a: o.a });
    if (!pezzi.length) throw niente();
    return pezzi;
  }
  throw erroreUtente('Taglia vale per linee, polilinee, cerchi e archi: ' + modTitolo(o) + ' non si taglia');
}

// ---------- estendi ----------
// modEstendi(doc, oggetto, punto, limiti) -> i campi nuovi dell'oggetto, allungato dalla parte più vicina al punto fino al primo limite che incontra.
function modEstendi(doc, o, punto, limiti) {
  const bordi = modBordi(doc, o, limiti), niente = () => erroreUtente('Estendi: da quella parte ' + modTitolo(o) + ' non incontra nessun limite');
  if (o.tipo === 'linea' || (o.tipo === 'polilinea' && !o.chiusa)) {
    const giro = disGiroPulito(modGiro(doc, o)), punti = giro.punti;
    if (punti.length < 2 || pUguali(punti[0], punti[punti.length - 1], MOD_FINE) && punti.length === 2) throw erroreUtente('Estendi: l\'oggetto non ha una direzione');
    const inFondo = pDist(punto, punti[punti.length - 1]) <= pDist(punto, punti[0]), g = inFondo ? giro : disInverti(giro), ultimo = g.archi.length - 1;
    const dietro = g.punti[ultimo], capo = g.punti[ultimo + 1];
    let nuovo = null, minima = Infinity, piega = 0;
    if (disCurvo(g, ultimo)) {   // un lato curvo si allunga lungo il suo cerchio
      const t = disTondo(dietro, capo, g.archi[ultimo]), ampia = disAmpiezza(g.archi[ultimo]), qui = pAngolo(t.c, capo);
      for (const x of bordi.flatMap(b => primIncroci({ p: 'cerchio', c: t.c, r: t.r }, b))) {
        const ang = pAngolo(t.c, x), passo = t.orario ? aNorma(qui - ang) : aNorma(ang - qui);
        if (passo > 1e-6 && passo < 360 - ampia - 1e-6 && passo < minima) { minima = passo; nuovo = x; piega = disPiega(ampia + passo) * (t.orario ? -1 : 1); }
      }
    } else {
      const u = disVersore(dietro, capo), oltre = pSomma(capo, u), prova = x => { const d = disScalare(pMeno(x, capo), u); if (d > MOD_FINE && d < minima) { minima = d; nuovo = x; } };
      for (const b of bordi.flatMap(x => (primCurva(x) ? primLati(x) : [x]))) {
        if (b.p === 'linea') {
          const s = primSpezzata(b);
          for (let i = 0; i + 1 < s.length; i++) { const x = segIncrocio(capo, oltre, s[i], s[i + 1], true); if (x && segDistanza(x, s[i], s[i + 1]) < MOD_FINE) prova(x); }
        } else for (const x of cerchioSegmento(b.c, b.r, capo, oltre, true)) if (b.p === 'cerchio' || angoloNellArco(pAngolo(b.c, x), b.da, b.a)) prova(x);
      }
    }
    if (!nuovo) throw niente();
    if (o.tipo === 'linea') return inFondo ? { a: nuovo } : { da: nuovo };
    const lungo = { punti: [...g.punti.slice(0, -1), nuovo], archi: [...g.archi.slice(0, -1), piega] }, { punti: nuovi, archi } = disDaGiro(inFondo ? lungo : disInverti(lungo));
    return { punti: nuovi, ...(archi ? { archi } : {}) };
  }
  if (o.tipo === 'arco') {
    const giro = { p: 'cerchio', c: o.centro, r: o.raggio }, libero = 360 - arcoAmpiezza(o.da, o.a);
    const inFondo = pDist(punto, pPolare(o.centro, o.raggio, o.a)) <= pDist(punto, pPolare(o.centro, o.raggio, o.da));
    let nuovo = null, minima = Infinity;
    for (const x of bordi.flatMap(b => primIncroci(giro, b))) {
      const ang = pAngolo(o.centro, x), passo = inFondo ? aNorma(ang - o.a) : aNorma(o.da - ang);
      if (passo > 1e-6 && passo < libero - 1e-6 && passo < minima) { minima = passo; nuovo = ang; }
    }
    if (nuovo === null) throw niente();
    return inFondo ? { a: nuovo } : { da: nuovo };
  }
  throw erroreUtente('Estendi vale per linee, polilinee aperte e archi: ' + modTitolo(o) + (o.tipo === 'polilinea' ? ' chiusa' : '') + ' non si estende');
}

// ---------- raccorda ----------
// modRaccorda(linea1, linea2, raggio, clic1, clic2) -> { primo, secondo, arco }: i campi nuovi delle due linee e l'arco di raccordo (null con raggio zero).
// Le due linee vengono allungate o accorciate fino al punto di tangenza; con raggio zero fino al loro incrocio, a spigolo.
// Di ogni linea resta la parte dalla quale è stato fatto il clic; senza clic, quella più lunga.
function modRaccorda(o1, o2, raggio = 0, clic1 = null, clic2 = null) {
  for (const o of [o1, o2]) if (o.tipo !== 'linea') throw erroreUtente('Raccorda vale fra due linee: ' + modTitolo(o) + ' non si raccorda. In una polilinea si raccordano due suoi lati vicini');
  if (o1.id !== undefined && o1.id === o2.id) throw erroreUtente('Raccorda: servono due linee diverse');
  const x = segIncrocio(o1.da, o1.a, o2.da, o2.a, true);
  if (!x) throw erroreUtente('Raccorda: le due linee sono parallele');
  const tieni = (o, clic) => {
    const lontano = pDist(o.da, x) >= pDist(o.a, x) ? o.da : o.a;
    if (!clic) return lontano;
    const u = disVersore(o.da, o.a), parte = disScalare(pMeno(clic, x), u);
    if (Math.abs(parte) < MOD_FINE) return lontano;
    const stessa = [o.da, o.a].filter(p => disScalare(pMeno(p, x), u) * parte > MOD_FINE).sort((a, b) => pDist(b, x) - pDist(a, x));
    return stessa[0] || lontano;
  };
  const k1 = tieni(o1, clic1), k2 = tieni(o2, clic2);
  if (pUguali(k1, x, MOD_FINE) || pUguali(k2, x, MOD_FINE)) throw erroreUtente('Raccorda: una delle linee finisce già nell\'incrocio e non ha una parte da tenere');
  const nuova = (o, k, t) => (k === o.da ? { da: k, a: t } : { da: t, a: k });
  if (!(raggio > 0)) return { primo: nuova(o1, k1, x), secondo: nuova(o2, k2, x), arco: null };
  const d1 = disVersore(x, k1), d2 = disVersore(x, k2), meta = Math.acos(Math.max(-1, Math.min(1, disScalare(d1, d2)))) / 2;
  const tangente = raggio / Math.tan(meta);
  if (tangente > pDist(x, k1) + MOD_FINE || tangente > pDist(x, k2) + MOD_FINE) throw erroreUtente('Raccorda: il raggio di ' + misura(raggio) + ' m è troppo grande per queste linee');
  const t1 = pSomma(x, pPer(d1, tangente)), t2 = pSomma(x, pPer(d2, tangente)), centro = pSomma(x, pPer(disVersore([0, 0], pSomma(d1, d2)), raggio / Math.sin(meta)));
  const a1 = pAngolo(centro, t1), a2 = pAngolo(centro, t2), corto = aNorma(a2 - a1) < 180;
  return { primo: nuova(o1, k1, t1), secondo: nuova(o2, k2, t2), arco: { tipo: 'arco', centro, raggio, da: corto ? a1 : a2, a: corto ? a2 : a1 } };
}

// ---------- esplodi ----------
// modEsplodi(doc, oggetto) -> gli oggetti semplici che lo compongono, oppure null se è già semplice (linea, cerchio, arco, testo).
// Una polilinea dà le sue linee e i suoi archi; un blocco inserito dà i suoi oggetti, messi al loro posto; quote, tratteggi e gli altri tipi danno
// le linee, gli archi e i testi con cui si disegnano.
function modEsplodi(doc, o) {
  const stile = modStile(o);
  if (['linea', 'cerchio', 'arco', 'testo'].includes(o.tipo) || !TIPI[o.tipo]) return null;
  if (o.tipo === 'polilinea') {
    return disLati(disGiroPulito(modGiro(doc, o))).map(x => (x.p === 'arco' ? { tipo: 'arco', ...stile, centro: x.c, raggio: x.r, da: x.da, a: x.a } : { tipo: 'linea', ...stile, da: x.punti[0], a: x.punti[1] }));
  }
  if (o.tipo === 'inserimento') {
    const blocco = doc.blocchi[o.blocco];
    if (!blocco) return null;
    const base = blocco.base || [0, 0], m = matComponi(matTrasla(-base[0], -base[1]), matScala(o.scala), o.specchio ? [-1, 0, 0, 1, 0, 0] : matIdentita(), matRuota(o.angolo), matTrasla(o.pos[0], o.pos[1]));   // la stessa matrice con cui si disegna
    const visti = libOggettiPerScala(blocco, doc.scala);   // il disegno che si vede a questa scala, non sempre quello a 1:100
    return !visti.length ? null : visti.map(dentro => {
      const { id, ...messo } = oggettoTrasformato(doc, dentro, m), suo = dentro.lucido !== undefined && docLucido(doc, dentro.lucido);
      return { ...stile, ...senzaLegami(messo), lucido: suo ? suo.id : o.lucido };
    });
  }
  // colore, penna e tipo di linea che una primitiva porta con sé restano al pezzo (contratti, C4)
  const suo = x => modStile({ ...stile, ...primStile(x, stile), tipoLinea: TIPI_LINEA.includes(x.tipoLinea) ? x.tipoLinea : stile.tipoLinea });
  return oggettoPrimitive(doc, o).map(x => [x, x.colore || x.penna ? suo(x) : stile]).map(([x, stile]) => {
    if (x.riempi === 'pieno' && x.p === 'linea') return { tipo: 'tratteggio', ...stile, contorno: x.punti, ...(x.archi ? { archi: x.archi } : {}), ...(x.isole ? { isole: x.isole } : {}), motivo: 'pieno' };
    if (x.p === 'cerchio') return { tipo: 'cerchio', ...stile, centro: x.c, raggio: x.r };
    if (x.p === 'arco') return { tipo: 'arco', ...stile, centro: x.c, raggio: x.r, da: x.da, a: x.a };
    if (x.p === 'testo') return { tipo: 'testo', ...stile, pos: x.pos, testo: String(x.testo), altezza: x.h, angolo: x.angolo || 0, all: x.all || 'sx' };
    if (x.punti.length === 2 && !x.chiusa) return { tipo: 'linea', ...stile, da: x.punti[0], a: x.punti[1] };
    return { tipo: 'polilinea', ...stile, punti: x.punti, ...(x.archi ? { archi: x.archi } : {}), chiusa: !!x.chiusa };
  }).filter(x => x.tipo !== 'polilinea' || x.punti.length > 1);
}
