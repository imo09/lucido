// SELEZIONE A RIQUADRI, FILTRO E PROPRIETÀ: la logica, senza pagina. Si prova con node (prove/selezione.test.mjs).
//   riq     i due riquadri di selezione: finestra (da sinistra a destra, solo ciò che sta tutto dentro) e interseca
//           (da destra a sinistra, tutto ciò che viene toccato), con i test geometrici per ogni primitiva
//   filtro  conteggio della selezione per tipo e per lucido, criteri (tipo, lucido, colore, lunghezza, raggio, scritta)
//   prop    le righe del pannello Proprietà per uno o più oggetti (con "vari" dove differiscono) e la scrittura dei valori
// I test lavorano sulle primitive (21-geometria.js): un tipo registrato da un altro modulo, con campi e primitive, funziona senza altro codice.

// ---------- riquadri ----------

// riqModo(da, a) -> 'finestra' se il secondo angolo sta a destra del primo, 'interseca' se sta a sinistra
const riqModo = (da, a) => (a[0] >= da[0] ? 'finestra' : 'interseca');

// riqPrimTocca(primitiva, riquadro) -> true se il segno della primitiva ha almeno un punto nel riquadro. Esatto anche per cerchi e archi.
// Un testo e una figura riempita valgono per tutta la loro area: un riquadro tracciato dentro un muro campito lo tocca.
function riqPrimTocca(prim, r) {
  if (!rqSiToccano(primIngombro(prim), r)) return false;
  const angoli = rqAngoli(r), lati = angoli.map((p, i) => [p, angoli[(i + 1) % 4]]);
  if (prim.p === 'cerchio') {
    // la circonferenza passa nel riquadro se il raggio sta fra la distanza minima e la massima del centro dal riquadro
    const vicino = [Math.max(r.x1, Math.min(prim.c[0], r.x2)), Math.max(r.y1, Math.min(prim.c[1], r.y2))];
    return pDist(prim.c, vicino) <= prim.r + EPS && Math.max(...angoli.map(p => pDist(prim.c, p))) >= prim.r - EPS;
  }
  if (prim.p === 'arco') {
    if (rqContienePunto(r, pPolare(prim.c, prim.r, prim.da)) || rqContienePunto(r, pPolare(prim.c, prim.r, prim.a))) return true;
    return lati.some(([a, b]) => cerchioSegmento(prim.c, prim.r, a, b).some(p => angoloNellArco(pAngolo(prim.c, p), prim.da, prim.a)));
  }
  if (primCurva(prim)) return primLati(prim).some(x => riqPrimTocca(x, r)) || (!!prim.riempi && disDentroPrim(prim, angoli[0]));
  const punti = primSpezzata(prim);
  if (!punti.length) return false;
  if (punti.length === 1) return rqContienePunto(r, punti[0]);
  for (let i = 0; i + 1 < punti.length; i++) if (segToccaRq(punti[i], punti[i + 1], r)) return true;
  return (prim.p === 'testo' || !!prim.riempi) && punti.length > 3 && poligonoContiene(punti, angoli[0]);
}
// riqOggettoDentro: l'oggetto sta tutto nel riquadro (finestra).   riqOggettoTocca: almeno un suo punto sta nel riquadro (interseca).
// Un oggetto senza primitive (un tipo che l'app non sa disegnare, un blocco vuoto) non si pesca mai: non si vede.
const riqOggettoDentro = (doc, o, r) => oggettoPrimitive(doc, o).length > 0 && rqContiene(r, oggettoIngombro(doc, o));
const riqOggettoTocca = (doc, o, r) => rqSiToccano(oggettoIngombro(doc, o), r) && oggettoPrimitive(doc, o).some(prim => riqPrimTocca(prim, r));

// riqPesca(doc, da, a, { modo, ancheBloccati }) -> { modo, riquadro, ids }: ciò che prende il riquadro fra due angoli, nell'ordine del disegno.
// Senza modo vale il verso: da sinistra a destra finestra, da destra a sinistra interseca. Saltano i lucidi nascosti e, salvo ancheBloccati, quelli bloccati.
function riqPesca(doc, da, a, { modo = null, ancheBloccati = false } = {}) {
  const scelto = modo === 'finestra' || modo === 'interseca' ? modo : riqModo(da, a), riquadro = rqDaPunti([da, a]);
  const prova = scelto === 'interseca' ? riqOggettoTocca : riqOggettoDentro;
  return { modo: scelto, riquadro, ids: indVicini(doc, riquadro).filter(o => lucidoUsabile(doc, o, ancheBloccati) && prova(doc, o, riquadro)).map(o => o.id) };
}
// riqApplica(selezione, ids, { maiusc, inComando }): come un riquadro cambia la selezione.
//   senza Maiusc, fuori da un comando    i pescati sostituiscono la selezione
//   mentre un comando chiede di selezionare   i pescati si aggiungono
//   con Maiusc    i pescati si aggiungono, e quelli che c'erano già si tolgono
function riqApplica(selezione, ids, { maiusc = false, inComando = false } = {}) {
  if (maiusc) selezione.inverti(ids); else if (inComando) selezione.aggiungi(ids); else selezione.solo(ids);
}

// ---------- filtro ----------

// filtroPlurale('cerchio') -> 'cerchi'. Vale per i titoli dei tipi, che sono nomi comuni; un tipo può dichiarare il suo con il campo plurale.
function filtroPlurale(parola) {
  const regole = [[/io$/, 'i'], [/([cg])o$/, '$1hi'], [/([cg])a$/, '$1he'], [/o$/, 'i'], [/a$/, 'e'], [/e$/, 'i']];
  for (const [fine, nuova] of regole) if (fine.test(parola)) return parola.replace(fine, nuova);
  return parola;
}
// filtroNome('linea', 3) -> 'linee': il nome di un tipo come si legge in un conteggio
function filtroNome(tipo, quanti = 1) {
  const def = TIPI[tipo], uno = (def && def.titolo ? def.titolo : tipo).toLowerCase();
  return quanti === 1 ? uno : def && def.plurale ? def.plurale : filtroPlurale(uno);
}
// filtroTipo('Cerchi') -> 'cerchio': il tipo da nome, titolo o plurale, senza badare alle maiuscole. null se non c'è.
function filtroTipo(parola) {
  const cercata = String(parola).trim().toLowerCase();
  return Object.keys(TIPI).find(t => t === cercata) || Object.keys(TIPI).find(t => filtroNome(t, 1) === cercata || filtroNome(t, 2) === cercata) || null;
}

// filtroConteggio(doc, ids) -> { totale, tipi: [{ tipo, nome, quanti }], lucidi: [{ id, nome, quanti }], colori: [{ nome, quanti }], testo }
//   testo: "12 linee, 3 cerchi, 2 testi". I colori sono quelli che valgono (dell'oggetto, altrimenti del lucido).
function filtroConteggio(doc, ids) {
  const tipi = new Map(), lucidi = new Map(), colori = new Map();
  let totale = 0;
  for (const id of ids) {
    const o = docOggetto(doc, id);
    if (!o) continue;
    totale++;
    tipi.set(o.tipo, (tipi.get(o.tipo) || 0) + 1);
    lucidi.set(o.lucido, (lucidi.get(o.lucido) || 0) + 1);
    const colore = oggettoStile(doc, o).colore;
    colori.set(colore, (colori.get(colore) || 0) + 1);
  }
  const voci = [...tipi].map(([tipo, quanti]) => ({ tipo, nome: filtroNome(tipo, quanti), quanti }));
  return { totale, tipi: voci, lucidi: [...lucidi].map(([id, quanti]) => ({ id, nome: (docLucido(doc, id) || { nome: id }).nome, quanti })),
    colori: [...colori].map(([nome, quanti]) => ({ nome, quanti })), testo: voci.map(v => v.quanti + ' ' + v.nome).join(', ') };
}

// filtroMisura(doc, oggetto, 'lunghezza' | 'raggio') -> il numero, o null se l'oggetto non ha quella misura.
//   lunghezza: la misura calcolata "Lunghezza" (linee, polilinee, archi, muri); per un cerchio la circonferenza
//   raggio: il campo raggio (cerchi e archi)
function filtroMisura(doc, o, quale) {
  const tipo = TIPI[o.tipo];
  if (!tipo) return null;
  if (quale === 'raggio') return Number.isFinite(o.raggio) && tipo.campi.raggio ? o.raggio : null;
  const misure = tipo.misure ? tipo.misure(o, doc) : [], trovata = misure.find(m => m.titolo === 'Lunghezza') || misure.find(m => m.titolo === 'Circonferenza');
  return trovata ? trovata.valore : null;
}
// filtroScritte(oggetto) -> i testi che l'oggetto porta: campi di tipo testo e nome del blocco
function filtroScritte(o) {
  const tipo = TIPI[o.tipo];
  return tipo ? Object.entries(tipo.campi).filter(([, campo]) => campo.tipo === 'testo' || campo.tipo === 'blocco').map(([chiave]) => String(o[chiave] ?? '')) : [];
}

// filtroCriteri(doc, grezzi) -> i criteri in ordine, oppure un errore detto a parole. grezzi viene da un comando o dal pannello:
//   tipo            'cerchio', oppure più tipi separati da virgola o in un elenco ('linea, polilinea'); valgono anche titoli e plurali
//   lucido          nome o id di un lucido, oppure un elenco
//   colore          un inchiostro: quello che vale per l'oggetto (suo, altrimenti del lucido)
//   lunghezzaOltre, lunghezzaSotto, raggioOltre, raggioSotto     confronti stretti, in metri
//   testo           la scritta che l'oggetto deve contenere, senza badare alle maiuscole
const FILTRO_MISURE = [['lunghezzaOltre', 'lunghezza', 1], ['lunghezzaSotto', 'lunghezza', -1], ['raggioOltre', 'raggio', 1], ['raggioSotto', 'raggio', -1]];
function filtroCriteri(doc, grezzi = {}) {
  const c = {}, elenco = v => (Array.isArray(v) ? v : String(v).split(',')).map(x => String(x).trim()).filter(Boolean);
  const dato = v => v !== undefined && v !== null && v !== '';
  if (dato(grezzi.tipo)) {
    c.tipi = elenco(grezzi.tipo).map(parola => { const t = filtroTipo(parola); if (!t) throw erroreUtente('Tipo sconosciuto: ' + parola + '. Tipi: ' + Object.keys(TIPI).join(', '), 'argomento'); return t; });
    if (!c.tipi.length) delete c.tipi;
  }
  if (dato(grezzi.lucido)) {
    c.lucidi = elenco(grezzi.lucido).map(nome => { const l = docLucido(doc, nome); if (!l) throw erroreUtente('Il lucido ' + nome + ' non esiste', 'argomento'); return l.id; });
    if (!c.lucidi.length) delete c.lucidi;
  }
  if (dato(grezzi.colore)) c.colore = String(grezzi.colore).toLowerCase();
  for (const [chiave] of FILTRO_MISURE) if (dato(grezzi[chiave])) {
    const n = typeof grezzi[chiave] === 'string' ? leggiMisura(grezzi[chiave]) : grezzi[chiave];
    if (!Number.isFinite(n) || n < 0) throw erroreUtente('Filtro: "' + chiave + '" vuole una misura, per esempio 0,10', 'argomento');
    c[chiave] = n;
  }
  if (dato(grezzi.testo)) c.testo = String(grezzi.testo).toLowerCase();
  return c;
}
const filtroVuoto = criteri => Object.keys(criteri).length === 0;

// filtroPassa(doc, oggetto, criteri) -> true se l'oggetto rispetta tutti i criteri. Chi non ha la misura chiesta non passa.
function filtroPassa(doc, o, c) {
  if (c.tipi && !c.tipi.includes(o.tipo)) return false;
  if (c.lucidi && !c.lucidi.includes(o.lucido)) return false;
  if (c.colore && String(oggettoStile(doc, o).colore).toLowerCase() !== c.colore) return false;
  for (const [chiave, quale, verso] of FILTRO_MISURE) if (c[chiave] !== undefined) {
    const v = filtroMisura(doc, o, quale);
    if (v === null || !(verso > 0 ? v > c[chiave] + EPS : v < c[chiave] - EPS)) return false;
  }
  if (c.testo !== undefined && !filtroScritte(o).some(s => s.toLowerCase().includes(c.testo))) return false;
  return true;
}
// filtroApplica(doc, ids, criteri) -> gli id che passano, nell'ordine dato
const filtroApplica = (doc, ids, criteri) => ids.filter(id => { const o = docOggetto(doc, id); return !!o && filtroPassa(doc, o, criteri); });

// filtroDescrivi(doc, criteri) -> "cerchi, lucido IMPIANTI, raggio sotto 0,10 m": i criteri a parole, per la storia dei comandi
function filtroDescrivi(doc, c) {
  const parti = [];
  if (c.tipi) parti.push(c.tipi.map(t => filtroNome(t, 2)).join(' e '));
  if (c.lucidi) parti.push((c.lucidi.length === 1 ? 'lucido ' : 'lucidi ') + c.lucidi.map(id => docLucido(doc, id).nome).join(', '));
  if (c.colore) parti.push('colore ' + c.colore);
  for (const [chiave, quale, verso] of FILTRO_MISURE) if (c[chiave] !== undefined) parti.push(quale + (verso > 0 ? ' oltre ' : ' sotto ') + misura(c[chiave]) + ' m');
  if (c.testo !== undefined) parti.push('scritta "' + c.testo + '"');
  return parti.join(', ');
}

// filtroScegli(doc, selezione, azione, criteri, base) -> { ids, trovati }: la selezione che ne esce, senza scriverla.
//   seleziona   cerca in tutto il disegno (lucidi visibili e non bloccati) e sostituisce la selezione
//   aggiungi    cerca in tutto il disegno e aggiunge alla selezione
//   tieni       della selezione restano solo gli oggetti che passano
//   escludi     dalla selezione escono gli oggetti che passano
// base: un elenco di id da usare al posto di tutto il disegno (seleziona, aggiungi) o della selezione (tieni, escludi).
const FILTRO_AZIONI = ['seleziona', 'aggiungi', 'tieni', 'escludi'];
function filtroScegli(doc, selezione, azione, criteri, base = null) {
  const cerca = azione === 'seleziona' || azione === 'aggiungi';
  const da = base || (cerca ? doc.oggetti.filter(o => lucidoUsabile(doc, o, false)).map(o => o.id) : selezione.elenco());
  if (!cerca && !da.length) throw erroreUtente('Nessun oggetto selezionato da filtrare', 'vuoto');
  if (!cerca && filtroVuoto(criteri)) throw erroreUtente('Filtro: manca un criterio (tipo, lucido, colore, lunghezza, raggio, testo)', 'argomento');
  const trovati = filtroApplica(doc, da, criteri);
  if (!trovati.length) throw erroreUtente('Nessun oggetto corrisponde al filtro' + (filtroVuoto(criteri) ? '' : ': ' + filtroDescrivi(doc, criteri)), 'vuoto');
  if (azione === 'seleziona' || azione === 'tieni') return { ids: trovati, trovati };
  if (azione === 'aggiungi') return { ids: [...new Set([...selezione.elenco(), ...trovati])], trovati };
  const via = new Set(trovati);
  return { ids: da.filter(id => !via.has(id)), trovati };
}

// filtroSimili(doc, ids, criterio) -> gli id degli oggetti simili ai campioni, campioni compresi, fra quelli dei lucidi visibili e non bloccati.
//   criterio: 'tipo-e-lucido' (stesso tipo sullo stesso lucido), 'tipo', 'lucido'. Con più campioni basta somigliare a uno.
const FILTRO_SIMILI = ['tipo-e-lucido', 'tipo', 'lucido'];
function filtroSimili(doc, ids, criterio = 'tipo-e-lucido') {
  const chiave = o => (criterio === 'lucido' ? '' : o.tipo) + '|' + (criterio === 'tipo' ? '' : o.lucido);
  const modelli = new Set(ids.map(id => docOggetto(doc, id)).filter(Boolean).map(chiave));
  return doc.oggetti.filter(o => modelli.has(chiave(o)) && (lucidoUsabile(doc, o, false) || ids.includes(o.id))).map(o => o.id);
}

// ---------- proprietà ----------

// propRighe(doc, oggetti) -> le righe del pannello Proprietà per uno o più oggetti:
//   { chiave, titolo, tipo, valori, valore, testo, vari, calcolata, modificabile }
// Con più oggetti restano le righe che tutti hanno, con lo stesso genere di dato; dove i valori differiscono testo è "vari" e vari è true.
// Le misure calcolate si mostrano per un oggetto solo; con più oggetti resta la somma delle lunghezze (riga "Lunghezze"), se tutti ne hanno una.
function propRighe(doc, oggetti) {
  if (!oggetti.length) return [];
  const tutte = oggetti.map(o => oggettoProprieta(doc, o)), uno = oggetti.length === 1;
  const righe = [];
  for (const riga of tutte[0]) {
    if (riga.calcolata) { if (uno) righe.push({ ...riga, vari: false, modificabile: false }); continue; }
    const altre = tutte.map(r => r.find(x => x.chiave === riga.chiave && x.tipo === riga.tipo && !x.calcolata));
    if (altre.some(x => !x)) continue;
    const vari = altre.some(x => x.testo !== riga.testo || JSON.stringify(x.valore) !== JSON.stringify(riga.valore));
    righe.push({ ...riga, valore: vari ? undefined : riga.valore, testo: vari ? 'vari' : riga.testo, vari, modificabile: riga.tipo !== 'punti' && !CAMPI_A_PARTE.includes(riga.tipo) });
  }
  if (!uno) {
    const lunghe = oggetti.map(o => filtroMisura(doc, o, 'lunghezza'));
    if (lunghe.every(v => v !== null)) {
      const somma = lunghe.reduce((a, b) => a + b, 0), posto = righe.findIndex(r => r.chiave === 'colore');
      righe.splice(posto < 0 ? righe.length : posto, 0, { chiave: 'misura-lunghezza-totale', titolo: 'Lunghezze', tipo: 'm', valore: somma, testo: misura(somma) + ' m', vari: false, calcolata: true, modificabile: false });
    }
  }
  return righe;
}

// propCampo(oggetto, parola) -> [chiave, campo] del dato chiamato così nel tipo dell'oggetto (per chiave o per titolo), o null
function propCampo(o, parola) {
  const tipo = TIPI[o.tipo], cercata = String(parola).trim().toLowerCase();
  if (!tipo) return null;
  return Object.entries(tipo.campi).find(([chiave]) => chiave.toLowerCase() === cercata) || Object.entries(tipo.campi).find(([, campo]) => (campo.titolo || '').toLowerCase() === cercata) || null;
}

// propValore(campo, grezzo, { attuale, doc, nome }) -> il valore pronto per il campo di un tipo, da un testo scritto all'italiana o da un dato JSON.
//   punto       "4,40;2", [4.4, 2], { x, y }; con @ davanti è relativo al valore di adesso: "@0;1" lo alza di un metro
//   punti       "0;0 4;0 4;3" oppure [[0, 0], [4, 0], [4, 3]]
//   verticale   come lunghezza; "nessuna" la toglie
//   lunghezza   "0,50", "50cm", 0.5        angolo: "45", "45°"        numero: "2,5"
//   booleano    sì, no, true, false       scelta: uno dei valori      rif: un id, oppure "nessuno"      blocco: il nome di un blocco del disegno
// Lancia un errore per chi usa l'app se il valore non va.
function propValore(campo, grezzo, { attuale = null, doc = null, nome = 'valore' } = {}) {
  const no = cosa => erroreUtente('"' + nome + '": ' + cosa, 'argomento'), testo = typeof grezzo === 'string' ? grezzo.trim() : null;
  const punto = (v, base) => {
    const p = typeof v === 'string' ? leggiPunto(v, base) : v && !Array.isArray(v) && typeof v === 'object' ? [v.x, v.y] : v;
    if (!ePunto(p)) throw no('serve un punto, per esempio 4,40;2');
    return [p[0], p[1]];
  };
  const numero = (v, leggi = leggiMisura) => { const n = typeof v === 'string' ? leggi(v) : v; if (!Number.isFinite(n)) throw no('serve un numero, per esempio 0,50'); return n; };
  switch (campo.tipo) {
    case 'punto': return punto(grezzo, attuale);
    case 'punti': {
      const elenco = testo !== null ? testo.split(/(?<!;)\s+/).filter(Boolean) : grezzo;
      if (!Array.isArray(elenco) || !elenco.length) throw no('servono dei punti, per esempio 0;0 4;0 4;3');
      return elenco.map(p => punto(typeof p === 'string' ? p.replace(/\s+/g, '') : p, null));
    }
    case 'lunghezza': { const n = numero(grezzo); if (!(n > 0)) throw no('serve una misura maggiore di zero'); return n; }
    case 'verticale': { if (grezzo === null || ['', 'nessuna', 'nessuno'].includes(String(grezzo).trim().toLowerCase())) return undefined; const n = numero(grezzo); if (!(campo.zero ? n >= 0 : n > 0)) throw no('serve una misura ' + (campo.zero ? 'da zero in su' : 'maggiore di zero')); return n; }
    case 'angolo': return numero(grezzo, leggiAngolo);
    case 'numero': return numero(grezzo);
    case 'testo': { if (typeof grezzo !== 'string' && typeof grezzo !== 'number') throw no('serve un testo'); return String(grezzo); }
    case 'booleano': {
      if (typeof grezzo === 'boolean') return grezzo;
      const parola = String(grezzo).trim().toLowerCase();
      if (['sì', 'si', 'true', 'vero'].includes(parola)) return true;
      if (['no', 'false', 'falso'].includes(parola)) return false;
      throw no('serve sì oppure no');
    }
    case 'scelta': { const trovato = campo.valori.find(v => String(v).toLowerCase() === String(grezzo).trim().toLowerCase()); if (trovato === undefined) throw no('i valori ammessi sono ' + campo.valori.join(', ')); return trovato; }
    case 'rif': {
      if (grezzo === null || ['', 'nessuno', 'null'].includes(String(grezzo).trim().toLowerCase())) return null;
      if (doc && !docOggetto(doc, String(grezzo).trim())) throw no('l\'oggetto ' + grezzo + ' non esiste');
      return String(grezzo).trim();
    }
    case 'blocco': { const scelto = String(grezzo).trim(); if (!scelto || (doc && !doc.blocchi[scelto])) throw no('il blocco ' + scelto + ' non esiste'); return scelto; }
  }
  throw no('questo dato non si cambia da qui');
}

// propCambia(doc, t, ids, { lucido, colore, tipoLinea, penna, campi }) -> { cambiati, bloccati, senza, cosa }
// Scrive con la transazione t. lucido è un id; colore e tipoLinea possono valere 'da-lucido' e penna 0: l'oggetto torna a prendere quel dato dal lucido.
// campi è { nome: valore grezzo }: ogni oggetto prende i dati che il suo tipo ha (per chiave o per titolo) e salta gli altri.
// Gli oggetti dei lucidi bloccati restano come sono e si contano; un valore che non va è un errore e non cambia nulla.
function propCambia(doc, t, ids, { lucido, colore, tipoLinea, penna, campi = {} } = {}) {
  const comuni = {}, cosa = new Set();
  if (lucido !== undefined) { comuni.lucido = lucido; cosa.add('lucido ' + (docLucido(doc, lucido) || { nome: lucido }).nome); }
  if (colore !== undefined) { comuni.colore = colore === 'da-lucido' ? undefined : colore; cosa.add('colore ' + (colore === 'da-lucido' ? 'da lucido' : colore)); }
  if (tipoLinea !== undefined) { comuni.tipoLinea = tipoLinea === 'da-lucido' ? undefined : tipoLinea; cosa.add('linea ' + (tipoLinea === 'da-lucido' ? 'da lucido' : tipoLinea)); }
  if (penna !== undefined) {
    if (!(penna >= 0)) throw erroreUtente('"penna": serve uno spessore in millimetri, oppure 0 per prenderlo dal lucido', 'argomento');
    comuni.penna = penna > 0 ? penna : undefined; cosa.add('penna ' + (penna > 0 ? misura(penna) + ' mm' : 'da lucido'));
  }
  const nomi = Object.keys(campi);
  if (!nomi.length && !Object.keys(comuni).length) throw erroreUtente('Proprietà: manca che cosa cambiare (lucido, colore, tipoLinea, penna, oppure campo e valore)', 'argomento');
  const cambiati = [], visti = new Set();
  let bloccati = 0, senza = 0;
  for (const id of ids) {
    const o = docOggetto(doc, id), l = o && docLucido(doc, o.lucido);
    if (!o) continue;
    if (!l || l.bloccato) { bloccati++; continue; }
    const nuovi = { ...comuni };
    for (const nome of nomi) {
      const trovato = propCampo(o, nome);
      if (!trovato) continue;
      if (trovato[0] === 'stile' && disEQuota(o)) { Object.assign(nuovi, disStileDato({ doc, t }, campi[nome])); visti.add('stile'); continue; }
      nuovi[trovato[0]] = propValore(trovato[1], campi[nome], { attuale: o[trovato[0]], doc, nome: trovato[0] });
      if (trovato[0] === 'altezza' && o.altezzaCarta) nuovi.altezzaCarta = undefined;   // un'altezza scritta in metri prende il posto di quella sulla carta
      visti.add(trovato[0]);
    }
    if (!Object.keys(nuovi).length) { senza++; continue; }
    t.cambia(id, nuovi);
    cambiati.push(id);
  }
  if (!cambiati.length && bloccati) throw erroreUtente('Nulla da cambiare: lucidi bloccati', 'bloccato');
  if (!cambiati.length) throw erroreUtente('Nessuno degli oggetti scelti ha il dato ' + nomi.join(', '), 'argomento');
  return { cambiati, bloccati, senza, cosa: [...visti, ...cosa] };
}
