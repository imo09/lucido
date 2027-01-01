// NODI CHE SEGUONO GLI STRATI: lo stesso nodo costruttivo rifatto con altre stratigrafie. Motore, senza pagina: si prova con node (prove/nodi.test.mjs).
// Un nodo rifatto è un blocco del disegno con un nome suo (NODO-SOLAIO-CAPPOTTO-2) e, oltre ai campi di ogni blocco della libreria:
//   origine     { libreria, nodo: 'NODO-SOLAIO-CAPPOTTO', edizione }      da quale nodo viene
//   ruoli       { parete: 'k7', solaio: 'S-INTERPIANO-PIGNATTE' }         l'id di una tipologia del disegno, o il nome di una della libreria
//   tipologie   [{ id: 'k7', di, codice, titolo, strati }]                copia di quelle del disegno con cui è disegnato: resta intero anche da solo
// Se una tipologia del disegno cambia, i nodi che la usano si rifanno nello stesso passo (nosDopoPasso); se sparisce, restano come sono.
// Contratti: docs/contratti.md, sezione M.

// ---------- i richiami che parlano di uno strato ----------
// un genere è un elenco di categorie (37-libreria-materiali.js) o di materiali, divisi da spazi: 'isolanti', 'LANA LANA-PANNELLO'
const nosE = (s, genere) => genere.split(' ').some(g => g === s.materiale || g === mtrDi(s.materiale).categoria);
const nosStrato = (posti, genere) => posti.find(s => nosE(s, genere));
// nosDi('Muratura portante', strato, 'murature') -> il testo di un richiamo legato a uno strato: com'è se lo strato è di quel genere (o se non se ne dice
// uno), il nome dello strato se è d'altro, null se lo strato non c'è. Senza testo il richiamo non si scrive (nodNote, t.nota)
function nosDi(testo, strato, genere) {
  if (!strato || strato.i === -1 || !(strato.spessore > 0 || mtrDi(strato.materiale).linea)) return null;
  return testo && (!genere || nosE(strato, genere)) ? testo : strato.titolo || mtrDi(strato.materiale).titolo;
}
// nosDentro(strato, y) -> la Y più vicina a quella voluta che sta dentro uno strato steso: la punta del richiamo lo segue
const nosDentro = (s, y) => (s ? Math.min(-s.da, Math.max(-s.a, y)) : y);

// ---------- quali stratigrafie vanno bene ----------
// I criteri: che cosa serve, a parole, e la prova su nodParti(strati). Un nodo li dichiara nel nono posto della sua voce, serve: { parete: 'muro fuori' };
// per un ruolo senza criteri valgono quelli di NOS_DI_SUO che la stratigrafia di partenza rispetta già.
const nosIsola = s => nosE(s, 'isolanti') && s.materiale !== 'ANTICALPESTIO' && s.spessore > 0;
const nosPrima = p => p.posti.filter(s => s.a <= p.isola.da + 1e-9), nosIsolato = p => p.isola.spessore > 0, nosFuori = p => nosIsolato(p) && p.isola.a <= p.porta.da + 1e-9;
const nosMuro = p => nodMuraria(p.porta) && p.porta.spessore >= 0.08 - 1e-9, nosGetto = p => nosE(p.porta, 'calcestruzzi PIGNATTE');
const NOS_CRITERI = {
  isolante: ['uno strato isolante', nosIsolato],
  fuori: ['l\'isolante più spesso fuori dallo strato portante', nosFuori],
  cappotto: ['un isolante a cappotto: fuori da un muro portante di almeno 10,00 cm e coperto solo da intonaco', p => nosMuro(p) && p.porta.spessore >= 0.1 - 1e-9 && nosFuori(p) && nosPrima(p).length > 0 && nosPrima(p).every(s => nosE(s, 'malte'))],
  leggero: ['solo intonaco, lastre o tavole fuori dall\'isolante, senza un paramento da reggere', p => !nosPrima(p).some(s => nosE(s, 'murature calcestruzzi'))],
  paramento: ['un paramento di mattoni o blocchi fuori dall\'isolante', p => nosMuro(p) && nosFuori(p) && nosPrima(p).some(s => nosE(s, 'murature'))],
  ventilata: ['una lastra di rivestimento con l\'aria dietro, fuori dall\'isolante', p => nosFuori(p) && nosPrima(p).findIndex(s => nosE(s, 'aria')) > 0 && !nosPrima(p).some(s => nosE(s, 'murature'))],
  dentro: ['un muro di calcestruzzo all\'esterno, con l\'isolante verso l\'interno', p => nosE(p.porta, 'CLS-ARMATO') && !p.primi.length && nosIsolato(p)],
  muro: ['uno strato portante di muratura, calcestruzzo o legno massiccio, di almeno 8,00 cm', nosMuro],
  muratura: ['un muro portante di muratura o di calcestruzzo, che regga un cordolo', p => nosMuro(p) && nosE(p.porta, 'murature calcestruzzi')],
  grosso: ['uno strato portante di almeno 20,00 cm', p => p.porta.spessore >= 0.2 - 1e-9],
  telaio: ['uno strato fra montanti o travetti', p => nodTelaio(p.porta)],
  tavole: ['un rivestimento esterno di tavole', p => p.posti[0].materiale === 'LEGNO-LUNGO'],
  controterra: ['un muro portante con la guaina dalla parte del terreno', p => nosMuro(p) && !!nosStrato(p.primi, 'GUAINA')],
  pannello: ['un pannello isolato senza muratura né calcestruzzo', p => nosIsolato(p) && !nosStrato(p.posti, 'murature calcestruzzi')],
  doppio: ['due muri con l\'isolante in mezzo', p => [0, 1].every(i => p.posti.some(s => nosMuro({ porta: s }) && (i ? s.da >= p.isola.a - 1e-9 : s.a <= p.isola.da + 1e-9)) && nosIsolato(p))],
  soletta: ['una soletta di calcestruzzo armato o un solaio a pignatte', nosGetto],
  finito: ['un pavimento sopra lo strato portante', p => p.porta.da > 0],
  alto: ['uno strato portante di almeno 10,00 cm', p => p.porta.spessore >= 0.1 - 1e-9],
  posto: ['almeno 4,00 cm di pavimento sopra il solaio', p => p.porta.da >= 0.04 - 1e-9],
  vista: ['una soletta di calcestruzzo senza altri strati sopra', p => nosGetto(p) && p.porta.da === 0],
  esterno: ['una pavimentazione esterna, senza massetto e isolante', p => !nosIsolato(p) && !nosStrato(p.posti, 'MASSETTO')],
  galleggiante: ['uno strato elastico o isolante sopra il solaio', p => !!nosStrato(p.primi, 'isolanti')],
  massetto: ['un massetto o un riempimento sopra il solaio', p => !!nosStrato(p.primi, 'calcestruzzi')],
  parquet: ['un pavimento di legno', p => p.posti[0].materiale === 'PARQUET' && p.porta.da > 0],
  piastrelle: ['un pavimento di piastrelle', p => p.posti[0].materiale === 'PIASTRELLE' && p.porta.da > 0],
  sotto: ['un isolante sotto la soletta', p => nosIsolato(p) && p.isola.da >= p.porta.a - 1e-9],
  ghiaia: ['ghiaia o sabbia sotto la soletta, e nient\'altro', p => p.poi.every(s => !(s.spessore > 0) || nosE(s, 'terre'))],
  piano: ['un tetto piano: guaina, isolante e una struttura portante sotto', p => nosMuro(p) && nosFuori(p) && !!nosStrato(p.posti, 'GUAINA') && !nosStrato(p.posti, 'TEGOLE')],
  caldo: ['la guaina sopra l\'isolante', p => nosPrima(p).some(s => s.materiale === 'GUAINA')],
  sopra: ['almeno 4,00 cm di pavimento, ghiaia o terra sopra la guaina', p => (nosStrato(p.posti, 'GUAINA') || { da: 0 }).da >= 0.04 - 1e-9],
  rovescio: ['la guaina sotto l\'isolante', p => p.posti.some(s => s.materiale === 'GUAINA' && s.da >= p.isola.a - 1e-9)],
  travi: ['l\'isolante sopra le travi, non fra i travetti', p => !nodTelaio(p.isola)],
  lastra: ['una lastra o un pannello sotto lo spazio d\'aria', p => !nosE(p.posti[p.posti.length - 1], 'aria')],
  tegole: ['un manto di tegole', p => p.posti[0].materiale === 'TEGOLE'],
  aria: ['uno strato d\'aria ventilata sopra l\'isolante', p => !!nosStrato(nosPrima(p), 'ARIA-VENTILATA')],
  lamiera: ['una copertura di lamiera', p => p.posti[0].materiale === 'LAMIERA'],
  greca: ['un getto armato su lamiera grecata', p => p.porta.materiale === 'CLS-ARMATO' && p.poi.length === 1 && p.poi[0].materiale === 'LAMIERA'],
  grezzo: ['un massetto o una soletta come ultimo strato, oltre al rivestimento', p => nosE(p.posti.find(s => !mtrDi(s.materiale).linea) || p.posti[0], 'calcestruzzi')],
  resiliente: ['un rivestimento morbido', p => p.posti[0].materiale === 'RESILIENTE' && p.primi.length > 0],
  listelli: ['un pavimento su listelli, con le strisce elastiche sotto', p => p.primi.length === 3 && p.primi[1].materiale === 'ARIA-LISTELLI' && p.primi[2].materiale === 'ANTICALPESTIO'],
  collaborante: ['una soletta armata su un tavolato e travi di legno', p => p.porta.materiale === 'CLS-ARMATO' && !!nosStrato(p.poi, 'LEGNO-LUNGO') && p.poi.some(nodTelaio)],
  sospeso: ['un controsoffitto di lastre con la lana sopra, almeno 20,00 cm sotto la faccia alta delle travi', p => { const n = p.posti.length, tr = p.posti.find(nodTelaio); return n > 2 && !!tr && nosE(p.posti[n - 1], 'lastre') && nosE(p.posti[n - 2], 'isolanti') && p.posti[n - 1].da - tr.da >= 0.2 - 1e-9; }],
  bagno: ['piastrelle, guaina e un pannello multistrato sopra le travi', p => p.posti[0].materiale === 'PIASTRELLE' && ['GUAINA', 'MULTISTRATO'].every(x => nosStrato(p.posti, x)) && p.posti.some(nodTelaio)],
  volta: ['mattoni come ultimo strato, con un riempimento sopra', p => { const [v, r] = p.posti.slice().reverse(); return !!r && nosE(v, 'MATTONI-PIENI MATTONI-PARAMENTO PIETRA') && nosE(r, 'calcestruzzi terre'); }],
  aerato: ['un vespaio aerato alto almeno 20,00 cm', p => p.posti.some(s => s.materiale === 'ARIA-VENTILATA' && s.spessore >= 0.2 - 1e-9)],
  plenum: ['almeno 15,00 cm d\'aria, poi la lana e le lastre', p => p.posti.length === 3 && nosE(p.posti[0], 'aria') && p.posti[0].spessore >= 0.15 - 1e-9 && nosE(p.posti[1], 'isolanti') && nosE(p.posti[2], 'lastre')],
  verde: ['la terra e lo strato drenante sopra la guaina', p => { const [a, c, g] = ['TERRA-COLTIVO', 'DRENANTE', 'GUAINA'].map(x => p.posti.findIndex(s => s.materiale === x)); return a >= 0 && c > a && g > c; }],
  tavolato: ['un tavolato di legno come ultimo strato', p => nosE(p.posti[p.posti.length - 1], 'LEGNO-LUNGO')],
  fonda: ['almeno 21,00 cm di terra sopra il drenaggio', p => (nosStrato(p.posti, 'DRENANTE') || { da: 0 }).da >= 0.21 - 1e-9],
  elementi: ['cubetti, lastre o elementi posati in superficie', p => nosE(p.posti[0], 'LASTRE-PIETRA BLOCCHI-CLS')],
  ghiaietto: ['la ghiaia in superficie', p => p.posti[0].materiale === 'GHIAIA'],
  profondo: ['almeno 20,00 cm di strati in tutto', p => p.s >= 0.2 - 1e-9],
  // muri e pareti dei giunti e delle unioni
  blocchi: ['un muro di mattoni o blocchi di almeno 30,00 cm', p => nosE(p.porta, 'murature') && p.porta.spessore >= 0.3 - 1e-9],
  getto: ['uno strato portante di calcestruzzo armato', p => p.porta.materiale === 'CLS-ARMATO'],
  nudo: ['nessun isolante fuori dallo strato portante', p => !p.primi.some(nosIsola)],
  continuo: ['un isolante continuo fuori dai montanti', p => p.primi.some(nosIsola)],
  telo: ['un telo antivento fuori dal telaio', p => !!nosStrato(p.primi, 'TELO-TRASPIRANTE')],
  faccia: ['mattoni o blocchi a vista sulla faccia esterna', p => nosE(p.posti[0], 'murature')],
  pietra: ['lastre di pietra sulla faccia esterna', p => p.posti[0].materiale === 'LASTRE-PIETRA'],
  intonacato: ['l\'intonaco sulla faccia esterna', p => p.primi.length > 0 && nosE(p.posti[0], 'malte')],
  interna: ['una lastra sulla faccia interna', p => p.posti.length > 1 && nosE(p.posti[p.posti.length - 1], 'lastre')],
  solo: ['un muro solo, non doppio', p => p.posti.filter(s => nosE(s, 'murature calcestruzzi')).length === 1],
  monostrato: ['un solo strato di mattoni o blocchi', p => p.posti.length === 1 && nosE(p.posti[0], 'murature')],
  largo: ['uno spessore di almeno 14,00 cm in tutto', p => p.s >= 0.14 - 1e-9],
  scarichi: ['uno spazio fra due orditure di almeno 14,00 cm', p => p.porta.materiale === 'ARIA-TELAIO' && p.porta.spessore >= 0.14 - 1e-9]
};
const NOS_DI_SUO = ['isolante', 'muro', 'telaio', 'fuori', 'soletta'];
const nosVoce = nome => LIB_CATALOGO.find(v => v[0] === nome && v[8] && v[8].ruoli && Object.keys(v[8].ruoli).length);
// nosServe(voce, 'parete') -> i criteri di quel ruolo;   nosManca(voce, 'parete', strati) -> '' se vanno bene, altrimenti che cosa serve
function nosServe(voce, ruolo) {
  const { ruoli, serve = {} } = voce[8];
  if (serve[ruolo] !== undefined) return serve[ruolo].split(' ').filter(Boolean);
  const p = nodParti(tplPronta(ruoli[ruolo]));
  return NOS_DI_SUO.filter(c => NOS_CRITERI[c][1](p));
}
function nosManca(voce, ruolo, strati) { if (!strati) return 'servono gli strati, e quella tipologia ha solo le misure'; const p = nodParti({ strati }), no = nosServe(voce, ruolo).find(c => !NOS_CRITERI[c][1](p)); return no ? 'serve ' + NOS_CRITERI[no][0] : ''; }
const nosDiRuolo = (voce, ruolo) => TPL_PRONTE[voce[8].ruoli[ruolo]][1];
// nosScelte(doc, voce, 'parete') -> { disegno: [tipologie], libreria: [nomi] }: ciò che in quel ruolo si può mettere
function nosScelte(doc, voce, ruolo) {
  const di = nosDiRuolo(voce, ruolo);
  return { disegno: tplTutte(doc).filter(t => t.di === di && !nosManca(voce, ruolo, t.strati)), libreria: Object.keys(TPL_PRONTE).filter(id => TPL_PRONTE[id][1] === di && !nosManca(voce, ruolo, tplPronta(id).strati)) };
}

// ---------- il nodo con i suoi strati ----------
// nosRisolvi(nome, ruoli, scelte) -> ciò che riceve il disegno di un nodo: { parete: { strati, s, id } }. scelte { parete: tipologia }; dove manca vale ruoli
function nosRisolvi(nome, ruoli, scelte) {
  return Object.fromEntries(Object.entries(ruoli).map(([ruolo, id]) => {
    const t = (scelte && scelte[ruolo]) || tplPronta(id);
    if (!t) throw new Error(nome + ': manca la stratigrafia ' + id);
    return [ruolo, { strati: t.strati, s: tplSpessore(t), id: t.id || id }];
  }));
}
// nosNodo(blocco) -> il nome del nodo da cui viene, anche se è quello della libreria così com'è; undefined se non è un nodo con dei ruoli
function nosNodo(b) { const nome = b && b.ruoli && b.origine && (b.origine.nodo || (b.libreria && b.origine.nome)); return nome && nosVoce(nome) ? nome : undefined; }
// nosTipologia(doc, 'k7', blocco) -> la tipologia di un ruolo: del disegno, della libreria, o la copia che il blocco porta con sé
const nosTipologia = (doc, id, b) => tplDi(doc, id) || (Object.hasOwn(TPL_PRONTE, id) ? tplPronta(id) : ((b && Array.isArray(b.tipologie) && b.tipologie) || []).find(t => t.id === id));
const nosTitolo = t => (t.codice ? t.codice + ' ' : '') + t.titolo;
// nosControlla(doc, voce, ruoli, blocco) -> { parete: tipologia, ... }, o un errore a parole se una non c'è o non va in quel nodo
function nosControlla(doc, voce, ruoli, b) {
  return Object.fromEntries(Object.keys(voce[8].ruoli).map(ruolo => {
    const t = nosTipologia(doc, ruoli[ruolo], b), di = nosDiRuolo(voce, ruolo), no = cosa => erroreUtente(voce[1] + ', ' + ruolo + ': ' + cosa, 'argomento');
    if (!t) throw no('la tipologia ' + ruoli[ruolo] + ' non c\'è');
    if (t.di !== di) throw no(nosTitolo(t) + ' non va, qui serve una stratigrafia del gruppo ' + TPL_DI[di][0].toLowerCase());
    const manca = nosManca(voce, ruolo, t.strati);
    if (manca) throw no(nosTitolo(t) + ' non va, ' + manca);
    return [ruolo, t];
  }));
}
// nosBlocco(doc, 'NODO-SOLAIO-CAPPOTTO', ruoli, blocco) -> il blocco disegnato con quei ruoli, come quelli di libBlocco; il nome lo sceglie chi lo mette nel disegno
function nosBlocco(doc, nodo, ruoli, b) {
  const voce = nosVoce(nodo), scelte = nosControlla(doc, voce, ruoli, b), { libreria, origine, ...dati } = libDati(voce), segni = libDettagli(l => voce[7](l, scelte));
  const rq = segni.oggetti.filter(o => !o.texture).flatMap(o => TIPI[o.tipo].primitive(o, { ...doc, scala: 50 })).reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto()), misure = [rq.x2 - rq.x1, rq.y2 - rq.y1].map(x => Math.round(x * 100) / 100), sue = [...new Map(Object.values(scelte).filter(t => t.id).map(t => [t.id, { id: t.id, di: t.di, codice: t.codice, titolo: t.titolo, strati: t.strati }])).values()];
  return libConTexture({ ...dati, ...segni, misure, descrizione: voce[1] + ', ' + misure.map(x => misura(x)).join(' x ') + ' m. ' + Object.entries(scelte).map(([r, t]) => r + ': ' + nosTitolo(t)).join('; ') + (voce[8].nota ? '. ' + voce[8].nota : ''),
    origine: { libreria: origine.libreria, nodo, edizione: origine.edizione }, ruoli: Object.fromEntries(Object.keys(scelte).map(r => [r, ruoli[r]])), ...(sue.length ? { tipologie: sue } : {}) });
}
// nosLeggi(doc, voce, 'parete M01; solaio S-XLAM', di partenza) -> i ruoli. Un codice del disegno (M01) è una tipologia che il nodo seguirà; un nome della
// libreria resta fisso. Se il ruolo è uno solo il suo nome si può non scrivere
function nosLeggi(doc, voce, testo, partenza = voce[8].ruoli) {
  const ruoli = { ...partenza }, nomi = Object.keys(voce[8].ruoli);
  for (const pezzo of String(testo || '').split(/[;\n]/).map(x => x.trim()).filter(Boolean)) {
    const r = /^([a-zà-ù]+)\s*[:=\s]\s*(.+)$/i.exec(pezzo), ruolo = r && nomi.find(n => n === r[1].toLowerCase()), resto = ruolo ? r[2].trim() : pezzo;
    if (!ruolo && nomi.length > 1) throw erroreUtente('In "' + pezzo + '" manca il ruolo. ' + voce[1] + ' ha: ' + nomi.join(', ') + '. Per esempio: ' + nomi[0] + ' ' + voce[8].ruoli[nomi[0]], 'argomento');
    const chiave = libChiave(resto), mia = tplTutte(doc).find(t => t.id === resto || libChiave(t.codice) === chiave), t = mia ? { del: mia } : Object.hasOwn(TPL_PRONTE, chiave) ? { pronta: chiave } : tplCerca(doc, resto);
    if (!t) throw erroreUtente('La tipologia ' + resto + ' non c\'è, oppure il nome ne indica più di una. L\'elenco lo dà il comando LIBRERIA, categoria stratigrafie', 'argomento');
    ruoli[ruolo || nomi[0]] = t.del ? t.del.id : t.pronta;
  }
  return ruoli;
}
const nosStessi = (a, b) => Object.keys(a).every(r => a[r] === b[r]);
const nosFirma = t => JSON.stringify([t.codice, t.titolo, t.di, t.strati]);
// nosFermo(doc, blocco) -> true se il blocco è disegnato con le tipologie come sono adesso nel disegno (o con quelle che il disegno non ha più)
const nosFermo = (doc, b) => (b.tipologie || []).every(t => { const ora = tplDi(doc, t.id); return !ora || nosFirma(ora) === nosFirma(t); });

// ---------- nel disegno ----------
const nosPronto = (ctx, b) => disDaBlocco(ctx, texDaBlocco(ctx, libPerDisegno(ctx.doc, b)));
// nosUguale(doc, nodo, ruoli) -> il blocco del disegno che è già quel nodo con quegli strati
const nosUguale = (doc, nodo, ruoli) => Object.values(doc.blocchi).find(b => b.origine && b.origine.nodo === nodo && b.ruoli && nosStessi(ruoli, b.ruoli) && nosFermo(doc, b) && b.origine.edizione === LIB_EDIZIONE);
// nosMetti(ctx, nodo, ruoli, { da, rifai }) -> il nome del blocco con quei ruoli: quello della libreria se sono i suoi, uno del disegno già uguale, o uno nuovo.
// da: il blocco da cui si parte, che può portare tipologie che il disegno non ha più; rifai: il nome di un blocco del disegno, che prende il disegno
// nuovo e resta dov'è
function nosMetti(ctx, nodo, ruoli, { da, rifai } = {}) {
  const doc = ctx.doc, voce = nosVoce(nodo);
  if (!rifai) {
    if (nosStessi(voce[8].ruoli, ruoli)) { libMetti(ctx, libBlocco(nodo)); return nodo; }   // se nel disegno c'è già, resta quello che c'è
    const uguale = nosUguale(doc, nodo, ruoli);
    if (uguale) return uguale.nome;
  }
  const b = nosBlocco(doc, nodo, ruoli, da);
  let n = 2;
  while (!rifai && libDi(doc, nodo + '-' + n)) n++;
  b.nome = rifai || nodo + '-' + n; b.titolo = rifai ? doc.blocchi[rifai].titolo : voce[1] + ' ' + n;
  if (!rifai) { ctx.t.blocco.aggiungi(nosPronto(ctx, b)); return b.nome; }
  const suo = doc.blocchi[rifai], pronto = nosPronto(ctx, b);
  ctx.t.blocco.cambia(rifai, { ...Object.fromEntries(Object.keys(suo).filter(k => !(k in pronto)).map(k => [k, undefined])), ...pronto });
  return rifai;
}
// nosAnteprima(doc, blocco, punto, angolo, specchio) -> i suoi segni in quel punto, senza le campiture: il blocco nel disegno non c'è ancora
function nosAnteprima(doc, b, p, angolo, specchio) {
  const m = matComponi(specchio ? [-1, 0, 0, 1, 0, 0] : matIdentita(), matRuota(angolo), matTrasla(p[0], p[1]));
  return libOggettiPerScala(b, doc.scala).filter(o => !o.texture).map(o => oggettoTrasformato(null, o, m));
}
// nosLega(ctx, blocco) -> i ruoli di un nodo venuto da un altro disegno: le sue tipologie si riusano se ci sono uguali, altrimenti entrano
function nosLega(ctx, b) {
  const sue = (b.tipologie || []).filter(t => { const qui = tplDi(ctx.doc, t.id); return !qui || nosFirma(qui) !== nosFirma(t); }), traduci = tplAccogli(ctx, sue);
  return Object.fromEntries(Object.entries(b.ruoli).map(([r, id]) => [r, (sue.some(t => t.id === id) && traduci({ tipologia: id }).tipologia) || id]));
}
// nosDopoPasso(doc, passo): aggiunge al passo i nodi da rifare, perché è cambiata una tipologia che usano, e lega quelli arrivati da un altro disegno.
// La chiama il registro quando un passo si chiude (DOPO_PASSO, 23-transazioni.js), da qualunque comando venga: un Annulla solo riporta tutto
function nosDopoPasso(doc, passo) {
  const avvisi = [], nodi = nomi => nomi.map(n => doc.blocchi[n]).filter(b => b && b.origine && b.origine.nodo && nosNodo(b) && Array.isArray(b.tipologie));
  const nuovi = nodi([...new Set(passo.ops.filter(op => op.su === 'blocchi' && op.fa === 'aggiungi').map(op => op.voce.nome))]), era = passo.inverse.filter(op => op.su === 'doc' && 'tipologie' in op.campi).pop();
  if (!nuovi.length && !era) return { cambiato: false, avvisi };
  const prima = new Map(((era && era.campi.tipologie) || []).map(x => [x.id, nosFirma(x)])), toccate = new Set(era ? tplTutte(doc).filter(x => prima.has(x.id) && prima.get(x.id) !== nosFirma(x)).map(x => x.id) : []);
  const t = transazione(doc, passo.nome), ctx = { doc, t }, rifai = (b, ruoli) => { const segno = t.ops.length; try { nosMetti(ctx, b.origine.nodo, ruoli(), { da: b, rifai: b.nome }); return true; } catch (e) { t.tornaA(segno); avvisi.push('Il nodo ' + b.nome + ' resta com\'era. ' + e.message); return false; } };
  for (const b of nuovi) if (b.tipologie.some(x => { const qui = tplDi(doc, x.id); return !qui || nosFirma(qui) !== nosFirma(x); })) rifai(b, () => nosLega(ctx, b));
  const rifatti = nodi(Object.keys(doc.blocchi)).filter(b => b.tipologie.some(x => toccate.has(x.id)) && !nosFermo(doc, b) && rifai(b, () => b.ruoli));
  if (!t.ops.length) return { cambiato: false, avvisi };
  passo.ops.push(...t.ops); passo.inverse.unshift(...t.inverse);
  if (rifatti.length) avvisi.push(conta(rifatti.length, 'nodo rifatto', 'nodi rifatti') + ' con gli strati nuovi: ' + rifatti.map(b => b.nome).join(', '));
  return { cambiato: true, avvisi: [...avvisi, ...disDopoPasso(doc, passo).avvisi] };   // una quota legata a un nodo rifatto lo segue
}
DOPO_PASSO.push(nosDopoPasso);
