// DOCUMENTO: la forma di un disegno, i tipi di oggetto e le domande che gli si possono fare. Nucleo, senza pagina.
// La forma è scritta per esteso in docs/contratti.md, sezione C. Qui si legge soltanto: il documento si cambia solo
// attraverso le operazioni di 23-transazioni.js, così ogni modifica finisce nel registro di annulla e ripeti.

const FORMATO_DOC = 'lucido';
const VERSIONE_DOC = 2;   // sale di uno quando cambia la forma del documento; docControlla converte le versioni di prima
// 2: tipi di linea, motivi e campi dei blocchi nuovi (37-libreria-segni.js). Un disegno della versione 1 è già valido così com'è.

// Inchiostri: i colori dei lucidi sono nomi, non valori. Il valore sta nei due temi (10-stile.css, ruoli --ink-nome),
// così ogni inchiostro si legge sul tavolo scuro e sul foglio chiaro, e la prova dei contrasti li misura tutti.
// "nero" è l'inchiostro di base: scuro sul chiaro, chiaro sullo scuro.
const INCHIOSTRI = ['nero', 'grigio', 'piombo', 'rosso', 'arancio', 'giallo', 'verde', 'acqua', 'azzurro', 'blu', 'magenta', 'marrone'];
const TIPI_LINEA = ['continua', 'tratteggiata', 'puntinata', 'tratto-punto'];
const PENNE = [0.05, 0.09, 0.13, 0.18, 0.25, 0.35, 0.5, 0.7, 1];   // spessori in millimetri sulla carta

// I lucidi con cui nasce un disegno nuovo: quelli di una pianta. [nome, inchiostro, penna, tipo di linea]
const LUCIDI_DI_PARTENZA = [['0', 'nero', 0.25], ['MURI', 'nero', 0.5], ['MURI-TRAMEZZI', 'nero', 0.35], ['APERTURE', 'azzurro', 0.25],
  ['QUOTE', 'acqua', 0.18], ['ARREDI', 'piombo', 0.18], ['IMPIANTI', 'verde', 0.18], ['TESTI', 'grigio', 0.25], ['REVISIONE', 'rosso', 0.35]];

const idCasuale = (prefisso = '') => prefisso + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const copia = valore => JSON.parse(JSON.stringify(valore));   // il documento è fatto solo di dati: si copia così, anche fuori dal browser

// ---------- tipi di oggetto ----------
// tipoOggetto({ nome, titolo, campi, primitive, misure, agganci, dopoSpecchio }) registra un tipo. Chi aggiunge un tipo lo fa dal
// proprio file: resa a schermo, ingombro, selezione, proprietà, sposta e ruota funzionano da subito, perché lavorano su campi e primitive.
//   campi         { chiave: { tipo, titolo, predefinito, valori } }   tipo: punto | punti | lunghezza | angolo | numero | testo |
//                 booleano | scelta (con valori) | rif (id di un altro oggetto) | blocco (nome di un blocco) | archi (un numero per ogni punto) |
//                 isole ([{ punti, archi }]) | legami ({ nome: [id di altri oggetti] }: chi segue, C2). Senza predefinito il campo è dovuto,
//                 salvo facoltativo: true (può mancare o valere null). verticale: una misura in altezza, che Scala non moltiplica (zero: true, anche 0).
//   primitive     (oggetto, doc) -> elenco di primitive (21-geometria.js)
//   misure        (oggetto, doc) -> [{ titolo, valore, unita: 'm' | 'm²' | '°' }]   valori calcolati, per Proprietà e assistente
//   agganci       (oggetto, doc) -> [{ tipo: 'estremo' | 'medio' | 'centro' | 'quadrante' | 'inserimento', p }]
//   dopoSpecchio  (oggetto) -> campi da correggere dopo uno specchio (per l'arco: gli estremi si scambiano)
//   dipende       da che cosa dipendono le primitive, oltre che dall'oggetto: un elenco (o una funzione (oggetto, doc) che lo dà) di
//                 'scala' | 'blocchi' | 'lucidi' | 'muri' | 'modello' | 'sezioni'. [] = da nient'altro. Se manca: da tutto il disegno, e si rifanno a ogni passo
//   tocca         'muri', 'modello' o 'arredi' se un cambiamento di un oggetto di questo tipo si vede anche in altri oggetti (chi ha 'muri' fra le dipendenze)
const TIPI = {};
function tipoOggetto(def) {
  if (!def.nome || !def.campi || typeof def.primitive !== 'function') throw new Error('tipoOggetto: servono nome, campi e primitive');
  TIPI[def.nome] = def;
  return def;
}

const CONTROLLI_CAMPO = {
  punto: ePunto,
  punti: v => Array.isArray(v) && v.length > 0 && v.every(ePunto),
  archi: v => Array.isArray(v) && v.every(Number.isFinite),
  legami: v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(x => Array.isArray(x) && x.every(id => typeof id === 'string')),
  isole: v => Array.isArray(v) && v.every(x => x && Array.isArray(x.punti) && x.punti.length > 1 && x.punti.every(ePunto) && (x.archi === undefined || (Array.isArray(x.archi) && x.archi.every(Number.isFinite)))),
  lunghezza: v => Number.isFinite(v) && v > 0,
  verticale: (v, campo) => Number.isFinite(v) && (campo.zero ? v >= 0 : v > 0),
  angolo: Number.isFinite,
  numero: Number.isFinite,
  testo: v => typeof v === 'string',
  booleano: v => typeof v === 'boolean',
  scelta: (v, campo) => campo.valori.includes(v),
  rif: v => v === null || typeof v === 'string',
  blocco: v => typeof v === 'string' && v !== '',
  tipologia: v => typeof v === 'string' && v !== ''
};

// oggettoControlla(oggetto) -> lo stesso oggetto, con i campi mancanti messi al predefinito. Lancia un errore che dice quale campo non va.
// Un tipo che l'app non conosce passa così com'è: resta nel documento, non si disegna e non si perde.
function oggettoControlla(o) {
  if (!o || typeof o !== 'object' || typeof o.tipo !== 'string') throw new Error('oggetto senza tipo');
  const tipo = TIPI[o.tipo];
  if (!tipo) return o;
  const pronto = { ...o };
  for (const [chiave, campo] of Object.entries(tipo.campi)) {
    if (campo.facoltativo && (pronto[chiave] === undefined || pronto[chiave] === null)) continue;
    if (pronto[chiave] === undefined && campo.predefinito !== undefined) pronto[chiave] = copia(campo.predefinito);
    if (!CONTROLLI_CAMPO[campo.tipo](pronto[chiave], campo)) throw new Error(`${o.tipo}: "${chiave}" manca o non è valido`);
  }
  if (pronto.colore != null && !INCHIOSTRI.includes(pronto.colore) && !/^#[0-9a-f]{6}$/i.test(pronto.colore)) throw new Error(`${o.tipo}: colore non valido`);
  if (pronto.tipoLinea != null && !TIPI_LINEA.includes(pronto.tipoLinea)) throw new Error(`${o.tipo}: tipo di linea non valido`);
  return pronto;
}

tipoOggetto({
  nome: 'linea', titolo: 'Linea',
  campi: { da: { tipo: 'punto', titolo: 'Da' }, a: { tipo: 'punto', titolo: 'A' } },
  dipende: [], primitive: o => [{ p: 'linea', punti: [o.da, o.a] }],
  misure: o => [{ titolo: 'Lunghezza', valore: pDist(o.da, o.a), unita: 'm' }, { titolo: 'Angolo', valore: pAngolo(o.da, o.a), unita: '°' }],
  agganci: o => [{ tipo: 'estremo', p: o.da }, { tipo: 'estremo', p: o.a }, { tipo: 'medio', p: pMedio(o.da, o.a) }]
});

tipoOggetto({
  nome: 'polilinea', titolo: 'Polilinea',
  campi: { punti: { tipo: 'punti', titolo: 'Punti' }, archi: { tipo: 'archi', titolo: 'Archi', facoltativo: true }, chiusa: { tipo: 'booleano', titolo: 'Chiusa', predefinito: false } },
  dipende: [], primitive: o => [{ p: 'linea', punti: o.punti, chiusa: o.chiusa, ...(disArchi(o.punti, o.archi) ? { archi: o.archi } : {}) }],
  misure: o => {   // lati curvi compresi: 21-geometria-archi.js
    const giro = disGiro(o.punti, o.archi, o.chiusa);
    return [{ titolo: 'Lunghezza', valore: disLungo(giro), unita: 'm' }, ...(o.chiusa ? [{ titolo: 'Area', valore: Math.abs(disAreaGiro(giro)), unita: 'm²' }] : [])];
  },
  agganci: o => {
    const giro = disGiro(o.punti, o.archi, o.chiusa);
    return [...o.punti.map(p => ({ tipo: 'estremo', p })), ...giro.archi.map((_, i) => ({ tipo: 'medio', p: disPuntoLato(giro, i, 0.5) })),
      ...disLati(giro).filter(x => x.p === 'arco').map(x => ({ tipo: 'centro', p: x.c }))];
  }
});

tipoOggetto({
  nome: 'cerchio', titolo: 'Cerchio',
  campi: { centro: { tipo: 'punto', titolo: 'Centro' }, raggio: { tipo: 'lunghezza', titolo: 'Raggio' } },
  dipende: [], primitive: o => [{ p: 'cerchio', c: o.centro, r: o.raggio }],
  misure: o => [{ titolo: 'Diametro', valore: o.raggio * 2, unita: 'm' }, { titolo: 'Circonferenza', valore: 2 * Math.PI * o.raggio, unita: 'm' }, { titolo: 'Area', valore: Math.PI * o.raggio ** 2, unita: 'm²' }],
  agganci: o => [{ tipo: 'centro', p: o.centro }, ...[0, 90, 180, 270].map(a => ({ tipo: 'quadrante', p: pPolare(o.centro, o.raggio, a) }))]
});

tipoOggetto({
  nome: 'arco', titolo: 'Arco',
  campi: { centro: { tipo: 'punto', titolo: 'Centro' }, raggio: { tipo: 'lunghezza', titolo: 'Raggio' }, da: { tipo: 'angolo', titolo: 'Angolo iniziale' }, a: { tipo: 'angolo', titolo: 'Angolo finale' } },
  dipende: [], primitive: o => [{ p: 'arco', c: o.centro, r: o.raggio, da: o.da, a: o.a }],
  misure: o => [{ titolo: 'Lunghezza', valore: o.raggio * arcoAmpiezza(o.da, o.a) * Math.PI / 180, unita: 'm' }, { titolo: 'Ampiezza', valore: arcoAmpiezza(o.da, o.a), unita: '°' }],
  agganci: o => [{ tipo: 'centro', p: o.centro }, { tipo: 'estremo', p: pPolare(o.centro, o.raggio, o.da) }, { tipo: 'estremo', p: pPolare(o.centro, o.raggio, o.a) },
    { tipo: 'medio', p: pPolare(o.centro, o.raggio, o.da + arcoAmpiezza(o.da, o.a) / 2) }],
  dopoSpecchio: o => ({ da: o.a, a: o.da })   // l'arco resta antiorario: gli estremi si scambiano
});

// Altezza sulla carta (testi e quote): "altezzaCarta", facoltativa, in millimetri di carta. Se c'è, vale lei e "altezza" (in metri nel disegno)
// resta di riserva: l'altezza vera si ricava dalla scala di chi guarda, quella del disegno nel Modello, quella della finestra in una tavola.
// altezzaVera({ altezzaCarta: 2 }, { scala: 50 }) -> 0.1     altezzaVera({ altezza: 0.2 }, doc) -> 0.2
const CAMPO_CARTA = { tipo: 'numero', titolo: 'Sulla carta, mm', facoltativo: true };
// "riga", facoltativa: di quante volte la sua altezza il testo sta sotto "pos" (negativa: sopra). Due testi con la stessa pos restano uno sotto
// l'altro a ogni scala. testoPosto(o, doc) -> dove comincia davvero.
const testoPosto = (o, doc) => (o.riga ? pPolare(o.pos, -o.riga * altezzaVera(o, doc), (o.angolo || 0) + 90) : o.pos);
// Una quota con uno stile (32-disegno-quote-stili.js) e senza un'altezza sua prende quella dello stile.
const altezzaVera = (o, doc) => {
  const stile = !(o.altezzaCarta > 0) && o.stile && doc ? disStileDi(doc, o.stile) : null, carta = stile ? stile.altezzaCarta : o.altezzaCarta;
  return carta > 0 ? carta * (doc && doc.scala > 0 ? doc.scala : 100) / 1000 : o.altezza;
};

tipoOggetto({
  nome: 'testo', titolo: 'Testo',
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, testo: { tipo: 'testo', titolo: 'Testo' }, altezza: { tipo: 'lunghezza', titolo: 'Altezza', predefinito: 0.2 }, altezzaCarta: CAMPO_CARTA, riga: { tipo: 'numero', titolo: 'Righe sotto il punto', facoltativo: true },
    angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 }, all: { tipo: 'scelta', titolo: 'Allineamento', valori: ['sx', 'centro', 'dx'], predefinito: 'sx' } },
  dipende: ['scala'], primitive: (o, doc) => [{ p: 'testo', pos: testoPosto(o, doc), testo: o.testo, h: altezzaVera(o, doc), angolo: o.angolo, all: o.all }],
  agganci: o => [{ tipo: 'inserimento', p: o.pos }],
  dopoSpecchio: o => ({ angolo: aNorma(o.angolo + 180), all: { sx: 'dx', dx: 'sx', centro: 'centro' }[o.all] })   // il testo resta leggibile
});

// Inserimento di un blocco: gli oggetti del blocco, messi in un punto, ruotati e scalati. Un blocco che ne contiene altri si apre fino a 8 livelli.
tipoOggetto({
  nome: 'inserimento', titolo: 'Blocco',
  campi: { blocco: { tipo: 'blocco', titolo: 'Blocco' }, pos: { tipo: 'punto', titolo: 'Posizione' }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 }, scala: { tipo: 'lunghezza', titolo: 'Scala', predefinito: 1 } },
  dipende: (o, doc) => docDipendeBlocco(doc, o.blocco),
  primitive: (o, doc, livello = 0) => {
    const blocco = doc.blocchi[o.blocco];
    if (!blocco || livello > 8) return [];
    const base = blocco.base || [0, 0], m = matComponi(matTrasla(-base[0], -base[1]), matScala(o.scala), matRuota(o.angolo), matTrasla(o.pos[0], o.pos[1]));
    return blocco.oggetti.flatMap(dentro => { const messo = oggettoTrasformato(doc, dentro, m), tipo = TIPI[messo.tipo]; return tipo ? tipo.primitive(messo, doc, livello + 1) : []; });
  },
  agganci: o => [{ tipo: 'inserimento', p: o.pos }]
});

// ---------- sottofondi ----------
// Un sottofondo è un riferimento esterno messo SOTTO il modello: un altro disegno (xref), un'immagine, una pagina di PDF.
// Non sta fra gli oggetti: sta in doc.sottofondi, si disegna prima di tutto il resto e non entra nella selezione degli oggetti.
// Serve da base da ricalcare, a mano o con l'assistente. Il contenuto non sta nel documento: sta negli allegati dell'archivio
// (31-magazzino.js) oppure è un altro disegno dell'archivio.
const GENERI_SOTTOFONDO = ['disegno', 'immagine', 'pdf'];
// sottofondoControlla(voce) -> la voce completa; lancia un errore se non va
function sottofondoControlla(s) {
  if (!s || !GENERI_SOTTOFONDO.includes(s.genere)) throw new Error('sottofondo: genere non valido');
  const v = { nome: '', pos: [0, 0], scala: 1, angolo: 0, opacita: 0.5, visibile: true, bloccato: true, ritaglio: null, allegato: null, disegno: null, pagina: 1, larghezza: 0, altezza: 0, ...s };
  if (typeof v.id !== 'string' || !v.id) throw new Error('sottofondo senza id');
  if (!ePunto(v.pos) || !(v.scala > 0) || !Number.isFinite(v.angolo) || !(v.opacita >= 0 && v.opacita <= 1)) throw new Error('sottofondo: posizione, scala, angolo od opacità non validi');
  if (v.ritaglio !== null && !(Array.isArray(v.ritaglio) && v.ritaglio.length >= 3 && v.ritaglio.every(ePunto))) throw new Error('sottofondo: ritaglio non valido');
  if (v.allegato === null && v.disegno === null) throw new Error('sottofondo: serve un allegato o un disegno');
  return v;
}
// sottofondoMatrice(s) -> la matrice che porta dalle misure proprie del contenuto (metri, origine in basso a sinistra) al disegno
const sottofondoMatrice = s => matComponi(matScala(s.scala), matRuota(s.angolo), matTrasla(s.pos[0], s.pos[1]));
// sottofondoAngoli(s) -> i quattro angoli del contenuto nel disegno (larghezza e altezza sono le sue misure a scala 1, in metri)
const sottofondoAngoli = s => [[0, 0], [s.larghezza, 0], [s.larghezza, s.altezza], [0, s.altezza]].map(p => matPunto(sottofondoMatrice(s), p));

// ---------- blocchi ----------
// bloccoControlla(blocco) -> lo stesso blocco, con gli oggetti di ogni livello di dettaglio completi (docs/contratti.md, C1 punto 6)
function bloccoControlla(b) {
  const pronto = { ...b, oggetti: b.oggetti.map(oggettoControlla) };
  if (b.dettagli && typeof b.dettagli === 'object') pronto.dettagli = Object.fromEntries(Object.entries(b.dettagli).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.map(oggettoControlla)]));
  return pronto;
}

// ---------- documento ----------

// docNuovo('Pianta piano primo') -> un disegno vuoto, con i lucidi di partenza e il lucido "0" corrente
function docNuovo(nome = 'Disegno') {
  const lucidi = LUCIDI_DI_PARTENZA.map(([n, colore, penna], i) => ({ id: 'l' + (i + 1), nome: n, colore, tipoLinea: 'continua', penna, visibile: true, bloccato: false }));
  return { formato: FORMATO_DOC, versione: VERSIONE_DOC, id: idCasuale('d'), nome, creato: Date.now(), modificato: Date.now(), unita: 'm', scala: 100,
    lucidi, corrente: 'l1', oggetti: [], sottofondi: [], blocchi: {}, tavole: [], vista: null, prossimo: lucidi.length + 1 };
}

// docControlla(dati) -> il documento completo e in ordine. Lancia un errore se non è un disegno che l'app può usare;
// l'errore ha piuNuovo = true quando il file viene da una versione più nuova. Ciò che non conosce (un campo in più, un tipo
// di oggetto di un modulo che qui manca) lo conserva.
function docControlla(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || (d.formato !== undefined && d.formato !== FORMATO_DOC) || !Array.isArray(d.oggetti)) throw new Error('non è un disegno di {{NOME}}');
  if (d.versione > VERSIONE_DOC) throw Object.assign(new Error('disegno scritto da una versione più nuova'), { piuNuovo: true });
  const base = docNuovo(typeof d.nome === 'string' && d.nome.trim() ? d.nome.trim() : 'Disegno');
  const doc = { ...base, ...d, formato: FORMATO_DOC, versione: VERSIONE_DOC, nome: base.nome, id: typeof d.id === 'string' && d.id ? d.id : base.id };
  doc.lucidi = (Array.isArray(d.lucidi) && d.lucidi.length ? d.lucidi : base.lucidi).map((l, i) => {
    if (!l || typeof l.nome !== 'string' || !l.nome) throw new Error('lucido senza nome');
    return { tipoLinea: 'continua', penna: 0.25, ...l, id: typeof l.id === 'string' && l.id ? l.id : 'l' + (i + 1), colore: l.colore || 'nero', visibile: l.visibile !== false, bloccato: l.bloccato === true };
  });
  const lucidi = new Set(doc.lucidi.map(l => l.id));
  if (lucidi.size !== doc.lucidi.length) throw new Error('due lucidi con lo stesso id');
  if (!lucidi.has(doc.corrente)) doc.corrente = doc.lucidi[0].id;
  const visti = new Set();
  doc.oggetti = d.oggetti.map(o => {
    const pronto = oggettoControlla(o);
    if (typeof pronto.id !== 'string' || !pronto.id || visti.has(pronto.id)) throw new Error('oggetto senza id, o con un id doppio');
    visti.add(pronto.id);
    if (!lucidi.has(pronto.lucido)) throw new Error('oggetto ' + pronto.id + ' su un lucido che non esiste');
    return pronto;
  });
  doc.blocchi = {};
  for (const [nome, b] of Object.entries(d.blocchi && typeof d.blocchi === 'object' ? d.blocchi : {})) {
    if (!b || !Array.isArray(b.oggetti)) throw new Error('blocco ' + nome + ' non valido');
    doc.blocchi[nome] = bloccoControlla({ ...b, nome, base: ePunto(b.base) ? b.base : [0, 0] });
  }
  if (d.texture !== undefined) texDocControlla(doc);
  if (d.tipologie !== undefined) tplDocControlla(doc);
  if (d.piani !== undefined) mdlDocControlla(doc);
  doc.tavole = (Array.isArray(d.tavole) ? d.tavole : []).filter(t => t && typeof t.id === 'string' && typeof t.nome === 'string').map(tavControlla);
  tavControllaDati(doc);
  doc.sottofondi = (Array.isArray(d.sottofondi) ? d.sottofondi : []).map(sottofondoControlla);
  for (const s of doc.sottofondi) if (!lucidi.has(s.lucido)) throw new Error('sottofondo ' + s.id + ' su un lucido che non esiste');
  if (!Number.isFinite(doc.scala) || doc.scala <= 0) doc.scala = 100;
  // il contatore degli id sta sempre oltre il più alto in uso: un id non si ripete mai, nemmeno dopo un annulla
  const numeri = [...doc.oggetti, ...doc.lucidi, ...doc.tavole, ...doc.sottofondi, ...(doc.tipologie || []), ...(doc.piani || [])].map(v => Number((/(\d+)$/.exec(v.id) || [0, 0])[1]));
  doc.prossimo = Math.max(Number.isFinite(d.prossimo) ? d.prossimo : 1, ...numeri.map(n => n + 1), 1);
  return doc;
}

// Che cosa è cambiato, e quando. Ogni operazione alza la revisione del documento (23-transazioni.js) e i contatori di ciò che tocca: chi tiene
// dei conti in memoria rifà solo quelli che dipendono da ciò che è cambiato. Lo stato di un documento:
//   rev         la revisione: sale a ogni operazione
//   volte       { scala, blocchi, lucidi, muri, modello, arredi, sezioni, stili (di quota), texture }: quante volte è cambiata ognuna di queste cose
//   voci        id -> { o, n }: l'oggetto e il suo posto nell'ordine di disegno (n cresce, con salti). Si costruisce quando serve
//   giornale    gli id toccati, in fila: da qui l'indice delle posizioni (22-indice.js) sa che cosa rifare. epoca: sale quando ricomincia
const NESSUNO = [], STATI_DOC = new WeakMap(), CONTI = new WeakMap();
function docStato(doc) {
  let s = STATI_DOC.get(doc);
  const elenco = doc.oggetti || NESSUNO;
  if (!s) STATI_DOC.set(doc, s = { rev: 0, volte: { scala: 0, blocchi: 0, lucidi: 0, muri: 0, modello: 0, arredi: 0, sezioni: 0, stili: 0, texture: 0 }, elenco, quanti: elenco.length, voci: null, giornale: [], epoca: 0, daBlocchi: null });
  else if (s.elenco !== elenco || s.quanti !== elenco.length) docStatoNuovo(s, doc);   // l'elenco è cambiato senza passare da un'operazione
  return s;
}
function docStatoNuovo(s, doc) {
  s.rev++; s.epoca++; s.voci = null; s.giornale = []; s.elenco = doc.oggetti || NESSUNO; s.quanti = s.elenco.length;
  for (const k in s.volte) s.volte[k]++;
}
const docRevisione = doc => docStato(doc).rev;
// docVolte(doc, 'muri') -> un numero che cambia solo quando cambia quella cosa
const docVolte = (doc, cosa) => docStato(doc).volte[cosa];
// docToccato(doc, operazione, oggetto): la chiama opApplica, dopo; oggetto è quello nuovo, o quello tolto. Senza operazione vale come "è cambiato tutto".
function docToccato(doc, op, o) {
  const s = STATI_DOC.get(doc);
  if (!s) return void (docStato(doc).rev = 1);
  if (!op || s.elenco !== doc.oggetti) return docStatoNuovo(s, doc);
  s.rev++;
  if (op.su === 'lucidi' || op.su === 'blocchi') { s.volte[op.su]++; return; }
  if (op.su === 'doc') { if ('scala' in op.campi) s.volte.scala++; if ('stiliQuota' in op.campi) s.volte.stili++; if ('texture' in op.campi) s.volte.texture++; if ('tipologie' in op.campi) s.volte.muri++; if ('piani' in op.campi) s.volte.modello++; return; }
  if (op.su !== 'oggetti') return;
  s.quanti = doc.oggetti.length;
  if (s.voci) { if (op.fa === 'aggiungi') docMetti(s, o, op.indice); else if (op.fa === 'togli') s.voci.delete(o.id); else s.voci.get(o.id).o = o; }
  if (TIPI[o.tipo] && TIPI[o.tipo].tocca) s.volte[TIPI[o.tipo].tocca]++;
  s.giornale.push(o.id);
  if (s.giornale.length > Math.max(2000, s.quanti / 2)) { s.giornale = []; s.epoca++; }
}
function docVoci(s) { if (!s.voci) s.voci = new Map(s.elenco.map((o, i) => [o.id, { o, n: i }])); return s.voci; }
// un oggetto messo fra altri due prende un numero a metà fra i loro; quando non c'è più spazio si rinumera tutto
function docMetti(s, o, indice) {
  const i = indice === undefined ? s.quanti - 1 : Math.min(indice, s.quanti - 1), vicino = j => { const v = s.elenco[j] && s.voci.get(s.elenco[j].id); return v ? v.n : null; };
  const sotto = vicino(i - 1), sopra = i + 1 < s.quanti ? vicino(i + 1) : null, n = sotto === null ? (sopra === null ? 0 : sopra - 1) : sopra === null ? sotto + 1 : (sotto + sopra) / 2;
  s.voci.set(o.id, { o, n });
  if (n === sotto || n === sopra) s.elenco.forEach((x, k) => { s.voci.get(x.id).n = k; });
}
// docPosto(doc, 'o12') -> il suo posto in doc.oggetti, o -1
function docPosto(doc, id) {
  const s = docStato(doc), voce = docVoci(s).get(id);
  if (!voce) return -1;
  let giu = 0, su = s.quanti - 1;
  while (giu <= su) { const m = (giu + su) >> 1, qui = s.voci.get(s.elenco[m].id); if (qui === voce) return m; if (!qui || qui.n === voce.n) break; if (qui.n < voce.n) giu = m + 1; else su = m - 1; }
  return s.elenco.findIndex(o => o.id === id);
}

// docOggetto(doc, 'o12') -> l'oggetto, o undefined
function docOggetto(doc, id) { const voce = docVoci(docStato(doc)).get(id); return voce && voce.o; }
// docCopia(doc) -> un documento a parte con gli stessi oggetti: basta perché una voce non si modifica mai sul posto (opApplica)
const docCopia = doc => Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v && typeof v === 'object' ? { ...v } : v]));
// docVisto(doc, campi, visto) -> lo stesso disegno guardato in un altro modo ({ scala, lucidi }), da sola lettura: segue le revisioni del primo.
// Con "visto" si aggiorna quello già dato, che così tiene i suoi conti.
function docVisto(doc, campi, visto = {}) { STATI_DOC.set(visto, docStato(doc)); for (const k in visto) if (!(k in doc)) delete visto[k]; return Object.assign(visto, doc, campi); }
// docDipendeBlocco(doc, 'PORTA-80') -> da che cosa dipende il disegno di un inserimento: i blocchi, la scala (il dettaglio) e ciò da cui dipendono gli oggetti
// che il blocco contiene. null (tutto il disegno) se uno di loro dipende da tutto, come una legenda.
function docDipendeBlocco(doc, nome, livello = 0) {
  const s = docStato(doc);
  if (!s.daBlocchi || s.daBlocchi.volte !== s.volte.blocchi) s.daBlocchi = { volte: s.volte.blocchi, per: new Map() };
  const per = s.daBlocchi.per;
  if (per.has(nome)) return per.get(nome);
  const suoi = new Set(['scala', 'blocchi']), b = doc.blocchi && doc.blocchi[nome];
  let tutto = livello > 8;
  if (b && !tutto) for (const o of [...b.oggetti, ...Object.values(b.dettagli || {}).flat()]) {
    const tipo = o && TIPI[o.tipo];
    if (!tipo) continue;
    const d = o.tipo === 'inserimento' ? docDipendeBlocco(doc, o.blocco, livello + 1) : typeof tipo.dipende === 'function' ? tipo.dipende(o, doc) : tipo.dipende;
    if (d) for (const x of d) suoi.add(x); else tutto = true;
  }
  const esito = tutto ? null : [...suoi];
  if (livello === 0 || esito) per.set(nome, esito);
  return esito;
}
// docLucido(doc, 'l2') oppure docLucido(doc, 'MURI') -> il lucido, per id o per nome (senza badare a maiuscole e minuscole)
function docLucido(doc, idONome) {
  const cercato = String(idONome).toLowerCase();
  return doc.lucidi.find(l => l.id === idONome) || doc.lucidi.find(l => l.nome.toLowerCase() === cercato);
}
const docIdNuovo = (doc, prefisso = 'o') => prefisso + (doc.prossimo++);

// ---------- domande a un oggetto ----------

// oggettoConto(doc, oggetto) -> { chiave, prim, rq }: primitive e ingombro. Si calcolano una volta e si rifanno solo quando cambia ciò da cui dipendono
// (campo "dipende" del tipo). Il conto è di ogni documento: lo stesso oggetto visto da una finestra a un'altra scala (35-tavole.js) ha il suo.
function oggettoConto(doc, o) {
  let conti = CONTI.get(doc);
  if (!conti) CONTI.set(doc, conti = new WeakMap());
  const s = docStato(doc), tipo = TIPI[o.tipo], dipende = tipo && (typeof tipo.dipende === 'function' ? tipo.dipende(o, doc) : tipo.dipende);
  let chiave = 0;
  // un elenco di dipendenze può cambiare solo con i blocchi: il loro peso tiene distinte due somme fatte su elenchi diversi
  if (!dipende) chiave = -1 - s.rev; else for (const cosa of dipende) chiave += cosa === 'blocchi' ? s.volte.blocchi * 67108864 : s.volte[cosa];
  const fatto = conti.get(o);
  if (fatto && fatto.chiave === chiave) return fatto;
  const prim = tipo ? tipo.primitive(o, doc) : [], conto = { chiave, prim, rq: prim.reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto()) };
  conti.set(o, conto);
  return conto;
}
// oggettoPrimitive(doc, oggetto) -> le sue primitive.   oggettoIngombro(doc, oggetto) -> il riquadro che lo contiene (vuoto se il tipo non si sa disegnare)
const oggettoPrimitive = (doc, o) => oggettoConto(doc, o).prim;
const oggettoIngombro = (doc, o) => oggettoConto(doc, o).rq;
// oggettoDistanza(doc, oggetto, punto) -> quanto dista il punto dal segno dell'oggetto
const oggettoDistanza = (doc, o, p) => oggettoPrimitive(doc, o).reduce((d, prim) => Math.min(d, primDistanza(prim, p)), Infinity);
// oggettoDentro: tutto nel riquadro (selezione a finestra).   oggettoTocca: almeno un punto nel riquadro (selezione a interseca).
const oggettoDentro = (doc, o, rq) => { const prim = oggettoPrimitive(doc, o); return prim.length > 0 && rqContiene(rq, oggettoIngombro(doc, o)); };
const oggettoTocca = (doc, o, rq) => rqSiToccano(oggettoIngombro(doc, o), rq) && oggettoPrimitive(doc, o).some(prim => primTocca(prim, rq));

// oggettoStile(doc, oggetto) -> { colore, tipoLinea, penna }: ciò che l'oggetto dice di suo, altrimenti ciò che dice il suo lucido
function oggettoStile(doc, o) {
  const l = docLucido(doc, o.lucido) || doc.lucidi[0];
  return { colore: o.colore || l.colore, tipoLinea: o.tipoLinea || l.tipoLinea, penna: o.penna || l.penna };
}

// oggettoTrasformato(doc, oggetto, matrice) -> una copia spostata, ruotata, scalata o specchiata. L'originale non cambia.
// Lavora sui campi dichiarati dal tipo; un tipo sconosciuto torna com'è.
function oggettoTrasformato(doc, o, m) {
  const tipo = TIPI[o.tipo];
  if (!tipo) return o;
  const nuovo = { ...o }, fattore = matFattore(m);
  for (const [chiave, campo] of Object.entries(tipo.campi)) {
    const v = o[chiave];
    if (v === undefined || v === null) continue;
    if (campo.tipo === 'punto') nuovo[chiave] = matPunto(m, v);
    else if (campo.tipo === 'punti') nuovo[chiave] = v.map(p => matPunto(m, p));
    else if (campo.tipo === 'archi') { if (matRibalta(m)) nuovo[chiave] = v.map(b => (b ? -b : 0)); }   // uno specchio gira ogni arco dall'altra parte
    else if (campo.tipo === 'isole') nuovo[chiave] = v.map(x => ({ ...x, punti: x.punti.map(p => matPunto(m, p)), ...(x.archi && matRibalta(m) ? { archi: x.archi.map(b => (b ? -b : 0)) } : {}) }));
    else if (campo.tipo === 'lunghezza') nuovo[chiave] = v * fattore;
    else if (campo.tipo === 'angolo') nuovo[chiave] = matAngolo(m, v);
  }
  return matRibalta(m) && tipo.dopoSpecchio ? { ...nuovo, ...tipo.dopoSpecchio(nuovo) } : nuovo;
}

// senzaLegami(oggetto) -> lo stesso senza i campi di tipo legami: serve quando finisce in un posto dove gli id indicano altro
function senzaLegami(o) {
  const campi = TIPI[o.tipo] ? TIPI[o.tipo].campi : {}, via = Object.keys(campi).filter(k => campi[k].tipo === 'legami' && o[k] !== undefined);
  return via.length ? Object.fromEntries(Object.entries(o).filter(([k]) => !via.includes(k))) : o;
}
const CAMPI_A_PARTE = ['archi', 'isole', 'legami', 'tipologia'];   // si vedono in Proprietà solo se ci sono, e da lì non si scrivono

// campoTesto('lunghezza', 4.4) -> "4,40 m": un valore come si scrive a schermo
function campoTesto(tipo, v, doc) {
  if (v === undefined || v === null) return '';
  if (tipo === 'punto') return coppia(v);
  if (tipo === 'punti') return conta(v.length, 'punto', 'punti');
  if (tipo === 'archi') return conta(v.filter(b => b).length, 'lato curvo', 'lati curvi');
  if (tipo === 'isole') return conta(v.length, 'isola', 'isole');
  if (tipo === 'legami') return conta(new Set(Object.values(v).flat()).size, 'oggetto', 'oggetti');
  if (tipo === 'lunghezza' || tipo === 'verticale' || tipo === 'm') return misura(v) + ' m';
  if (tipo === 'm²') return misura(v) + ' m²';
  if (tipo === 'angolo' || tipo === '°') return gradi(v);
  if (tipo === 'numero') return misura(v);
  if (tipo === 'booleano') return v ? 'sì' : 'no';
  return String(v);
}

// oggettoProprieta(doc, oggetto) -> le righe del pannello Proprietà, pronte da mostrare:
//   { chiave, titolo, tipo, valore, testo, calcolata }     calcolata = true per le misure, che non si scrivono
// Un campo può dire da sé che cosa mostrare, mostra(o, doc), e fra quali testi si sceglie, scelte(doc): li usa lo stile delle quote.
function oggettoProprieta(doc, o) {
  const tipo = TIPI[o.tipo], lucido = docLucido(doc, o.lucido), stile = oggettoStile(doc, o);
  const righe = [{ chiave: 'lucido', titolo: 'Lucido', tipo: 'lucido', valore: o.lucido, testo: lucido ? lucido.nome : '' }];
  for (const [chiave, campo] of Object.entries(tipo ? tipo.campi : {})) {
    if (campo.nascosto || (campo.se && !campo.se(o))) continue;
    if (CAMPI_A_PARTE.includes(campo.tipo) && !(o[chiave] && Object.keys(o[chiave]).length)) continue;
    const valore = campo.mostra ? campo.mostra(o, doc) : chiave === 'altezza' ? altezzaVera(o, doc) : campo.tipo === 'booleano' ? !!o[chiave] : o[chiave];   // con l'altezza sulla carta si legge quella che ne viene alla scala del disegno
    righe.push({ chiave, titolo: campo.titolo || chiave, tipo: campo.tipo, valore, testo: campoTesto(campo.tipo, valore, doc), valori: campo.valori, ...(campo.scelte ? { scelte: campo.scelte(doc) } : {}) });
  }
  for (const m of tipo && tipo.misure ? tipo.misure(o, doc) : []) righe.push({ chiave: 'misura-' + m.titolo.toLowerCase(), titolo: m.titolo, tipo: m.unita, valore: m.valore, testo: campoTesto(m.unita, m.valore), calcolata: true });
  righe.push({ chiave: 'colore', titolo: 'Colore', tipo: 'colore', valore: o.colore || null, testo: o.colore || 'da lucido (' + stile.colore + ')' },
    { chiave: 'tipoLinea', titolo: 'Tipo di linea', tipo: 'tipoLinea', valore: o.tipoLinea || null, testo: o.tipoLinea || 'da lucido (' + stile.tipoLinea + ')' },
    { chiave: 'penna', titolo: 'Penna', tipo: 'penna', valore: o.penna || null, testo: o.penna ? misura(o.penna) + ' mm' : 'da lucido (' + misura(stile.penna) + ' mm)' });
  return righe;
}

// oggettoDescrivi(doc, oggetto) -> "Linea su MURI, 4,40 m": una riga per elenchi, riga di comando e assistente
function oggettoDescrivi(doc, o) {
  const tipo = TIPI[o.tipo], lucido = docLucido(doc, o.lucido), prima = tipo && tipo.misure ? tipo.misure(o, doc)[0] : null;
  return (tipo ? tipo.titolo : o.tipo) + (lucido ? ' su ' + lucido.nome : '') + (o.tipo === 'testo' ? ', "' + o.testo + '"' : prima ? ', ' + campoTesto(prima.unita, prima.valore) : '');
}

// ---------- domande al documento ----------

// docFiltro(doc, oggetto => true o false): mentre si lavora dentro una finestra di una tavola, gli oggetti che lì non si vedono non contano per
// clic, riquadri, agganci e ingombro (35-tavole.js). null lo toglie.
const FILTRI = new WeakMap();
function docFiltro(doc, fn) { if (fn) FILTRI.set(doc, fn); else FILTRI.delete(doc); }
const lucidoUsabile = (doc, o, ancheBloccati) => { const l = docLucido(doc, o.lucido), filtro = FILTRI.get(doc); return !!l && l.visibile && (ancheBloccati || !l.bloccato) && (!filtro || filtro(o)); };

// docIngombro(doc) -> il riquadro che contiene tutti gli oggetti dei lucidi visibili (vuoto se non c'è nulla: vedi rqEVuoto)
function docIngombro(doc, { soloVisibili = true } = {}) {
  let r = rqVuoto();
  for (const o of doc.oggetti) if (!soloVisibili || lucidoUsabile(doc, o, true)) { const rq = oggettoIngombro(doc, o); if (!rqEVuoto(rq)) r = rqUnisci(r, rq); }
  return r;
}

// oggettiNelPunto(doc, [x,y], tolleranza) -> gli id degli oggetti il cui segno passa entro la tolleranza dal punto, il più vicino per primo.
// Saltano gli oggetti dei lucidi nascosti e, salvo ancheBloccati, di quelli bloccati.
function oggettiNelPunto(doc, p, tolleranza, { ancheBloccati = false } = {}) {
  const vicino = rqAllarga(rqDaPunti([p]), tolleranza), trovati = [];
  const candidati = indVicini(doc, vicino);
  for (let i = candidati.length - 1; i >= 0; i--) {
    const o = candidati[i];
    if (!lucidoUsabile(doc, o, ancheBloccati) || !rqSiToccano(oggettoIngombro(doc, o), vicino)) continue;
    const d = oggettoDistanza(doc, o, p);
    if (d <= tolleranza) trovati.push([d, o.id]);
  }
  return trovati.sort((a, b) => a[0] - b[0]).map(t => t[1]);
}

// oggettiNelRiquadro(doc, riquadro, 'finestra' | 'interseca') -> gli id, nell'ordine del disegno.
//   finestra    solo gli oggetti tutti dentro il riquadro (trascinando da sinistra a destra)
//   interseca   tutti gli oggetti toccati dal riquadro (trascinando da destra a sinistra)
function oggettiNelRiquadro(doc, rq, modo = 'finestra', { ancheBloccati = false } = {}) {
  const prova = modo === 'interseca' ? oggettoTocca : oggettoDentro;
  return indVicini(doc, rq).filter(o => lucidoUsabile(doc, o, ancheBloccati) && prova(doc, o, rq)).map(o => o.id);
}

// docRiassunto(doc) -> "12 oggetti, 9 lucidi"
const docRiassunto = doc => conta(doc.oggetti.length, 'oggetto', 'oggetti') + ', ' + conta(doc.lucidi.length, 'lucido', 'lucidi');
