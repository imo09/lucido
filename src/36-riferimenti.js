// RIFERIMENTI E SOTTOFONDI, il motore: conti e regole senza pagina. Un sottofondo (22-documento.js, contratti C5) è un disegno
// esterno collegato, un'immagine o una pagina di PDF messa sotto il modello per leggerla o ricalcarla.
// Qui stanno: i contenuti già letti (tenuti in memoria), la messa in scala e l'allineamento, il ritaglio, i disegni collegati
// (anche annidati, senza cicli), l'unione di un riferimento nel disegno, i tracciati di un PDF, il pacco con gli allegati.
// Leggere i file è compito della pagina (69-riferimenti-schermo.js): i comandi (69-riferimenti-comandi.js) lavorano su ciò che è già qui.

// ---------- contenuti letti ----------
// RIF_CONTENUTI: chiave (id dell'allegato, o id del disegno collegato) -> contenuto
//   { chiave, stato: 'pronto' | 'manca' | 'guasto', genere, nome, tipo, peso, revisione,
//     largoPx, altoPx                                     immagine
//     pagine, pagina: { 1: { largoPt, altoPt, scala, foglio, tracciati, testi } }      PDF: le misure sono in punti (1/72 di pollice)
//     doc, vivo, modificato }                             disegno: vivo = sta nell'archivio e si rilegge da solo
// RIF_GANCI: ciò che solo la pagina sa fare. prepara(chiave, pagina) legge un contenuto che manca; immagine(...) ritaglia una
// zona; disegni() elenca i disegni dell'archivio; ricarica(chiave) rilegge un disegno collegato. Senza pagina restano vuoti.
const RIF_CONTENUTI = new Map();
const RIF_GANCI = { prepara: null, immagine: null, disegni: null, ricarica: null, scegli: null, allegati: null };
const RIF_PUNTI_PER_POLLICE = 150;      // un'immagine senza scala si prende per una scansione a 150 punti per pollice
const RIF_LUCIDO = 'SOTTOFONDI';        // il lucido su cui nascono i sottofondi: nasconderlo li nasconde tutti
const RIF_TETTO_TRACCIATI = 150000;     // oltre, i tracciati di una pagina di PDF si fermano e lo si dice
let rifRevisione = 0;

// rifContenutoMetti('a1', { genere: 'immagine', largoPx: 2000, altoPx: 1500 }) -> il contenuto, pronto. Lo usano la pagina e le prove.
function rifContenutoMetti(chiave, dati) {
  const voce = { stato: 'pronto', nome: '', tipo: '', peso: 0, ...dati, chiave, revisione: ++rifRevisione };
  RIF_CONTENUTI.set(chiave, voce);
  return voce;
}
// rifContenutoToccato(c): il contenuto è cambiato (una pagina in più, i tracciati arrivati): i conti tenuti in memoria si rifanno
function rifContenutoToccato(c) { c.revisione = ++rifRevisione; return c; }
const rifChiave = s => s.disegno || s.allegato;
const rifContenuto = s => RIF_CONTENUTI.get(rifChiave(s)) || null;
// rifPronto(chiave, pagina) -> il contenuto, se è già stato letto; altrimenti chiede alla pagina di leggerlo e lancia un errore
// che dice di riprovare: un comando non aspetta mai.
function rifPronto(chiave, pagina) {
  const c = RIF_CONTENUTI.get(chiave);
  if (c && c.stato === 'pronto' && (c.genere !== 'pdf' || !pagina || c.pagina[pagina])) return c;
  if (c && c.stato === 'manca') throw erroreUtente('Il contenuto ' + (c.nome || chiave) + ' non si trova: va collegato di nuovo', 'manca');
  if (c && c.stato === 'guasto') throw erroreUtente('Il contenuto ' + (c.nome || chiave) + ' non si legge', 'illeggibile');
  if (c && c.genere === 'pdf' && pagina && (pagina < 1 || pagina > c.pagine)) throw erroreUtente('Il PDF ha ' + conta(c.pagine, 'pagina', 'pagine') + ': la pagina ' + pagina + ' non c\'è', 'argomento');
  if (!RIF_GANCI.prepara) throw erroreUtente('Il contenuto ' + chiave + ' non è fra quelli letti', 'non-pronto');
  RIF_GANCI.prepara(chiave, pagina);
  throw erroreUtente('Il contenuto ' + chiave + ' si sta ancora leggendo: riprova fra un momento', 'non-pronto');
}

// ---------- quale sottofondo ----------
// rifSottofondo(doc, 's12' | 'rilievo.jpg' | undefined) -> il sottofondo, per id o per nome; senza indicazione, l'unico che c'è
function rifSottofondo(doc, quale) {
  const tutti = doc.sottofondi;
  if (!tutti.length) throw erroreUtente('Nel disegno non ci sono sottofondi', 'vuoto');
  if (quale === undefined || quale === null || quale === '') {
    if (tutti.length === 1) return tutti[0];
    throw erroreUtente('Quale sottofondo? Ce ne sono ' + tutti.length + ': ' + tutti.map(s => s.id + ' ' + s.nome).join(', '), 'argomento');
  }
  const cercato = String(quale).trim().toLowerCase();
  const trovato = tutti.find(s => s.id === cercato) || tutti.find(s => s.nome.toLowerCase() === cercato) || tutti.find(s => rifSenzaEstensione(s.nome).toLowerCase() === cercato);
  if (!trovato) throw erroreUtente('Il sottofondo ' + quale + ' non esiste. Ci sono: ' + tutti.map(s => s.id + ' ' + s.nome).join(', '), 'argomento');
  return trovato;
}
const rifSenzaEstensione = nome => String(nome).replace(/\.[a-z0-9-]{1,12}$/i, '');
// rifLibero(s): un sottofondo bloccato non si sposta, non si scala e non si ritaglia
function rifLibero(s) { if (s.bloccato) throw erroreUtente('Il sottofondo ' + s.nome + ' è bloccato: sbloccalo dal pannello Sottofondi, oppure con SFI', 'bloccato'); return s; }

// ---------- misure e matrici ----------
// Misure di partenza, a scala 1: non essendoci una scala scritta, un'immagine vale come una scansione alla scala del disegno.
const rifMisureImmagine = (largoPx, altoPx, scalaDoc) => { const k = 0.0254 / RIF_PUNTI_PER_POLLICE * scalaDoc; return { larghezza: largoPx * k, altezza: altoPx * k }; };
const rifMisurePdf = (largoPt, altoPt, scala) => { const k = 0.0254 / 72 * scala; return { larghezza: largoPt * k, altezza: altoPt * k }; };
// rifFoglio(1190.55, 841.89) -> 'A3 orizzontale', o null se la pagina non ha le misure di un foglio unificato (tolleranza 2 mm)
function rifFoglio(largoPt, altoPt) {
  const mm = [largoPt, altoPt].map(v => v / 72 * 25.4), corto = Math.min(...mm), lungo = Math.max(...mm);
  const trovato = Object.entries(FOGLI).find(([, [c, l]]) => Math.abs(c - corto) <= 2 && Math.abs(l - lungo) <= 2);
  return trovato ? trovato[0] + (mm[0] > mm[1] ? ' orizzontale' : ' verticale') : null;
}
// rifScalaDaTesti(['PIANTA PIANO TERRA', 'scala 1:100']) -> { scala: 100, incerta: false }, o null. Vale di più la scritta
// accompagnata dalla parola "scala"; se le scale scritte sono più d'una si prende la più frequente e lo si dice.
function rifScalaDaTesti(testi) {
  const tutto = testi.join('\n'), conParola = [...tutto.matchAll(/\bsc(?:ala|\.)?\s*:?\s*1\s*[:/]\s*(\d{1,5})\b/gi)].map(m => Number(m[1]));
  const sole = [...tutto.matchAll(/(?<![\d.,:])1\s*:\s*(5000|2000|1000|500|250|200|100|50|25|20|10|5)(?![\d.,:])/g)].map(m => Number(m[1]));
  const trovate = (conParola.length ? conParola : sole).filter(n => n >= 1);
  if (!trovate.length) return null;
  const conti = new Map();
  for (const n of trovate) conti.set(n, (conti.get(n) || 0) + 1);
  const ordinate = [...conti.entries()].sort((a, b) => b[1] - a[1]);
  return { scala: ordinate[0][0], incerta: ordinate.length > 1 };
}

const rifInversa = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
// rifMatrice(s) -> dalle misure proprie del contenuto al disegno. Per un disegno collegato le misure proprie sono le sue coordinate:
// origine è il punto del disegno esterno che sta nell'angolo in basso a sinistra del suo ingombro, cioè quello che finisce su pos.
const rifMatrice = s => s.genere === 'disegno' && ePunto(s.origine) ? matComponi(matTrasla(-s.origine[0], -s.origine[1]), sottofondoMatrice(s)) : sottofondoMatrice(s);
// rifContorno(s) -> il contorno di ciò che si vede, nel disegno: il ritaglio se c'è, altrimenti i quattro angoli
const rifContorno = s => s.ritaglio ? s.ritaglio.map(p => matPunto(sottofondoMatrice(s), p)) : sottofondoAngoli(s);
const rifTocca = (s, p) => poligonoContiene(rifContorno(s), p);
const rifIngombro = s => rqDaPunti(rifContorno(s));

// Messa in scala: due punti indicati sul sottofondo e la distanza vera fra loro. Il primo punto resta fermo.
function rifScalato(s, da, a, misuraVera) {
  const letta = pDist(da, a);
  if (!(letta > 1e-9)) throw erroreUtente('I due punti coincidono: servono due punti diversi sul sottofondo', 'argomento');
  const k = misuraVera / letta;
  return { pos: pSomma(da, pPer(pMeno(s.pos, da), k)), scala: s.scala * k, fattore: k };
}
// Allineamento con due coppie di punti: da1 va su a1, la direzione da1-da2 va su quella a1-a2; con scala anche da2 va su a2.
function rifAllineato(s, da1, a1, da2, a2, conScala = true) {
  if (pUguali(da1, da2) || pUguali(a1, a2)) throw erroreUtente('Le due coppie di punti devono essere distinte', 'argomento');
  let giro = pAngolo(a1, a2) - pAngolo(da1, da2);
  if (giro > 180) giro -= 360; else if (giro <= -180) giro += 360;
  const k = conScala ? pDist(a1, a2) / pDist(da1, da2) : 1;
  const m = matComponi(matTrasla(-da1[0], -da1[1]), matScala(k), matRuota(giro), matTrasla(a1[0], a1[1]));
  return { pos: matPunto(m, s.pos), scala: s.scala * k, angolo: aNorma(s.angolo + giro), fattore: k, giro };
}
const rifSpostato = (s, da, a) => ({ pos: pSomma(s.pos, pMeno(a, da)) });
const rifRuotato = (s, centro, gradi) => ({ pos: matPunto(matRuota(gradi, centro), s.pos), angolo: aNorma(s.angolo + gradi) });
// rifRitaglio(s, da, a) -> il riquadro fra due angoli del disegno, nelle misure proprie del contenuto e dentro i suoi bordi
function rifRitaglio(s, da, a) {
  if (Math.abs(da[0] - a[0]) < 1e-9 || Math.abs(da[1] - a[1]) < 1e-9) throw erroreUtente('Il ritaglio ha bisogno di due angoli opposti', 'argomento');
  const inv = rifInversa(sottofondoMatrice(s)), dentro = ([x, y]) => [Math.max(0, Math.min(s.larghezza, x)), Math.max(0, Math.min(s.altezza, y))];
  const punti = rqAngoli(rqDaPunti([da, a])).map(p => matPunto(inv, p));
  // con il sottofondo dritto il ritaglio resta nei bordi; se è ruotato il riquadro resta quello indicato
  const pronto = Math.abs(aNorma(s.angolo) % 90) < 1e-9 ? punti.map(dentro) : punti;
  const rq = rqDaPunti(pronto);
  if (rq.x2 - rq.x1 < 1e-9 || rq.y2 - rq.y1 < 1e-9) throw erroreUtente('Il ritaglio è fuori dal sottofondo', 'argomento');
  return pronto;
}

// rifDescrivi(doc, s) -> un sottofondo come dati semplici, per l'elenco e per l'assistente
function rifDescrivi(doc, s) {
  const c = rifContenuto(s), l = docLucido(doc, s.lucido), rq = rifIngombro(s);
  return { id: s.id, nome: s.nome, genere: s.genere, lucido: l ? l.nome : s.lucido, visibile: s.visibile, bloccato: s.bloccato, opacita: Math.round(s.opacita * 100),
    pos: s.pos, scala: s.scala, angolo: s.angolo, larghezza: s.larghezza * s.scala, altezza: s.altezza * s.scala, ritagliato: !!s.ritaglio,
    riquadro: { da: [rq.x1, rq.y1], a: [rq.x2, rq.y2] }, allegato: s.allegato, disegno: s.disegno,
    ...(s.genere === 'pdf' ? { pagina: s.pagina, pagine: c ? c.pagine : null } : {}),
    ...(s.genere === 'disegno' ? { lucidi: c && c.doc ? c.doc.lucidi.map(v => ({ nome: v.nome, acceso: !(s.spenti || []).includes(v.nome) })) : [] } : {}),
    stato: c ? c.stato : 'da leggere' };
}

// ---------- disegni collegati (xref) ----------
// rifMisureDisegno(docEsterno) -> { origine, larghezza, altezza }: l'ingombro del disegno collegato. Un disegno vuoto vale un metro.
function rifMisureDisegno(docE) {
  const rq = docIngombro(docE);
  if (rqEVuoto(rq)) return { origine: [0, 0], larghezza: 1, altezza: 1 };
  return { origine: [rq.x1, rq.y1], larghezza: Math.max(rq.x2 - rq.x1, 1e-6), altezza: Math.max(rq.y2 - rq.y1, 1e-6) };
}
// rifCatena(chiave, cercato) -> true se il disegno collegato con questa chiave porta, anche attraverso altri, al disegno cercato
function rifCatena(chiave, cercato, visti = new Set()) {
  if (chiave === cercato) return true;
  if (visti.has(chiave)) return false;
  visti.add(chiave);
  const c = RIF_CONTENUTI.get(chiave);
  return !!(c && c.doc) && (c.doc.id === cercato || c.doc.sottofondi.some(n => n.genere === 'disegno' && rifCatena(rifChiave(n), cercato, visti)));
}
// rifAppiattito(doc, s) -> { voci, avvisi }: gli oggetti del disegno collegato e di quelli che a sua volta collega, già portati
// nelle coordinate di doc. voci = [{ o, doc (quello a cui l'oggetto appartiene), lucido (il suo, nel disegno esterno), via (nomi dei
// riferimenti attraversati) }]. Un riferimento che manca o che torna su se stesso non ferma gli altri: finisce negli avvisi.
// Il conto si rifà solo quando cambia il sottofondo o uno dei contenuti letti.
const RIF_APPIATTITI = new WeakMap();
function rifAppiattito(doc, s) {
  const fatto = RIF_APPIATTITI.get(s);
  if (fatto && fatto.rev === rifRevisione && fatto.doc === doc) return fatto.dati;
  const voci = [], avvisi = [];
  const scendi = (sotto, m, via, catena) => {
    const chiave = rifChiave(sotto), c = RIF_CONTENUTI.get(chiave), nome = sotto.nome || chiave;
    if (catena.has(chiave)) return void avvisi.push([...via, nome].join(' > ') + ': riferimento circolare, non si disegna');
    if (!c || c.stato !== 'pronto' || !c.doc) return void avvisi.push((via.length ? via.join(' > ') + ' > ' : '') + nome + ': ' + (c && c.stato === 'manca' ? 'riferimento non trovato' : c && c.stato === 'guasto' ? 'riferimento che non si legge' : 'non ancora letto'));
    if (catena.has(chiave) || catena.has(c.doc.id)) return void avvisi.push([...via, nome].join(' > ') + ': riferimento circolare, non si disegna');
    if (via.length >= 8) return void avvisi.push([...via, nome].join(' > ') + ': troppi riferimenti uno dentro l\'altro');
    const qui = [...via, nome], dentro = new Set([...catena, chiave, c.doc.id]), spenti = new Set(sotto.spenti || []);
    const lucidi = new Map(c.doc.lucidi.map(l => [l.id, l]));
    for (const o of c.doc.oggetti) {
      const l = lucidi.get(o.lucido);
      if (!l || !l.visibile || spenti.has(l.nome)) continue;
      voci.push({ o: oggettoTrasformato(c.doc, o, m), doc: c.doc, lucido: l, via: qui });
    }
    for (const n of c.doc.sottofondi) {
      const ln = lucidi.get(n.lucido);
      if (n.genere !== 'disegno' || !n.visibile || (ln && !ln.visibile)) continue;
      scendi(n, matComponi(rifMatrice(n), m), qui, dentro);
    }
  };
  scendi(s, rifMatrice(s), [], new Set([doc.id]));
  const dati = { voci, avvisi };
  RIF_APPIATTITI.set(s, { rev: rifRevisione, doc, dati });
  return dati;
}
// rifPrimitive(doc, s) -> [{ prim, rq, colore, tipoLinea, penna }]: ciò che si disegna di un disegno collegato
const RIF_PRIMITIVE = new WeakMap();
function rifPrimitive(doc, s) {
  const fatto = RIF_PRIMITIVE.get(s);
  if (fatto && fatto.rev === rifRevisione && fatto.doc === doc) return fatto.dati;
  const dati = [];
  for (const { o, doc: suo, lucido } of rifAppiattito(doc, s).voci) {
    const tipo = TIPI[o.tipo];
    if (!tipo) continue;
    for (const prim of tipo.primitive(o, suo)) dati.push({ prim, rq: primIngombro(prim), colore: prim.colore || o.colore || lucido.colore, tipoLinea: prim.tipoLinea || o.tipoLinea || lucido.tipoLinea, penna: prim.penna || o.penna || lucido.penna });
  }
  RIF_PRIMITIVE.set(s, { rev: rifRevisione, doc, dati });
  return dati;
}
// rifPuntiNotevoli(doc, s) -> i punti a cui ci si aggancia: estremi, medi e centri di un disegno collegato, vertici dei tracciati di un PDF
const RIF_NOTEVOLI = new WeakMap();
function rifPuntiNotevoli(doc, s) {
  const fatto = RIF_NOTEVOLI.get(s);
  if (fatto && fatto.rev === rifRevisione && fatto.doc === doc) return fatto.punti;
  let punti = [];
  if (s.genere === 'disegno') {
    for (const { o, doc: suo } of rifAppiattito(doc, s).voci) { const tipo = TIPI[o.tipo]; if (tipo && tipo.agganci) for (const a of tipo.agganci(o, suo)) punti.push(a.p); }
  } else if (s.genere === 'pdf') {
    const c = rifContenuto(s), pagina = c && c.stato === 'pronto' && c.pagina[s.pagina];
    if (pagina && pagina.tracciati) {
      const m = matComponi(matScala(s.larghezza / pagina.largoPt), sottofondoMatrice(s)), taglio = s.ritaglio && s.ritaglio.map(p => matPunto(sottofondoMatrice(s), p));
      for (const tr of pagina.tracciati) for (const p of tr.punti) { const q = matPunto(m, p); if (!taglio || poligonoContiene(taglio, q)) punti.push(q); }
    }
  }
  if (punti.length > 400000) punti = punti.slice(0, 400000);
  RIF_NOTEVOLI.set(s, { rev: rifRevisione, doc, punti });
  return punti;
}
// rifPuntoVicino(doc, p, raggio) -> il punto notevole di un sottofondo visibile più vicino a p entro il raggio, o null
function rifPuntoVicino(doc, p, raggio) {
  let scelto = null, vicino = raggio;
  for (const s of doc.sottofondi) {
    const l = docLucido(doc, s.lucido);
    if (!s.visibile || (l && !l.visibile) || s.genere === 'immagine') continue;
    if (!rqContienePunto(rqAllarga(rifIngombro(s), raggio), p)) continue;
    for (const q of rifPuntiNotevoli(doc, s)) { const dx = q[0] - p[0], dy = q[1] - p[1]; if (dx > vicino || dx < -vicino || dy > vicino || dy < -vicino) continue; const d = Math.hypot(dx, dy); if (d <= vicino) { vicino = d; scelto = q; } }
  }
  return scelto;
}

// I punti dei sottofondi sono una fonte degli agganci del disegno (33-agganci.js): stesso interruttore, stesso segno, tipo 'sottofondo'.
if (typeof aggFonte === 'function') aggFonte((doc, p, raggio) => { const q = doc.sottofondi && doc.sottofondi.length ? rifPuntoVicino(doc, p, raggio) : null; return q ? [{ tipo: 'sottofondo', p: q }] : []; });

// rifUnisci(t, doc, s, modo) -> { creati, lucidi, blocchi, saltati }: trasforma un disegno collegato in oggetti veri del disegno.
//   modo 'prefisso': i lucidi del riferimento diventano NOME-LUCIDO;  'uniti': finiscono sui lucidi con lo stesso nome, creati se mancano.
// I blocchi del riferimento entrano con il nome NOME$BLOCCO. Il sottofondo alla fine viene tolto: è tutto un passo solo.
function rifUnisci(t, doc, s, modo = 'prefisso') {
  const { voci, avvisi } = rifAppiattito(doc, s);
  if (!voci.length) throw erroreUtente(avvisi.length ? 'Non c\'è nulla da unire: ' + avvisi[0] : 'Il riferimento ' + s.nome + ' non ha oggetti visibili da unire', 'vuoto');
  const radice = rifSenzaEstensione(s.nome).trim().toUpperCase().replace(/\s+/g, '-') || s.id.toUpperCase();
  const lucidi = new Map(), blocchi = new Map(), creati = [];
  let saltati = 0;
  const quotati = new Map(), quotate = (suo, o) => { if (!disEQuota(o) || !o.stile) return o; if (!quotati.has(suo)) quotati.set(suo, disStiliAccogli({ doc, t }, disStiliScelti(suo, suo.oggetti, Object.values(suo.blocchi || {})).stiliQuota)); return quotati.get(suo)(o); };
  const tipi = new Map(), tipologie = (suo, o) => { if (!tipi.has(suo)) tipi.set(suo, tplAccogli({ doc, t }, suo.tipologie)); return tipi.get(suo)(o); };
  const vestiti = new Map(), vesti = (suo, o) => { if (o.tipologia) return tipologie(suo, o); if (o.tipo !== 'tratteggio' || !o.texture) return quotate(suo, o); if (!vestiti.has(suo)) vestiti.set(suo, texAccogli({ doc, t }, texScelte(suo.texture, texUsate(suo.oggetti, Object.values(suo.blocchi || {}))).texture)); return vestiti.get(suo)(o); };
  const lucidoPer = (l, via) => {
    const nome = modo === 'uniti' ? l.nome : [radice, ...via.slice(1).map(n => rifSenzaEstensione(n).toUpperCase().replace(/\s+/g, '-')), l.nome].join('-');
    if (!lucidi.has(nome)) { const presente = docLucido(doc, nome); lucidi.set(nome, presente ? presente.id : t.lucido.aggiungi({ nome, colore: l.colore, tipoLinea: l.tipoLinea, penna: l.penna })); }
    return lucidi.get(nome);
  };
  // un blocco del disegno esterno entra una volta sola, con i blocchi che contiene
  const bloccoPer = (suo, nome) => {
    const chiave = suo.id + '\n' + nome;
    if (blocchi.has(chiave)) return blocchi.get(chiave);
    const b = suo.blocchi[nome];
    if (!b) return null;
    let nuovo = radice + '$' + nome;
    for (let n = 2; doc.blocchi[nuovo]; n++) nuovo = radice + '$' + nome + '-' + n;
    blocchi.set(chiave, nuovo);
    const dentro = oggetti => oggetti.map(o => o.tipo === 'inserimento' ? { ...o, blocco: bloccoPer(suo, o.blocco) || o.blocco } : vesti(suo, o)).map(({ id, lucido, ...resto }) => resto);
    t.blocco.aggiungi({ ...b, nome: nuovo, titolo: b.titolo || nome, descrizione: b.descrizione || 'Blocco del riferimento ' + rifSenzaEstensione(s.nome), categoria: b.categoria || 'disegno', oggetti: dentro(b.oggetti),
      ...(b.dettagli ? { dettagli: Object.fromEntries(Object.entries(b.dettagli).map(([k, v]) => [k, dentro(v)])) } : {}) });
    return nuovo;
  };
  // un oggetto che ne indica un altro (la porta il suo muro) segue la traduzione degli id; se l'altro non è entrato resta senza
  const nuovi = new Map(), legati = [], chiave = (via, id) => via.join('\n') + '\n\n' + id;
  for (const { o, doc: suo, lucido, via } of voci) {
    const { id, ...dati } = vesti(suo, o), rif = Object.entries(TIPI[o.tipo] ? TIPI[o.tipo].campi : {}).filter(([k, c]) => c.tipo === 'rif' && o[k]).map(([k]) => k);
    for (const k of rif) dati[k] = null;
    if (!TIPI[o.tipo]) { saltati++; continue; }
    if (o.tipo === 'inserimento') { const nome = bloccoPer(suo, o.blocco); if (!nome) { saltati++; continue; } dati.blocco = nome; }
    const nuovo = t.aggiungi({ ...senzaLegami({ ...dati, tipo: o.tipo }), lucido: lucidoPer(lucido, via) });
    creati.push(nuovo); nuovi.set(chiave(via, id), nuovo);
    for (const k of rif) legati.push([nuovo, k, chiave(via, o[k])]);
  }
  for (const [id, campo, suo] of legati) if (nuovi.has(suo)) t.cambia(id, { [campo]: nuovi.get(suo) });
  t.sottofondo.togli(s.id);
  return { creati, lucidi: [...lucidi.keys()], blocchi: [...blocchi.values()], saltati, avvisi };
}

// ---------- tracciati di un PDF ----------
// rifPdfTracciati({ fnArray, argsArray }, OPS, { trasforma, alto }) -> { tracciati, troncato }
//   È la lista delle operazioni che il lettore di PDF dà per una pagina. Se ne leggono i tracciati (linee, rettangoli, curve) seguendo
//   le trasformazioni e le figure annidate. trasforma è la matrice della pagina a scala 1 (porta alle misure della pagina con Y in giù),
//   alto la sua altezza: i punti escono in punti tipografici, con l'origine in basso a sinistra della pagina come la si vede.
//   tracciato = { punti: [[x, y], ...], chiusa, tratto (ha un contorno), pieno (ha un riempimento) }
//   Le curve diventano spezzate. Non si leggono: testi, immagini, colori, spessori, tratteggi, ritagli.
function rifPdfTracciati(ops, OPS, { trasforma, alto }, tetto = RIF_TETTO_TRACCIATI) {
  const per = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];   // prima a, poi b
  const tracciati = [], pila = [];
  let m = [1, 0, 0, 1, 0, 0], troncato = false;
  const CON_TRATTO = new Set([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  const PIENI = new Set([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  const CHIUDE = new Set([OPS.closeStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  let t = trasforma;
  const punto = (x, y) => [t[0] * x + t[2] * y + t[4], alto - (t[1] * x + t[3] * y + t[5])];
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fa = ops.fnArray[i], arg = ops.argsArray[i];
    if (fa === OPS.save) pila.push(m);
    else if (fa === OPS.restore) m = pila.pop() || m;
    else if (fa === OPS.transform) m = per(arg, m);
    else if (fa === OPS.paintFormXObjectBegin) { pila.push(m); if (arg && arg[0]) m = per(arg[0], m); }
    else if (fa === OPS.paintFormXObjectEnd) m = pila.pop() || m;
    else if (fa === OPS.constructPath) {
      const colpo = arg[0], d = arg[1] && arg[1][0];
      if (!d || (!CON_TRATTO.has(colpo) && !PIENI.has(colpo))) continue;
      const tratto = CON_TRATTO.has(colpo), pieno = PIENI.has(colpo);
      t = per(m, trasforma);
      let punti = null, x0 = 0, y0 = 0, chiusa = false;
      const finisci = () => {
        if (punti && punti.length >= 2 && punti.some(p => Math.abs(p[0] - punti[0][0]) > 1e-4 || Math.abs(p[1] - punti[0][1]) > 1e-4)) {
          if (tracciati.length >= tetto) troncato = true;
          else {
            const chiude = chiusa || CHIUDE.has(colpo) || (pieno && !tratto), ultimo = punti[punti.length - 1];
            if (chiude && punti.length > 2 && Math.abs(ultimo[0] - punti[0][0]) < 1e-4 && Math.abs(ultimo[1] - punti[0][1]) < 1e-4) punti.pop();
            tracciati.push({ punti, chiusa: chiude && punti.length > 2, tratto, pieno });
          }
        }
        punti = null; chiusa = false;
      };
      const curva = (a, b, c, e) => { for (let k = 1; k <= 12; k++) { const u = k / 12, v = 1 - u; punti.push(punto(v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * e[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * e[1])); } };
      for (let j = 0; j < d.length;) {
        const tipo = d[j++];
        if (tipo === 0) { finisci(); x0 = d[j++]; y0 = d[j++]; punti = [punto(x0, y0)]; }
        else if (tipo === 1) { x0 = d[j++]; y0 = d[j++]; if (punti) punti.push(punto(x0, y0)); }
        else if (tipo === 2) { const b = [d[j++], d[j++]], c = [d[j++], d[j++]], e = [d[j++], d[j++]]; if (punti) curva([x0, y0], b, c, e); [x0, y0] = e; }
        else if (tipo === 3) { const q = [d[j++], d[j++]], e = [d[j++], d[j++]]; if (punti) curva([x0, y0], [x0 + 2 / 3 * (q[0] - x0), y0 + 2 / 3 * (q[1] - y0)], [e[0] + 2 / 3 * (q[0] - e[0]), e[1] + 2 / 3 * (q[1] - e[1])], e); [x0, y0] = e; }
        else if (tipo === 4) chiusa = true;
        else break;   // un codice che non si conosce: il resto del tracciato non si legge
      }
      finisci();
    }
  }
  return { tracciati, troncato };
}
// rifPdfTesti(items, { trasforma, alto }) -> [{ testo, pos, altezza, angolo }] in punti tipografici, dalle scritte che il lettore di PDF dà per una pagina
function rifPdfTesti(items, { trasforma, alto }) {
  const testi = [];
  for (const v of items) {
    if (!v || typeof v.str !== 'string' || !v.str.trim() || !Array.isArray(v.transform)) continue;
    const t = v.transform, x = trasforma[0] * t[4] + trasforma[2] * t[5] + trasforma[4], y = trasforma[1] * t[4] + trasforma[3] * t[5] + trasforma[5];
    const dx = trasforma[0] * t[0] + trasforma[2] * t[1], dy = trasforma[1] * t[0] + trasforma[3] * t[1];
    const altezza = Math.hypot(t[2], t[3]) || v.height || 0;
    if (altezza > 0) testi.push({ testo: v.str, pos: [x, alto - y], altezza, angolo: aNorma(Math.atan2(-dy, dx) * 180 / Math.PI) });
  }
  return testi;
}
// rifVettori(s, pagina, { zona, riempimenti, testi }) -> gli oggetti da creare: linee e polilinee nelle coordinate del disegno,
// come li vede chi guarda il sottofondo dov'è adesso. zona è un riquadro del disegno: restano i tracciati che vi stanno dentro per intero.
function rifVettori(s, pagina, { zona = null, riempimenti = false, testi = false } = {}) {
  const k = s.larghezza / pagina.largoPt, m = matComponi(matScala(k), sottofondoMatrice(s)), fattore = k * s.scala;
  const taglio = s.ritaglio && s.ritaglio.map(p => matPunto(sottofondoMatrice(s), p));
  const dentro = punti => (!zona || punti.every(p => rqContienePunto(zona, p))) && (!taglio || punti.every(p => poligonoContiene(taglio, p)));
  const oggetti = [];
  for (const tr of pagina.tracciati || []) {
    if (!tr.tratto && !riempimenti) continue;
    const punti = tr.punti.map(p => matPunto(m, p));
    if (!dentro(punti)) continue;
    if (punti.length === 2 && !tr.chiusa) { if (!pUguali(punti[0], punti[1], 1e-6)) oggetti.push({ tipo: 'linea', da: punti[0], a: punti[1] }); }
    else oggetti.push({ tipo: 'polilinea', punti, chiusa: tr.chiusa });
  }
  if (testi) for (const v of pagina.testi || []) {
    const pos = matPunto(m, v.pos);
    if (dentro([pos]) && v.altezza * fattore > 0) oggetti.push({ tipo: 'testo', pos, testo: v.testo, altezza: v.altezza * fattore * 0.72, angolo: aNorma(v.angolo + s.angolo) });
  }
  return oggetti;
}

// ---------- il pacco: un disegno e i suoi allegati in un file solo ----------
// Il file .lucidopacco comincia con la riga "LUCIDOPACCO 1 <lunghezza>", poi un testo JSON lungo quanto detto, poi i contenuti degli
// allegati uno dopo l'altro, così come sono. Il JSON dice dove comincia e quanto è lungo ognuno:
//   { formato: 'lucido-pacco', versione: 1, disegno: doc, allegati: [{ id, nome, tipo, da, lungo }], disegni: [doc, ...], mancanti: [...] }
// disegni sono i disegni dell'archivio collegati come riferimenti: viaggiano dentro il pacco, e aprendolo diventano allegati.
const RIF_PACCO = 'LUCIDOPACCO';
// i byte di un allegato, in qualsiasi forma sia stato messo in archivio (Blob, ArrayBuffer, vista su un ArrayBuffer, testo)
async function rifByte(dati) {
  if (dati === null || dati === undefined) return new Uint8Array(0);
  if (typeof dati === 'string') return new TextEncoder().encode(dati);
  if (typeof dati.arrayBuffer === 'function') return new Uint8Array(await dati.arrayBuffer());
  if (dati.buffer && dati.byteLength !== undefined) return new Uint8Array(dati.buffer, dati.byteOffset || 0, dati.byteLength);
  return new Uint8Array(dati);
}
// rifDisegnoDaAllegato(a) -> promessa del documento tenuto in copia in un allegato (un file .lucido, DXF o altro formato che l'app legge)
async function rifDisegnoDaAllegato(a) {
  const conv = convertitoreDi(a.nome || ''), byte = await rifByte(a.dati);
  const contenuto = conv && conv.binario ? byte.buffer.slice(byte.byteOffset, byte.byteOffset + byte.byteLength) : new TextDecoder().decode(byte);
  return (await formatoLeggi(conv ? a.nome : (a.nome || 'riferimento') + '.' + FORMATO_DOC, contenuto));
}
// rifPaccoScrivi(doc) -> promessa di un Uint8Array: il disegno, gli allegati dei suoi sottofondi e i disegni che collega
async function rifPaccoScrivi(doc) {
  const allegati = new Map(), disegni = new Map(), mancanti = [];
  const raccogli = async (d, livello) => {
    for (const s of d.sottofondi || []) {
      if (s.allegato && !allegati.has(s.allegato)) {
        const a = await allegatoLeggi(s.allegato);
        if (!a) { mancanti.push(s.nome || s.allegato); continue; }
        allegati.set(s.allegato, { id: a.id, nome: a.nome, tipo: a.tipo, byte: await rifByte(a.dati) });
        // un disegno tenuto in copia può a sua volta avere sottofondi: i loro contenuti viaggiano insieme
        if (s.genere === 'disegno' && livello < 8) { try { await raccogli((await rifDisegnoDaAllegato(a)).doc, livello + 1); } catch (e) { /* un allegato che non si legge viaggia com'è */ } }
      }
      if (s.disegno && !disegni.has(s.disegno) && s.disegno !== doc.id) {
        const letto = await magazzinoLeggi(s.disegno);
        if (letto.esito !== 'ok') { mancanti.push(s.nome || s.disegno); continue; }
        disegni.set(s.disegno, letto.doc);
        if (livello < 8) await raccogli(letto.doc, livello + 1);
      }
    }
  };
  await raccogli(doc, 0);
  let da = 0;
  const indice = [...allegati.values()].map(a => { const voce = { id: a.id, nome: a.nome, tipo: a.tipo, da, lungo: a.byte.length }; da += a.byte.length; return voce; });
  const testa = new TextEncoder().encode(JSON.stringify({ formato: 'lucido-pacco', versione: 1, disegno: doc, allegati: indice, disegni: [...disegni.values()], mancanti }));
  const prima = new TextEncoder().encode(RIF_PACCO + ' 1 ' + testa.length + '\n');
  const tutto = new Uint8Array(prima.length + testa.length + da);
  tutto.set(prima, 0); tutto.set(testa, prima.length);
  let posto = prima.length + testa.length;
  for (const a of allegati.values()) { tutto.set(a.byte, posto); posto += a.byte.length; }
  return tutto;
}
// rifPaccoApri(buffer) -> { disegno, allegati: [{ id, nome, tipo, byte }], disegni, mancanti }: il pacco aperto, senza toccare l'archivio
function rifPaccoApri(buffer) {
  const byte = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer), fine = byte.indexOf(10);
  const riga = fine > 0 && fine < 64 ? new TextDecoder().decode(byte.subarray(0, fine)) : '', m = /^LUCIDOPACCO (\d+) (\d+)$/.exec(riga);
  if (!m) throw erroreUtente('Questo file non è un disegno con allegati', 'illeggibile');
  if (Number(m[1]) > 1) throw Object.assign(erroreUtente('Disegno più nuovo: aggiorna l\'app', 'piu-nuovo'), { piuNuovo: true });
  const inizio = fine + 1 + Number(m[2]);
  let dati;
  try { dati = JSON.parse(new TextDecoder().decode(byte.subarray(fine + 1, inizio))); } catch (e) { throw erroreUtente('Questo file non si legge', 'illeggibile'); }
  if (!dati || dati.formato !== 'lucido-pacco' || !dati.disegno || !Array.isArray(dati.allegati)) throw erroreUtente('Questo file non si legge', 'illeggibile');
  const allegati = dati.allegati.map(a => {
    if (!(a.da >= 0) || !(a.lungo >= 0) || inizio + a.da + a.lungo > byte.length) throw erroreUtente('Il file è incompleto: manca una parte degli allegati', 'illeggibile');
    return { id: a.id, nome: a.nome, tipo: a.tipo, byte: byte.slice(inizio + a.da, inizio + a.da + a.lungo) };
  });
  return { disegno: dati.disegno, allegati, disegni: Array.isArray(dati.disegni) ? dati.disegni : [], mancanti: Array.isArray(dati.mancanti) ? dati.mancanti : [] };
}
// rifPaccoLeggi(buffer) -> promessa di { doc, avvisi }: rimette gli allegati in archivio con id nuovi e riscrive i sottofondi perché li
// indichino. I disegni collegati che viaggiavano nel pacco diventano allegati (copie): il legame con l'archivio di partenza non c'è più.
async function rifPaccoLeggi(buffer) {
  const pacco = rifPaccoApri(buffer), nuovi = new Map(), avvisi = [], perso = [];
  const tipoDati = (byte, tipo) => typeof Blob === 'function' ? new Blob([byte], { type: tipo || 'application/octet-stream' }) : byte.buffer;
  const disegni = new Map(pacco.disegni.map(d => [d.id, d])), copie = new Map();
  const riscrivi = async (d, livello) => {
    const sottofondi = [];
    for (const s of d.sottofondi || []) {
      if (s.allegato && nuovi.has(s.allegato)) sottofondi.push({ ...s, allegato: nuovi.get(s.allegato) });
      else if (s.disegno && disegni.has(s.disegno) && livello < 8) {
        if (!copie.has(s.disegno)) {
          copie.set(s.disegno, null);   // segnaposto: un disegno che torna su se stesso non si copia due volte
          const dentro = await riscrivi(disegni.get(s.disegno), livello + 1);
          copie.set(s.disegno, await allegatoMetti({ disegno: pacco.disegno.id, nome: dentro.nome + '.' + FORMATO_DOC, tipo: 'application/json', dati: tipoDati(new TextEncoder().encode(JSON.stringify(dentro)), 'application/json') }));
        }
        if (copie.get(s.disegno)) sottofondi.push({ ...s, disegno: null, allegato: copie.get(s.disegno) }); else { sottofondi.push(s); perso.push(s.nome || s.disegno); }
      } else { sottofondi.push(s); if (s.allegato || !disegni.has(s.disegno)) perso.push(s.nome || s.allegato || s.disegno); }
    }
    return { ...d, sottofondi };
  };
  // prima gli allegati semplici; quelli che sono disegni in copia si riscrivono dopo, perché possono indicarne altri
  const daRiscrivere = [];
  for (const a of pacco.allegati) {
    const conv = convertitoreDi(a.nome || '');
    if (conv && conv.nome === FORMATO_DOC) { daRiscrivere.push(a); continue; }
    const id = await allegatoMetti({ disegno: pacco.disegno.id, nome: a.nome, tipo: a.tipo, dati: tipoDati(a.byte, a.tipo) });
    if (!id) throw erroreUtente('L\'archivio non ha accettato gli allegati: il disegno non è stato aperto', 'archivio');
    nuovi.set(a.id, id);
  }
  for (let giro = 0; giro < 8 && daRiscrivere.length; giro++) for (const a of daRiscrivere.splice(0)) {
    let dentro = null;
    try { dentro = JSON.parse(new TextDecoder().decode(a.byte)); } catch (e) { /* non è un disegno: viaggia com'è */ }
    const aspetta = dentro && Array.isArray(dentro.sottofondi) && dentro.sottofondi.some(s => s.allegato && !nuovi.has(s.allegato) && pacco.allegati.some(x => x.id === s.allegato) && giro < 7);
    if (aspetta) { daRiscrivere.push(a); continue; }
    const byte = dentro && Array.isArray(dentro.sottofondi) ? new TextEncoder().encode(JSON.stringify(await riscrivi(dentro, 1))) : a.byte;
    const id = await allegatoMetti({ disegno: pacco.disegno.id, nome: a.nome, tipo: a.tipo, dati: tipoDati(byte, a.tipo) });
    if (!id) throw erroreUtente('L\'archivio non ha accettato gli allegati: il disegno non è stato aperto', 'archivio');
    nuovi.set(a.id, id);
  }
  const doc = await riscrivi(pacco.disegno, 0);
  if (pacco.allegati.length) avvisi.push(conta(pacco.allegati.length, 'allegato rimesso in archivio', 'allegati rimessi in archivio'));
  if (copie.size) avvisi.push(conta(copie.size, 'disegno collegato è ora una copia dentro questo disegno', 'disegni collegati sono ora copie dentro questo disegno'));
  for (const nome of new Set([...pacco.mancanti, ...perso])) avvisi.push('Manca il contenuto di ' + nome + ': va collegato di nuovo');
  return { doc, avvisi };
}
convertitore({
  nome: 'lucidopacco', titolo: 'Disegno {{NOME}} con allegati', estensioni: ['.lucidopacco'], mime: 'application/octet-stream', binario: true,
  leggi: buffer => rifPaccoLeggi(buffer),
  scrivi: doc => rifPaccoScrivi(doc)
});

// ---------- allegati che non servono più ----------
// rifAllegatiInutili(allegati, disegni, adesso) -> gli id degli allegati da togliere: quelli di un disegno che non c'è più, che nessun
// disegno dell'archivio usa, vecchi di almeno un giorno. allegati = [{ id, disegno, creato, usa: [id, ...] }]: usa sono gli allegati
// che un disegno tenuto in copia indica a sua volta. Gli allegati di un disegno che esiste ancora restano sempre: possono servire
// a un Annulla, o essere stati messi da un altro modulo.
function rifAllegatiInutili(allegati, disegni, adesso, soglia = 24 * 3600 * 1000) {
  const vivi = new Set(disegni.map(d => d.id)), usati = new Set(disegni.flatMap(d => (d.sottofondi || []).map(s => s.allegato).filter(Boolean)));
  for (let giro = 0, cresce = true; cresce && giro < 16; giro++) {
    cresce = false;
    for (const a of allegati) if (usati.has(a.id)) for (const id of a.usa || []) if (!usati.has(id)) { usati.add(id); cresce = true; }
  }
  return allegati.filter(a => !vivi.has(a.disegno) && !usati.has(a.id) && adesso - (a.creato || 0) > soglia).map(a => a.id);
}
