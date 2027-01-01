// MODIFICA, SECONDA PARTE: la geometria di serie, stira, unisci, spezza, dividi, cima, allinea e la forma degli appunti (copia e incolla fra
// disegni). Motore, senza pagina: si prova con node (prove/maniglie-comandi.test.mjs). Come in 33-modifica.js le funzioni ricevono oggetti
// del documento e restituiscono dati nuovi: chi scrive è il comando (63-modifica-oltre.js, 63-modifica-appunti.js).

const MOD_NON_CHIUSI = 1e-4;     // estremi più vicini di un decimo di millimetro si toccano
const MOD_MASSIMO = 5000;        // oltre questi oggetti una serie o una divisione è quasi sempre un errore di battitura

// ---------- serie ----------
// modSerieGriglia(righe, colonne, passoX, passoY) -> le matrici delle copie, senza l'originale. Le righe salgono lungo Y, le colonne vanno lungo X.
function modSerieGriglia(righe, colonne, passoX, passoY) {
  const matrici = [];
  for (let r = 0; r < righe; r++) for (let c = 0; c < colonne; c++) if (r || c) matrici.push(matTrasla(c * passoX, r * passoY));
  return matrici;
}
// modSeriePolare(centro, quanti, totale, ruota, perno) -> le matrici delle copie. quanti conta anche l'originale. Con 360 gradi le copie
// si dividono il giro; con un angolo minore la prima e l'ultima stanno ai suoi capi. Senza ruota gli oggetti restano dritti e gira il perno.
function modSeriePolare(centro, quanti, totale, ruota, perno) {
  const passo = Math.abs(Math.abs(totale) - 360) < 1e-9 ? totale / quanti : totale / (quanti - 1);
  return Array.from({ length: quanti - 1 }, (_, i) => {
    const giro = matRuota(passo * (i + 1), centro);
    if (ruota) return giro;
    const p = matPunto(giro, perno);
    return matTrasla(p[0] - perno[0], p[1] - perno[1]);
  });
}

// ---------- stira ----------
// modStira(oggetto, riquadro, spostamento) -> i campi che cambiano, o null. Si muovono i punti dentro il riquadro, gli altri restano.
// Cerchi, testi, blocchi e simili non si deformano: se il loro punto è dentro si spostano interi. Le aperture dei muri le tratta il comando.
function modStira(o, rq, d) {
  const dentro = p => rqContienePunto(rq, p), porta = p => (dentro(p) ? pSomma(p, d) : p);
  if (o.tipo === 'arco') {
    const da = pPolare(o.centro, o.raggio, o.da), a = pPolare(o.centro, o.raggio, o.a);
    if (dentro(da) && dentro(a)) return { centro: pSomma(o.centro, d) };
    if (!dentro(da) && !dentro(a)) return null;
    return disArcoTrePunti(porta(da), pSomma(pPolare(o.centro, o.raggio, o.da + arcoAmpiezza(o.da, o.a) / 2), pPer(d, 0.5)), porta(a));
  }
  const campi = {};
  for (const [k, campo] of Object.entries(TIPI[o.tipo] ? TIPI[o.tipo].campi : {})) {
    if (campo.tipo === 'punto' && ePunto(o[k]) && dentro(o[k])) campi[k] = pSomma(o[k], d);
    else if (campo.tipo === 'punti' && Array.isArray(o[k]) && o[k].some(dentro)) campi[k] = o[k].map(porta);   // i lati curvi tengono la loro ampiezza
    else if (campo.tipo === 'isole' && Array.isArray(o[k]) && o[k].some(x => x.punti.some(dentro))) campi[k] = o[k].map(x => ({ ...x, punti: x.punti.map(porta) }));
  }
  if (DIS_MISURATI[o.tipo] && DIS_MISURATI[o.tipo].every(k => campi[k])) campi.linea = pSomma(o.linea, d);   // una quota spostata tutta: anche la sua linea
  if (campi.testoIn && disEQuota(o)) delete campi.testoIn;   // il testo messo a mano va con la sua quota
  return Object.keys(campi).length ? (disEQuota(o) ? disConTesto(o, campi) : campi) : null;
}

// ---------- unisci ----------
// modUnisci(oggetti) -> { gruppi: [{ primo, altri, nuovo }], fuori }: per ogni gruppo di pezzi che si uniscono l'oggetto che ne nasce, senza id.
//   linee sulla stessa retta, anche staccate     una linea sola, da un capo all'altro
//   linee, archi e polilinee aperte in fila      una polilinea, con gli archi come lati curvi; se il giro si chiude è chiusa
//   archi dello stesso cerchio, anche staccati   un arco solo, in senso antiorario dal primo; se fanno il giro, un cerchio
// fuori: quanti oggetti non hanno trovato con chi unirsi.
function modUnisci(oggetti) {
  const linee = oggetti.filter(o => o.tipo === 'linea' && !pUguali(o.da, o.a)), gruppi = [], usati = new Set();
  const nasce = (primo, tipo, campi) => ({ ...modEredita(primo), tipo, ...campi }), tocca = (a, b) => pUguali(a, b, MOD_NON_CHIUSI);
  if (linee.length > 1 && linee.length === oggetti.length) {
    const p = linee[0], u = disVersore(p.da, p.a), lungo = q => disScalare(pMeno(q, p.da), u), fuori = q => Math.abs(disVettore(u, pMeno(q, p.da)));
    if (linee.every(l => fuori(l.da) < MOD_NON_CHIUSI && fuori(l.a) < MOD_NON_CHIUSI)) {
      const capi = linee.flatMap(l => [l.da, l.a]).sort((a, b) => lungo(a) - lungo(b));
      return { gruppi: [{ primo: p, altri: linee.slice(1), nuovo: nasce(p, 'linea', { da: capi[0], a: capi[capi.length - 1] }) }], fuori: 0 };
    }
  }
  // archi dello stesso cerchio: girando in senso antiorario dal primo, il giro finisce dove finisce l'ultimo
  const stesso = (x, y) => tocca(x.centro, y.centro) && Math.abs(x.raggio - y.raggio) < MOD_NON_CHIUSI;
  const tondi = (primo, altri) => {
    const fine = Math.max(arcoAmpiezza(primo.da, primo.a), ...altri.map(x => aNorma(x.da - primo.da) + arcoAmpiezza(x.da, x.a)));
    for (const x of [primo, ...altri]) usati.add(x);
    gruppi.push({ primo, altri, nuovo: fine >= 360 - 1e-6 ? nasce(primo, 'cerchio', { centro: primo.centro, raggio: primo.raggio }) : nasce(primo, 'arco', { centro: primo.centro, raggio: primo.raggio, da: primo.da, a: aNorma(primo.da + fine) }) });
  };
  const giroDi = o => (o.tipo === 'arco' ? { punti: [pPolare(o.centro, o.raggio, o.da), pPolare(o.centro, o.raggio, o.a)], archi: [disPiega(arcoAmpiezza(o.da, o.a))] } : modGiro(null, o));
  const liberi = oggetti.filter(o => (o.tipo === 'linea' && !pUguali(o.da, o.a)) || o.tipo === 'arco' || (o.tipo === 'polilinea' && !o.chiusa && o.punti.length > 1));
  while (liberi.length) {
    const primo = liberi.shift(), altri = [], capi = () => [giro.punti[0], giro.punti[giro.punti.length - 1]];
    const chiuso = () => tocca(...capi()) && (giro.archi.length > 2 || (giro.archi.length === 2 && giro.archi.some(b => b)));   // due lati chiudono solo se uno è curvo
    let giro = giroDi(primo);
    for (let i = 0; i < liberi.length;) {
      const suo = giroDi(liberi[i]), contro = disInverti(suo), [inizio, fine] = capi(), da = suo.punti[0], a = contro.punti[0];
      if (tocca(da, fine)) giro = disCuci(giro, suo); else if (tocca(a, fine)) giro = disCuci(giro, contro);
      else if (tocca(a, inizio)) giro = disCuci(suo, giro); else if (tocca(da, inizio)) giro = disCuci(contro, giro);
      else { i++; continue; }
      altri.push(...liberi.splice(i, 1));
      if (chiuso()) break;
      i = 0;
    }
    if (!altri.length) continue;
    if ([primo, ...altri].every(o => o.tipo === 'arco' && stesso(o, primo))) { tondi(primo, altri); continue; }
    const chiusa = chiuso();
    for (const o of [primo, ...altri]) usati.add(o);
    gruppi.push({ primo, altri, nuovo: nasce(primo, 'polilinea', modCampiGiro(disGiroPulito(giro), chiusa)) });
  }
  for (const primo of oggetti) {
    const altri = primo.tipo === 'arco' && !usati.has(primo) ? oggetti.filter(x => x !== primo && x.tipo === 'arco' && !usati.has(x) && stesso(x, primo)) : [];
    if (altri.length) tondi(primo, altri);
  }
  return { gruppi, fuori: oggetti.filter(o => !usati.has(o)).length };
}

// ---------- spezza ----------
// modSpezza(oggetto, p1, p2) -> i pezzi che restano togliendo il tratto fra i due punti; senza p2 l'oggetto si divide in p1.
// In una figura chiusa si toglie il tratto che va da p1 a p2: in senso antiorario per un cerchio, nel verso in cui è disegnata per una polilinea.
function modSpezza(o, p1, p2 = null) {
  const base = { ...modEredita(o), tipo: o.tipo }, niente = testo => { throw erroreUtente('Spezza: ' + testo); };
  if (o.tipo === 'linea' || o.tipo === 'polilinea') {
    const chiusa = o.tipo === 'polilinea' && o.chiusa, giro = modGiro(null, o), lati = giro.archi.length, pezzo = t => modDaGiro(o, t);
    let s1 = disPosto(giro, p1).s, s2 = p2 ? disPosto(giro, p2).s : s1;
    const uno = Math.abs(s2 - s1) < MOD_FINE;   // un punto solo, o due nello stesso posto
    if (chiusa) return [pezzo(s2 > s1 || uno ? (s1 > MOD_FINE ? disCuci(disTratto(giro, s2, lati), disTratto(giro, 0, s1)) : disTratto(giro, s2, lati)) : disTratto(giro, s2, s1))];
    if (s1 > s2) [s1, s2] = [s2, s1];
    const pezzi = [...(s1 > MOD_FINE ? [pezzo(disTratto(giro, 0, s1))] : []), ...(s2 < lati - MOD_FINE ? [pezzo(disTratto(giro, s2, lati))] : [])];
    if (!pezzi.length) niente('i due punti prendono tutto l\'oggetto. Per toglierlo c\'è Cancella');
    if (pezzi.length === 1 && uno) niente('il punto è su un estremo, non c\'è nulla da dividere');
    return pezzi;
  }
  if (o.tipo === 'cerchio' || o.tipo === 'arco') {
    const a1 = pAngolo(o.centro, p1), a2 = p2 ? pAngolo(o.centro, p2) : a1, arco = (da, a) => ({ ...base, tipo: 'arco', centro: o.centro, raggio: o.raggio, da: aNorma(da), a: aNorma(a) });
    if (o.tipo === 'cerchio') { if (Math.min(aNorma(a2 - a1), aNorma(a1 - a2)) < 1e-6) niente('un cerchio si apre con due punti diversi'); return [arco(a2, a1)]; }
    const ampiezza = arcoAmpiezza(o.da, o.a), lungo = a => { const g = aNorma(a - o.da); return g <= ampiezza ? g : g - ampiezza < 360 - g ? ampiezza : 0; };
    const [s1, s2] = [lungo(a1), lungo(a2)].sort((x, y) => x - y), pezzi = [...(s1 > 1e-6 ? [arco(o.da, o.da + s1)] : []), ...(s2 < ampiezza - 1e-6 ? [arco(o.da + s2, o.a)] : [])];
    if (!pezzi.length) niente('i due punti prendono tutto l\'arco. Per toglierlo c\'è Cancella');
    if (pezzi.length === 1 && s2 - s1 < 1e-6) niente('il punto è su un estremo, non c\'è nulla da dividere');
    return pezzi;
  }
  return niente('vale per linee, polilinee, cerchi e archi, non per ' + modTitolo(o));
}

// ---------- dividi ----------
// modDividi(doc, oggetto, { parti, passo }) -> { punti, pezzi, resto }: i punti che dividono l'oggetto in parti uguali, oppure uno ogni "passo"
// metri dall'inizio; i pezzi che ne nascono (null se il tipo non si può spezzare); quanto avanza in fondo.
function modDividi(doc, o, { parti, passo }) {
  const giro = modGiro(doc, o), tondo = o.tipo === 'cerchio' || o.tipo === 'arco', chiusa = o.tipo === 'cerchio' || o.tipo === 'ellisse' || (o.tipo === 'polilinea' && !!o.chiusa);
  if (!giro && !tondo) throw erroreUtente('Dividi vale per linee, polilinee, cerchi, archi ed ellissi, non per ' + modTitolo(o));
  const ampiezza = o.tipo === 'cerchio' ? 360 : tondo ? arcoAmpiezza(o.da, o.a) : 0, partenza = o.tipo === 'arco' ? o.da : 0;
  const lungo = tondo ? o.raggio * ampiezza * Math.PI / 180 : disLungo(giro), tratto = passo || lungo / parti, quanti = Math.floor(lungo / tratto + 1e-9);
  if (quanti > MOD_MASSIMO) throw erroreUtente('Dividi: verrebbero più di ' + MOD_MASSIMO + ' parti');
  if (quanti < 1 || (passo && lungo - passo < 1e-9)) throw erroreUtente('Dividi: l\'oggetto è lungo ' + misura(lungo) + ' m, meno del passo');
  const resto = Math.max(0, lungo - quanti * tratto), avanza = resto > 1e-6, segni = [];   // le distanze dall'inizio a cui si divide
  for (let i = chiusa ? 0 : 1; i < quanti + (avanza ? 1 : 0); i++) segni.push(i * tratto);
  const angolo = d => partenza + d / o.raggio * 180 / Math.PI, inizio = d => (tondo ? pPolare(o.centro, o.raggio, angolo(d)) : disPostoPunto(giro, disPostoA(giro, d)));
  const capi = chiusa ? [...segni, lungo] : [0, ...segni, lungo], base = modEredita(o);
  const pezzi = o.tipo === 'ellisse' ? null : capi.slice(1).map((fine, i) => {
    if (tondo) return { ...base, tipo: 'arco', centro: o.centro, raggio: o.raggio, da: aNorma(angolo(capi[i])), a: aNorma(angolo(fine)) };
    return modDaGiro(o, disTratto(giro, disPostoA(giro, capi[i]), disPostoA(giro, fine)));
  });
  return { punti: segni.map(inizio), pezzi: pezzi && pezzi.length > 1 ? pezzi : null, resto: avanza ? resto : 0, tratto };
}

// ---------- cima ----------
// modCima(linea1, linea2, d1, d2, clic1, clic2) -> { primo, secondo, taglio }: come Raccorda, ma fra le due linee nasce un tratto dritto,
// a d1 dall'incrocio sulla prima e a d2 sulla seconda. Con tutte e due a zero è uno spigolo e taglio è null.
function modCima(o1, o2, d1, d2, clic1 = null, clic2 = null) {
  for (const o of [o1, o2]) if (o.tipo !== 'linea') throw erroreUtente('Cima vale fra due linee: ' + modTitolo(o) + ' non va bene. In una polilinea si smussano due suoi lati vicini');
  const r = modRaccorda(o1, o2, 0, clic1, clic2), x = segIncrocio(o1.da, o1.a, o2.da, o2.a, true);
  const accorcia = (campi, d) => {
    const capo = pUguali(campi.da, x, MOD_FINE) ? 'da' : 'a', fermo = campi[capo === 'da' ? 'a' : 'da'];
    if (d > pDist(x, fermo) - MOD_FINE) throw erroreUtente('Cima: la distanza di ' + misura(d) + ' m è più lunga di una delle linee');
    return { ...campi, [capo]: pSomma(x, pPer(disVersore(x, fermo), d)) };
  };
  const primo = accorcia(r.primo, d1), secondo = accorcia(r.secondo, d2), capo = campi => (pDist(campi.da, x) < pDist(campi.a, x) ? campi.da : campi.a);
  return { primo, secondo, taglio: d1 > 0 || d2 > 0 ? { tipo: 'linea', da: capo(primo), a: capo(secondo) } : null };
}

// ---------- allinea ----------
// modAllinea(da1, a1, da2, a2, scala) -> la matrice che porta da1 in a1 e gira perché da2 cada nella direzione di a2; con scala ci arriva esatto.
// Senza il secondo paio è un semplice spostamento.
function modAllinea(da1, a1, da2 = null, a2 = null, scala = false) {
  if (!da2 || !a2) return matTrasla(a1[0] - da1[0], a1[1] - da1[1]);
  if (pUguali(da1, da2) || pUguali(a1, a2)) throw erroreUtente('Allinea: i due punti di partenza, e i due di arrivo, devono essere diversi');
  return matComponi(matTrasla(a1[0] - da1[0], a1[1] - da1[1]), matRuota(pAngolo(a1, a2) - pAngolo(da1, da2), a1), matScala(scala ? pDist(a1, a2) / pDist(da1, da2) : 1, a1));
}

// ---------- proprietà che passano da un oggetto all'altro ----------
// Lucido, colore, tipo di linea e penna passano sempre; questi campi solo fra oggetti dello stesso tipo.
const MOD_PASSANO = { testo: ['altezza', 'altezzaCarta'], paragrafo: ['altezza', 'altezzaCarta', 'interlinea'], quota: ['altezza', 'altezzaCarta', 'stile'], 'quota-angolare': ['altezza', 'altezzaCarta', 'stile'], 'quota-raggiale': ['altezza', 'altezzaCarta', 'stile'], direttrice: ['altezza', 'altezzaCarta', 'punta'], tratteggio: ['motivo', 'passo', 'angolo', 'superficie', 'texture', 'fattore', 'carta', 'partenza', 'specchiata', 'passoCarta', 'fondo'], punto: ['segno'] };
// modProprieta(da, a) -> i campi di "a" da cambiare perché somigli a "da". Uno stile che "da" prende dal lucido lo prende dal lucido anche "a".
function modProprieta(da, a) {
  const campi = {};
  for (const k of ['lucido', 'colore', 'tipoLinea', 'penna', ...(da.tipo === a.tipo ? MOD_PASSANO[da.tipo] || [] : [])]) if ((da[k] ?? undefined) !== (a[k] ?? undefined)) campi[k] = da[k] ?? undefined;
  return campi;
}

// ---------- appunti: portare oggetti da un disegno a un altro ----------
// modPrendi(doc, ids, base) -> { formato, versione, base, oggetti, lucidi, blocchi }: gli oggetti con tutto ciò che serve per rifarli altrove,
// cioè i lucidi su cui stanno e i blocchi che usano, anche quelli dentro altri blocchi. Sono soli dati: si scrivono come testo.
const MOD_FORMATO_APPUNTI = 'lucido-appunti';
// modDentro(blocco) -> tutti i suoi oggetti, anche quelli dei livelli di dettaglio della libreria
const modDentro = b => [...b.oggetti, ...Object.values(b.dettagli || {}).flat()];
function modPrendi(doc, ids, base) {
  const oggetti = ids.map(id => docOggetto(doc, id)).filter(o => o && TIPI[o.tipo]), blocchi = {}, lucidi = new Set();
  const guarda = o => { if (o.lucido !== undefined) lucidi.add(o.lucido); const b = o.tipo === 'inserimento' && doc.blocchi[o.blocco]; if (b && !blocchi[o.blocco]) { blocchi[o.blocco] = b; modDentro(b).forEach(guarda); } };
  oggetti.forEach(guarda);
  return copia({ formato: MOD_FORMATO_APPUNTI, versione: VERSIONE_DOC, base, oggetti, blocchi, lucidi: doc.lucidi.filter(l => lucidi.has(l.id)), ...texScelte(doc.texture, texUsate(oggetti, Object.values(blocchi))), ...disStiliScelti(doc, oggetti, Object.values(blocchi)), ...tplScelte(doc, [oggetti, ...Object.values(blocchi).map(modDentro)].flat()) });
}
// modAppuntiLeggi(testo) -> gli stessi dati, controllati; null se il testo non viene dagli appunti dell'app
function modAppuntiLeggi(testo) {
  let d;
  try { d = JSON.parse(testo); } catch (e) { return null; }
  if (!d || d.formato !== MOD_FORMATO_APPUNTI) return null;
  if (d.versione > VERSIONE_DOC) throw erroreUtente('Gli appunti vengono da una versione più nuova dell\'app: aggiornala per incollarli');
  try {
    if (!ePunto(d.base) || !Array.isArray(d.lucidi) || !d.lucidi.every(l => l && typeof l.nome === 'string' && l.nome)) throw new Error('forma non valida');
    const blocchi = Object.fromEntries(Object.entries(d.blocchi || {}).map(([nome, b]) => [nome, { ...b, nome, oggetti: b.oggetti.map(oggettoControlla) }]));
    if (d.texture !== undefined) texDocControlla(d);
    return { ...d, blocchi, oggetti: d.oggetti.map(oggettoControlla).filter(o => TIPI[o.tipo]) };
  } catch (e) { throw erroreUtente('Gli appunti non si leggono: ' + e.message); }
}
// modPosa(ctx, dati, punto) -> { creati, lucidi, blocchi, rinominati }: mette gli oggetti nel disegno, con la base nel punto.
// Un lucido con lo stesso nome si usa com'è, altrimenti nasce con il suo stile. Un blocco uguale si usa; uno con lo stesso nome ma disegnato
// in un altro modo entra con un nome nuovo, così né il disegno né gli oggetti incollati cambiano aspetto. Lo stesso per texture e stili di quota.
function modPosa(ctx, dati, punto) {
  const doc = ctx.doc, qui = new Map(), nomi = new Map(), rinominati = [], nuoviLucidi = [];
  for (const l of dati.lucidi) {
    const suo = doc.lucidi.find(x => x.nome.toLowerCase() === l.nome.toLowerCase());
    if (suo) qui.set(l.id, suo.id);
    else { const { id, visibile, bloccato, ...stile } = l; qui.set(id, ctx.t.lucido.aggiungi(stile)); nuoviLucidi.push(l.nome); }
  }
  // la firma dice com'è fatto un blocco senza guardare gli id dei lucidi né i nomi dei blocchi e degli stili di quota che contiene: di quelli guarda il disegno
  const firme = ({ blocchi, lucidi, stiliQuota }) => {
    const nota = new Map(), nomeDi = id => { const l = lucidi.find(x => x.id === id); return l ? l.nome.toLowerCase() : id; };
    const firma = nome => {
      if (nota.has(nome) || !blocchi[nome]) return nota.get(nome) || nome;
      nota.set(nome, nome);
      const b = blocchi[nome], testo = JSON.stringify([b.base || [0, 0], b.oggetti.map(({ id, lucido, ...o }) => [lucido === undefined ? null : nomeDi(lucido),
        Object.entries(o).map(([k, v]) => [k, o.tipo === 'inserimento' && k === 'blocco' ? firma(v) : k === 'stile' && disEQuota(o) ? disStileFirma({ stiliQuota }, v) : v]).sort(([x], [y]) => (x < y ? -1 : 1))])]);
      nota.set(nome, testo);
      return testo;
    };
    return firma;
  };
  const suoi = firme(doc), portati = firme(dati);
  for (const nome of Object.keys(dati.blocchi)) {
    // il primo nome libero, o quello di un blocco disegnato nello stesso modo: incollando due volte non nascono doppioni
    let scelto = nome;
    for (let n = 2; doc.blocchi[scelto] ? suoi(scelto) !== portati(nome) : scelto !== nome && dati.blocchi[scelto]; n++) scelto = nome + '-' + n;
    nomi.set(nome, scelto);
    if (scelto !== nome) rinominati.push(scelto);
  }
  const texture = texAccogli(ctx, dati.texture), stili = disStiliAccogli(ctx, dati.stiliQuota), tipologie = tplAccogli(ctx, dati.tipologie), vesti = o => tipologie(stili(texture(o)));
  const traduci = o => ({ ...vesti(o), ...(o.lucido === undefined ? {} : { lucido: qui.get(o.lucido) || doc.corrente }), ...(o.tipo === 'inserimento' && nomi.has(o.blocco) ? { blocco: nomi.get(o.blocco) } : {}) });
  let nuoviBlocchi = 0;
  for (const [nome, b] of Object.entries(dati.blocchi)) {
    if (doc.blocchi[nomi.get(nome)]) continue;
    const { libreria, ...resto } = b;   // con un nome nuovo non è più quello della libreria
    ctx.t.blocco.aggiungi({ ...resto, ...(libreria && nomi.get(nome) === nome ? { libreria } : {}), nome: nomi.get(nome), oggetti: b.oggetti.map(traduci),
      ...(b.dettagli ? { dettagli: Object.fromEntries(Object.entries(b.dettagli).map(([k, v]) => [k, v.map(traduci)])) } : {}) }); nuoviBlocchi++;
  }
  const m = matTrasla(punto[0] - dati.base[0], punto[1] - dati.base[1]);
  return { creati: modAggiungiTutti(ctx, dati.oggetti.map(o => oggettoTrasformato(doc, traduci(o), m)), null), lucidi: nuoviLucidi, blocchi: nuoviBlocchi, rinominati, stili: stili.rinominati };
}
