// LEGENDE: un oggetto del disegno che elenca da solo ciò che il disegno usa. Nucleo, senza pagina (prove/legende.test.mjs).
// L'oggetto tiene solo le impostazioni e le correzioni fatte a mano; le voci si leggono dal disegno ogni volta che cambia, dalle
// fonti registrate con legFonte (contratti, C7). Una legenda non conta mai se stessa, le altre legende e i blocchi che ne contengono.

// ---------- misure e testi ----------
// legMm(doc, 2.5) -> metri nel disegno di una misura in millimetri di carta. Unico punto in cui la legenda guarda la scala.
const legMm = (doc, mm) => mm * doc.scala / 1000;
// larghezze dei caratteri del carattere dei disegni, dallo spazio alla tilde, in centesimi del corpo: servono ad andare a capo dove serve
const LEG_LARGHEZZE = [26, 25, 42, 63, 61, 77, 60, 25, 38, 38, 52, 62, 25, 45, 25, 37, 64, 42, 60, 60, 62, 60, 61, 56, 62, 61, 25, 25, 62, 62, 62, 58, 103, 63, 66, 64, 66, 56, 54, 66, 66, 24, 59, 61, 55, 86, 66, 67,
  60, 67, 63, 61, 59, 67, 62, 87, 64, 61, 58, 33, 37, 33, 62, 62, 28, 57, 64, 60, 64, 59, 44, 64, 61, 24, 25, 54, 24, 86, 61, 62, 64, 64, 38, 53, 46, 61, 54, 80, 59, 61, 52, 43, 24, 43, 62];
// legLargo('Muri', 2.5) -> quanto è largo il testo, nella stessa unità dell'altezza (che è quella delle maiuscole: 0,72 del corpo)
const legLargo = (testo, alto) => [...String(testo).normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((s, c) => s + (LEG_LARGHEZZE[c.charCodeAt(0) - 32] || 62), 0) / 100 * alto / 0.72;
// legRighe(testo, alto, largo) -> le righe in cui si divide per stare nella larghezza; una parola troppo lunga si spezza
function legRighe(testo, alto, largo) {
  const righe = [];
  let riga = '';
  for (let parola of String(testo).split(/\s+/).filter(Boolean)) {
    if (riga && legLargo(riga + ' ' + parola, alto) <= largo) { riga += ' ' + parola; continue; }
    if (riga) righe.push(riga);
    while (parola.length > 1 && legLargo(parola, alto) > largo) { let n = parola.length - 1; while (n > 1 && legLargo(parola.slice(0, n), alto) > largo) n--; righe.push(parola.slice(0, n)); parola = parola.slice(n); }
    riga = parola;
  }
  if (riga) righe.push(riga);
  return righe.length ? righe : [''];
}
// legNome('MURI-TRAMEZZI') -> 'Muri tramezzi'; legNome('PIANTA$LAVABO') -> 'Lavabo': un nome come lo si leggerebbe in una legenda
function legNome(nome) {
  const pulito = String(nome).split('$').pop().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return pulito === pulito.toUpperCase() ? pulito.charAt(0) + pulito.slice(1).toLowerCase() : pulito;
}
// legLucido(doc, id) -> come si chiama il lucido in una legenda: la sua descrizione, se c'è, altrimenti il nome leggibile. '' per il lucido 0.
const legLucido = (doc, id) => { const l = docLucido(doc, id); return l.descrizione || (l.nome === '0' ? '' : legNome(l.nome)); };

// ---------- che cos'è un oggetto ----------
// datiVoce(doc, oggetto) -> { chiave, codice, titolo, descrizione, categoria }: l'unica funzione che dice con quale voce si elenca un oggetto.
//   chiave        è stabile: non cambia se si sposta l'oggetto o se ne riscrive il testo mostrato. Comincia con il genere: 'blocco:LAVABO'.
//                 A lei si legano le correzioni a mano. Un colore dato all'oggetto (non dal lucido) fa una voce a parte.
//   codice        il nome interno, se ne ha uno;   titolo  il nome breve;   descrizione  quello lungo;   categoria  il gruppo di appartenenza
function datiVoce(doc, o) {
  const stile = oggettoStile(doc, o), suo = o.colore ? '|' + o.colore : '', lucido = legLucido(doc, o.lucido);
  if (o.tipo === 'inserimento') {
    const b = doc.blocchi[o.blocco] || {}, nota = LIB_CATEGORIE.find(c => c[0] === b.categoria) || LIB_CATEGORIE.find(c => c[0] === 'disegno');
    const titolo = b.titolo || b.descrizione || legNome(o.blocco);
    return { chiave: 'blocco:' + o.blocco + suo, codice: o.blocco, titolo, descrizione: b.descrizione || titolo, categoria: nota[0] };
  }
  if (o.tipo === 'muro') { const titolo = lucido || 'Muro'; return { chiave: 'muro:' + o.lucido + '|' + Math.round(o.spessore * 1000) + suo, codice: '', titolo, descrizione: titolo + ', ' + misura(o.spessore) + ' m', categoria: 'muri' }; }
  if (o.tipo === 'tratteggio') {
    const motivo = { linee: 'a linee', incrociato: 'incrociato', pieno: 'pieno' }[o.motivo], pieno = o.motivo === 'pieno', titolo = lucido || 'Tratteggio ' + motivo;
    return { chiave: 'area:' + o.lucido + '|' + o.motivo + (pieno ? '' : '|' + Math.round(o.passo * 1000)) + suo, codice: '', titolo, descrizione: titolo + ', ' + motivo + (pieno ? '' : ', passo ' + misura(o.passo) + ' m'), categoria: 'aree' };
  }
  if (['linea', 'polilinea', 'arco', 'cerchio'].includes(o.tipo)) { const detto = 'Linea ' + stile.tipoLinea + ', ' + stile.colore; return { chiave: 'linea:' + [stile.tipoLinea, stile.colore, stile.penna].join('|'), codice: '', titolo: lucido || detto, descrizione: detto + ', ' + misura(stile.penna) + ' mm', categoria: 'linee' }; }
  const titolo = TIPI[o.tipo] ? TIPI[o.tipo].titolo : o.tipo;
  return { chiave: 'tipo:' + o.tipo, codice: '', titolo, descrizione: titolo, categoria: 'altro' };
}

// ---------- fonti ----------
const LEG_FONTI = {};
// legFonte({ nome, titolo, ordine, raccogli(doc, oggetti, legenda) }): registra una fonte di voci. La forma di una voce è nei contratti, C7.
function legFonte(def) {
  if (!/^[a-z][a-z0-9]*$/.test(def.nome || '') || !def.titolo || typeof def.raccogli !== 'function') throw new Error('legFonte: servono nome, titolo e raccogli');
  if (LEG_FONTI[def.nome]) throw new Error('legFonte: ' + def.nome + ' è già registrata');
  return LEG_FONTI[def.nome] = { ordine: 100, ...def };
}
const legFonti = () => Object.values(LEG_FONTI).sort((a, b) => a.ordine - b.ordine);

// legRaggruppa(oggetti, chiave) -> [[chiave, oggetti]], nell'ordine in cui si incontrano
function legRaggruppa(oggetti, chiave) {
  const gruppi = new Map();
  for (const o of oggetti) { const k = chiave(o); if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(o); }
  return [...gruppi];
}
const legPosto = (doc, id) => doc.lucidi.findIndex(l => l.id === id);
const legPerPosto = (a, b) => a.posto - b.posto;
const legLunghezza = (doc, o) => { const m = (TIPI[o.tipo].misure ? TIPI[o.tipo].misure(o, doc) : []).find(m => m.titolo === 'Lunghezza' || m.titolo === 'Circonferenza'); return m ? m.valore : 0; };
const legSomma = (elenco, fn) => elenco.reduce((s, x) => s + fn(x), 0);

// i campioni: ognuno riceve la casella { x1, y1, x2, y2 } in metri e rende primitive
const legCampioneLinea = q => [{ p: 'linea', punti: [[q.x1, (q.y1 + q.y2) / 2], [q.x2, (q.y1 + q.y2) / 2]] }];
// il passo è quello vero; se nella casella entrassero meno di tre linee, o più di quaranta, si avvicina quanto basta a riconoscerlo
const legCampioneArea = (motivo, passo, angolo) => q => {
  const alto = q.y2 - q.y1, contorno = rqAngoli(q), dentro = disTratteggioPrimitive({ tipo: 'tratteggio', contorno, motivo, angolo, passo: Math.min(alto / 3, Math.max(alto / 40, passo)) });
  return motivo === 'pieno' ? dentro : [{ p: 'linea', chiusa: true, punti: contorno }, ...dentro];
};
const legCampioneMuro = spessore => q => {
  const m = (q.y1 + q.y2) / 2, s = Math.min(spessore, q.y2 - q.y1) / 2;
  return [{ p: 'linea', chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna', punti: rqAngoli({ ...q, y1: m - s, y2: m + s }) }, { p: 'linea', punti: [[q.x1, m - s], [q.x2, m - s]] }, { p: 'linea', punti: [[q.x1, m + s], [q.x2, m + s]] }];
};
// legAdatta(riquadro, casella, massimo) -> { k, sposta }: quanto ridurre e dove mettere una cosa perché stia in mezzo alla casella
function legAdatta(r, q, massimo = Infinity) {
  const k = Math.min(massimo, (q.x2 - q.x1) / Math.max(r.x2 - r.x1, 1e-6), (q.y2 - q.y1) / Math.max(r.y2 - r.y1, 1e-6)), c = rqCentro(r), m = rqCentro(q);
  return { k, sposta: [m[0] - c[0] * k, m[1] - c[1] * k] };
}
// il blocco com'è, rimpicciolito se non sta nella casella e mai ingrandito
const legCampioneBlocco = (nome, scala = 1) => (q, doc) => {
  const metti = (pos, scala) => TIPI.inserimento.primitive({ tipo: 'inserimento', blocco: nome, angolo: 0, pos, scala }, doc), vero = metti([0, 0], 1).reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto());
  if (rqEVuoto(vero)) return [];
  const { k, sposta } = legAdatta(vero, q, scala);
  return metti(sposta, k);
};
const legCampioneForma = punti => q => { const { k, sposta } = legAdatta(rqDaPunti(punti), q); return [{ p: 'linea', chiusa: true, riempi: 'campitura', punti: punti.map(p => [sposta[0] + p[0] * k, sposta[1] + p[1] * k]) }]; };

legFonte({ nome: 'muri', titolo: 'Muri', ordine: 10,
  raccogli: (doc, oggetti) => legRaggruppa(oggetti.filter(o => o.tipo === 'muro'), o => datiVoce(doc, o).chiave).map(([chiave, muri]) => {
    const o = muri[0], stile = oggettoStile(doc, o);
    return { chiave, nome: datiVoce(doc, o).titolo, dettagli: [misura(o.spessore) + ' m', stile.colore], conteggio: muri.length, lunghezza: legSomma(muri, o => legLunghezza(doc, o)), stile, campione: legCampioneMuro(o.spessore), posto: legPosto(doc, o.lucido) - Math.min(o.spessore, 50) / 100 };
  }).sort(legPerPosto) });

legFonte({ nome: 'aree', titolo: 'Aree', ordine: 20,
  raccogli: (doc, oggetti) => legRaggruppa(oggetti.filter(o => o.tipo === 'tratteggio'), o => datiVoce(doc, o).chiave).map(([chiave, aree]) => {
    const o = aree[0], stile = oggettoStile(doc, o), motivo = { linee: 'a linee', incrociato: 'incrociato', pieno: 'pieno' }[o.motivo];
    return { chiave, nome: datiVoce(doc, o).titolo, dettagli: [motivo, o.motivo === 'pieno' ? '' : 'passo ' + misura(o.passo) + ' m', stile.colore],
      conteggio: aree.length, superficie: legSomma(aree, x => disArea(x.contorno)), stile, campione: legCampioneArea(o.motivo, o.passo, o.angolo), posto: legPosto(doc, o.lucido) };
  }).sort(legPerPosto) });

legFonte({ nome: 'vani', titolo: 'Vani', ordine: 30,
  raccogli: (doc, oggetti) => legRaggruppa(edilVani({ ...doc, oggetti: oggetti.filter(o => o.tipo === 'muro' || o.tipo === 'testo') }), v => v.nome).map(([nome, vani]) => ({
    chiave: 'vano:' + nome, nome, conteggio: vani.length, superficie: legSomma(vani, v => v.area), lunghezza: legSomma(vani, v => v.perimetro), campione: legCampioneForma(vani[0].contorno)
  })) });

// il nord e la scala grafica non hanno bisogno di spiegazioni: in una legenda sarebbero di troppo
const LEG_SENZA_VOCE = ['NORD', 'SCALA-GRAFICA'];
legFonte({ nome: 'simboli', titolo: 'Simboli', ordine: 40,
  raccogli: (doc, oggetti, legenda) => {
    const messi = oggetti.filter(o => o.tipo === 'inserimento' && doc.blocchi[o.blocco] && !LEG_SENZA_VOCE.includes(o.blocco)), perCategoria = !!legenda && legenda.simboli === 'categoria';
    return legRaggruppa(messi, o => { const d = datiVoce(doc, o); return perCategoria ? 'categoria:' + d.categoria : d.chiave; }).map(([chiave, simboli]) => {
      const o = simboli[0], d = datiVoce(doc, o), stile = oggettoStile(doc, o), posto = LIB_CATEGORIE.findIndex(c => c[0] === d.categoria);
      return { chiave, nome: perCategoria ? LIB_CATEGORIE[posto][1] : d.titolo, dettagli: [d.descrizione === d.titolo ? d.codice : d.descrizione.replace(d.titolo + ', ', ''), stile.colore], conteggio: simboli.length, stile, campione: legCampioneBlocco(o.blocco, o.scala), posto };
    }).sort((a, b) => a.posto - b.posto || a.nome.localeCompare(b.nome, 'it'));
  } });

legFonte({ nome: 'linee', titolo: 'Linee', ordine: 50,
  raccogli: (doc, oggetti) => legRaggruppa(oggetti.filter(o => ['linea', 'polilinea', 'arco', 'cerchio'].includes(o.tipo)), o => datiVoce(doc, o).chiave).map(([chiave, linee]) => {
    // linee uguali su più lucidi sono una voce sola, che si chiama come si vede: "Linea tratteggiata, rosso"
    const o = linee[0], stile = oggettoStile(doc, o), lucidi = [...new Set(linee.map(x => x.lucido))], solo = lucidi.length === 1 ? legLucido(doc, lucidi[0]) : '';
    return { chiave, nome: solo || 'Linea ' + stile.tipoLinea + ', ' + stile.colore, dettagli: [...(solo ? [stile.tipoLinea, stile.colore] : ['', '']), misura(stile.penna) + ' mm'], conteggio: linee.length, lunghezza: legSomma(linee, x => legLunghezza(doc, x)), stile, campione: legCampioneLinea, posto: Math.min(...lucidi.map(l => legPosto(doc, l))) };
  }).sort(legPerPosto) });

legFonte({ nome: 'lucidi', titolo: 'Lucidi', ordine: 60,
  raccogli: (doc, oggetti) => legRaggruppa(oggetti, o => o.lucido).map(([id, elenco]) => {
    const l = docLucido(doc, id);
    return { chiave: 'lucido:' + id, nome: legLucido(doc, id) || 'Lucido 0', dettagli: [l.nome], conteggio: elenco.length, stile: { colore: l.colore, tipoLinea: l.tipoLinea, penna: l.penna }, campione: legCampioneLinea, posto: legPosto(doc, id) };
  }).sort(legPerPosto) });

// ---------- raccolta ----------
// legContiene(doc, blocco) -> true se il blocco, o uno che sta al suo interno, contiene una legenda
function legContiene(doc, nome, livello = 0) {
  const b = doc.blocchi[nome];
  return !!b && livello <= 8 && b.oggetti.some(o => o.tipo === 'legenda' || (o.tipo === 'inserimento' && legContiene(doc, o.blocco, livello + 1)));
}
// legDaContare(doc, oggetti) -> quelli che una legenda può contare: niente legende, niente lucidi nascosti, niente tipi sconosciuti
function legDaContare(doc, oggetti) {
  const visibili = new Set(doc.lucidi.filter(l => l.visibile).map(l => l.id)), blocchi = new Map();
  const conLegenda = nome => { if (!blocchi.has(nome)) blocchi.set(nome, legContiene(doc, nome)); return blocchi.get(nome); };
  return oggetti.filter(o => o.tipo !== 'legenda' && TIPI[o.tipo] && !TIPI[o.tipo].senzaLegenda && visibili.has(o.lucido) && !(o.tipo === 'inserimento' && conLegenda(o.blocco)));
}
// legOggetti(doc, legenda) -> gli oggetti che la legenda guarda: tutto il disegno, oppure i lucidi e la zona scelti in "da"
function legOggetti(doc, legenda) {
  const da = legenda.da || {}, lucidi = Array.isArray(da.lucidi) && da.lucidi.length ? new Set(da.lucidi) : null, zona = Array.isArray(da.zona) && da.zona.length === 2 && da.zona.every(ePunto) ? rqDaPunti(da.zona) : null;
  return legDaContare(doc, doc.oggetti).filter(o => (!lucidi || lucidi.has(o.lucido)) && (!zona || oggettoTocca(doc, o, zona)));
}
const LEG_FONTI_DI_PARTENZA = ['muri', 'aree', 'simboli'];
const legFontiDi = legenda => Array.isArray(legenda.fonti) ? legenda.fonti.filter(nome => LEG_FONTI[nome]) : LEG_FONTI_DI_PARTENZA;
// legRaccogli(doc, oggetti, legenda) -> [{ fonte, titolo, voci }]: le voci di un insieme di oggetti, per le fonti della legenda.
// Una finestra di tavola passa qui gli oggetti che mostra. Due voci con lo stesso nome si distinguono con i dettagli che hanno diversi.
function legRaccogli(doc, oggetti, legenda = {}) {
  const contati = legDaContare(doc, oggetti);
  return legFontiDi(legenda).map(nome => {
    const voci = LEG_FONTI[nome].raccogli(doc, contati, legenda).map(v => ({ ...v, fonte: nome, dettagli: v.dettagli || [] }));
    for (const [, uguali] of legRaggruppa(voci, v => v.nome)) for (const v of uguali) v.descrizione = [v.nome, ...v.dettagli.filter((d, i) => d && uguali.some(u => u.dettagli[i] !== d))].join(', ');
    return { fonte: nome, titolo: LEG_FONTI[nome].titolo, voci };
  });
}
// il campione di una voce scritta a mano
function legCampioneMano(doc, a) {
  if (a.campione === 'area') return legCampioneArea(['linee', 'incrociato', 'pieno'].includes(a.motivo) ? a.motivo : 'linee', a.passo > 0 ? a.passo : 0.1, 45);
  if (a.campione === 'linea') return legCampioneLinea;
  if (a.campione === 'blocco' && doc.blocchi[a.blocco] && !legContiene(doc, a.blocco)) return legCampioneBlocco(a.blocco, doc.blocchi[a.blocco].simbolo ? legMm(doc, 1) : 1);
  return null;
}
// legGruppi(doc, legenda, { nascoste }) -> i gruppi di voci come si vedono, con le correzioni a mano. Con nascoste: true rende anche le
// voci nascoste (nascosta: true) e i gruppi vuoti. Di ogni voce: chiave, descrizione, letta (la descrizione prima delle correzioni), mano.
function legGruppi(doc, legenda, { nascoste = false } = {}) {
  const gruppi = legRaccogli(doc, legOggetti(doc, legenda), legenda), correzioni = legenda.correzioni || {}, titoli = legenda.titoli || {}, ordine = new Map((legenda.ordine || []).map((k, i) => [k, i]));
  for (const a of legenda.aggiunte || []) {
    // il gruppo è una fonte, oppure un titolo scritto da chi aggiunge la voce; una fonte spenta dà un gruppo con lo stesso titolo
    let g = gruppi.find(g => g.fonte === (a.gruppo || 'Altro'));
    if (!g) gruppi.push(g = { fonte: a.gruppo || 'Altro', titolo: LEG_FONTI[a.gruppo] ? LEG_FONTI[a.gruppo].titolo : a.gruppo || 'Altro', voci: [] });
    const base = docLucido(doc, legenda.lucido) || doc.lucidi[0];
    g.voci.push({ chiave: 'mano:' + a.id, fonte: g.fonte, mano: true, descrizione: a.descrizione, valore: a.valore || '', stile: { colore: a.colore || base.colore, tipoLinea: a.tipoLinea || 'continua', penna: a.penna || base.penna }, campione: legCampioneMano(doc, a) });
  }
  const posto = v => ordine.has(v.chiave) ? ordine.get(v.chiave) : ordine.size;   // le voci nuove vanno in fondo al gruppo
  for (const g of gruppi) {
    g.titolo = titoli[g.fonte] || g.titolo;
    g.voci = g.voci.map(v => { const c = correzioni[v.chiave] || {}; return { ...v, letta: v.descrizione, descrizione: c.descrizione || v.descrizione, nascosta: c.nascosta === true }; }).filter(v => nascoste || !v.nascosta).sort((a, b) => posto(a) - posto(b));
  }
  return nascoste ? gruppi : gruppi.filter(g => g.voci.length);
}
// legValori(legenda, voce) -> ['3', '12,50 m²', '8,00 m']: le colonne accese, vuote dove la voce non ha quel dato. Una voce a mano ha il testo che le si è dato.
function legValori(legenda, v) {
  const scritti = [['conteggio', String], ['superficie', x => misura(x) + ' m²'], ['lunghezza', x => misura(x) + ' m']].filter(([c]) => legenda[c]).map(([c, scrivi]) => v[c] === undefined ? '' : scrivi(v[c]));
  return v.valore ? [...scritti.slice(1).map(() => ''), v.valore] : scritti;
}

// ---------- disegno ----------
// legDisegno(doc, legenda) -> le primitive. Il conto è tutto in millimetri di carta, con l'origine in alto a sinistra; metti lo porta nel disegno.
function legDisegno(doc, o) {
  const mm = legMm(doc, 1), metti = (x, y) => [o.pos[0] + x * mm, o.pos[1] - y * mm], h = o.testo, casella = { l: o.campione, a: o.campione * 0.6 }, aria = h * 0.8, passo = h * 1.6, stacca = h * 1.2;
  const prim = [], scrivi = (testo, x, y, alto = h, all = 'sx') => prim.push({ p: 'testo', pos: metti(x, y), testo, h: alto * mm, angolo: 0, all });   // y: la linea di base
  const gruppi = legGruppi(doc, o), colonne = Math.max(1, Math.min(12, Math.round(o.colonne))), largo = o.larghezza, bordo = o.cornice ? h * 1.2 : 0, conTitoli = gruppi.length > 1 || gruppi.some(g => (o.titoli || {})[g.fonte]);
  // le colonne dei valori sono larghe quanto il valore più lungo; la descrizione ha ciò che resta, mai meno di un quarto della colonna
  const larghi = [];
  for (const v of gruppi.flatMap(g => g.voci)) legValori(o, v).forEach((t, i) => { larghi[i] = Math.max(larghi[i] || 0, legLargo(t, h)); });
  const xTesto = casella.l + stacca, valori = legSomma(larghi, l => l ? l + stacca : 0), perTesto = Math.max(largo / 4, largo - xTesto - valori);
  // pezzi che non si dividono: una voce, oppure il titolo di un gruppo con la sua prima voce
  const pezzi = gruppi.flatMap(g => g.voci.map((v, i) => {
    const righe = legRighe(v.descrizione, h, perTesto), corpo = Math.max(casella.a, h + (righe.length - 1) * passo), titolo = conTitoli && i === 0 ? legRighe(g.titolo, h * 1.2, largo) : [], testata = titolo.length ? titolo.length * passo * 1.2 + aria * 0.5 : 0;
    return { v, righe, corpo, titolo, stacco: titolo.length ? aria * 1.5 : 0, alto: testata + corpo + aria };
  }));
  // le colonne si riempiono fino alla minima altezza che le fa bastare
  const riempi = limite => { const col = [[]]; let y = 0; for (const p of pezzi) { const serve = p.alto + (y ? p.stacco : 0); if (y && y + serve > limite + 1e-9) { col.push([p]); y = p.alto; } else { col[col.length - 1].push(p); y += serve; } } return col; };
  const alta = col => col.reduce((y, p, i) => y + p.alto + (i ? p.stacco : 0), 0);
  let basso = 0, massimo = legSomma(pezzi, p => p.alto + p.stacco);
  for (let i = 0; colonne > 1 && i < 24; i++) { const m = (basso + massimo) / 2; if (riempi(m).length <= colonne) massimo = m; else basso = m; }
  const divise = pezzi.length ? riempi(massimo) : [], fra = h * 3, usate = Math.max(1, divise.length), tutta = usate * largo + (usate - 1) * fra;
  let testa = bordo;
  if (o.titolo) { for (const riga of legRighe(o.titolo, h * 1.5, tutta)) { scrivi(riga, bordo, testa + h * 1.5, h * 1.5); testa += h * 2.4; } testa += h * 0.9; }
  if (!pezzi.length) { scrivi('Nessuna voce nel disegno', bordo, testa + h); testa += h + aria; }
  divise.forEach((col, i) => {
    const x = bordo + i * (largo + fra);
    let y = testa;
    col.forEach((p, j) => {
      if (j) y += p.stacco;
      for (const riga of p.titolo) { scrivi(riga, x, y + h * 1.2, h * 1.2); y += passo * 1.2; }
      if (p.titolo.length) y += aria * 0.5;
      const mezzo = y + p.corpo / 2, a = metti(x, mezzo + casella.a / 2), b = metti(x + casella.l, mezzo - casella.a / 2), s = p.v.stile || {};
      for (const c of p.v.campione ? p.v.campione({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, doc) : []) {
        const conStile = { ...c };
        for (const campo of ['colore', 'penna', 'tipoLinea']) if (!c[campo] && s[campo]) conStile[campo] = s[campo];
        prim.push(conStile);
      }
      const prima = mezzo - ((p.righe.length - 1) * passo) / 2 + h / 2, scritti = legValori(o, p.v);
      p.righe.forEach((riga, k) => scrivi(riga, x + xTesto, prima + k * passo));
      let destra = x + largo;
      for (let k = larghi.length - 1; k >= 0; k--) if (larghi[k]) { if (scritti[k]) scrivi(scritti[k], destra, prima, h, 'dx'); destra -= larghi[k] + stacca; }
      y += p.corpo + aria;
    });
  });
  if (o.cornice) { const fondo = testa + Math.max(0, ...divise.map(alta)) - aria + bordo, l = tutta + bordo * 2; prim.unshift({ p: 'linea', chiusa: true, punti: [metti(0, 0), metti(l, 0), metti(l, fondo), metti(0, fondo)] }); }
  return prim;
}

const legFra = (v, minimo, massimo) => Math.min(massimo, Math.max(minimo, v));
tipoOggetto({
  nome: 'legenda', titolo: 'Legenda', plurale: 'Legende',
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, titolo: { tipo: 'testo', titolo: 'Titolo', predefinito: 'Legenda' }, colonne: { tipo: 'numero', titolo: 'Colonne', predefinito: 1 },
    larghezza: { tipo: 'numero', titolo: 'Larghezza (mm carta)', predefinito: 70 }, testo: { tipo: 'numero', titolo: 'Testi (mm carta)', predefinito: 2.5 }, campione: { tipo: 'numero', titolo: 'Campioni (mm carta)', predefinito: 10 },
    conteggio: { tipo: 'booleano', titolo: 'Conteggi', predefinito: false }, superficie: { tipo: 'booleano', titolo: 'Superfici', predefinito: false }, lunghezza: { tipo: 'booleano', titolo: 'Lunghezze', predefinito: false }, cornice: { tipo: 'booleano', titolo: 'Cornice', predefinito: false } },
  // misure impossibili, arrivate da un file o dalle proprietà, si riportano entro limiti che si possono disegnare
  primitive: (o, doc) => legDisegno(doc, { ...o, larghezza: legFra(o.larghezza, 10, 1000), testo: legFra(o.testo, 0.5, 50), campione: legFra(o.campione, 1, 200) }),
  agganci: o => [{ tipo: 'inserimento', p: o.pos }]
});
