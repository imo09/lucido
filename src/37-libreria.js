// LIBRERIA EDILIZIA: i blocchi pronti, disegnati in pianta a misure reali (metri). Motore, senza pagina: si prova con node.
// Ogni blocco ha nome, titolo, categoria, misure d'ingombro, lucido consigliato, e un disegno per ogni livello di scala:
//   20 spessori, rubinetti, cerniere, maniglie (fino a 1:35)      50 (fino a 1:70)      100 (fino a 1:150)      200 semplificato (fino a 1:350)
//   500 solo ingombro (fino a 1:700)      1000 (fino a 1:1500)      2000 (fino a 1:3500)      5000 oltre
// Nel disegno un blocco della libreria è un blocco come gli altri (docs/contratti.md, C1 punto 6): "oggetti" è il livello 1:100, gli altri
// stanno in "dettagli". Chi disegna passa la scala a libOggettiPerScala: la scala del disegno, o quella della finestra di una tavola.
// Due convenzioni di disegno:
//   da parete (muro: true)   il punto d'inserimento è a metà del lato che tocca il muro, sull'asse X; il blocco sta dalla parte delle Y positive
//   simbolo (simbolo: true)  è disegnato in millimetri sulla carta: sul disegno diventa più grande o più piccolo secondo la scala, e sulla carta resta uguale
// Gli altri hanno il punto d'inserimento al centro. Note per gli altri moduli: docs/moduli/libreria.md.

const LIB_CATEGORIE = [['sanitari', 'Sanitari e bagno'], ['cucina', 'Cucina e arredi fissi'], ['arredi', 'Arredi mobili'], ['elettrico', 'Impianto elettrico'],
  ['idrico', 'Impianto idrico e termico'], ['verde', 'Verde'], ['mezzi', 'Sosta e mezzi'], ['strade', 'Strade'], ['urbano', 'Arredo urbano'], ['esterni', 'Spazi privati esterni'],
  ['territorio', 'Scala urbana e territorio'], ['simboli', 'Simboli di disegno'], ['serramenti', 'Serramenti'], ['persone', 'Persone e ingombri'], ['pubblici', 'Scuola, cura, commercio, lavoro'], ['sport', 'Sport'], ['accessibilita', 'Accessibilità'], ['antincendio', 'Antincendio'], ['scale', 'Scale, rampe, ascensori'],
  ['ambienti', 'Ambienti tipo'], ['stratigrafie', 'Stratigrafie'], ['nodi', 'Nodi costruttivi'], ['disegno', 'Del disegno'], ['personali', 'Libreria personale']];
const LIB_LIVELLI = [20, 50, 100, 200, 500, 1000, 2000, 5000];
const LIB_SOGLIE_LIVELLI = [35, 70, 150, 350, 700, 1500, 3500, Infinity];   // fin dove vale ogni livello
// libLivello(100) -> 100: il livello di dettaglio che vale per una scala
const libLivello = scala => LIB_LIVELLI[LIB_SOGLIE_LIVELLI.findIndex(s => scala <= s)] || 100;
// Nodi e stratigrafie hanno anche i livelli dei dettagli: 5, 10 e 20, e oltre vale quello di 1:50. Chi non li ha usa il suo più fine.
const LIB_FINI = [[3.5, 2], [7, 5], [15, 10]];
const libLivelloFine = scala => (LIB_FINI.find(([fino]) => scala <= fino) || [0, libLivello(scala)])[1];

// ---------- i segni con cui sono disegnati i blocchi ----------
const libCoppie = c => { const punti = []; for (let i = 0; i + 1 < c.length; i += 2) punti.push([c[i], c[i + 1]]); return punti; };
const libL = (...c) => c.length === 4 ? { tipo: 'linea', da: [c[0], c[1]], a: [c[2], c[3]] } : { tipo: 'polilinea', chiusa: false, punti: libCoppie(c) };
const libP = (...c) => ({ tipo: 'polilinea', chiusa: true, punti: libCoppie(c) });
const libR = (x, y, w, h) => libP(x, y, x + w, y, x + w, y + h, x, y + h);
const libC = (x, y, r) => ({ tipo: 'cerchio', centro: [x, y], raggio: r });
const libA = (x, y, r, da, a) => ({ tipo: 'arco', centro: [x, y], raggio: r, da, a });
const libPieno = punti => ({ tipo: 'tratteggio', contorno: punti, motivo: 'pieno', passo: 0.1, angolo: 0 });
const libT = (x, y, testo, h, all = 'centro') => ({ tipo: 'testo', pos: [x, y], testo, altezza: h, angolo: 0, all });
// i punti di un arco di ellisse, da un angolo all'altro
const libCurva = (x, y, rx, ry, da, a, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (da + (a - da) * i / n) * Math.PI / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const libE = (x, y, rx, ry) => ({ tipo: 'polilinea', chiusa: true, punti: libCurva(x, y, rx, ry, 0, 345, 23) });
// rettangolo con gli angoli arrotondati
const libRA = (x, y, w, h, r) => ({ tipo: 'polilinea', chiusa: true, punti: [...libCurva(x + w - r, y + r, r, r, -90, 0, 4), ...libCurva(x + w - r, y + h - r, r, r, 0, 90, 4), ...libCurva(x + r, y + h - r, r, r, 90, 180, 4), ...libCurva(x + r, y + r, r, r, 180, 270, 4)] });
// sagoma a D: dritta contro il muro, tonda davanti (vasi sospesi, bidet)
const libD = (w, dritto, h) => ({ tipo: 'polilinea', chiusa: true, punti: [[-w / 2, 0], [w / 2, 0], ...libCurva(0, dritto, w / 2, h - dritto, 0, 180, 14)] });
// libMossi(oggetti, gradi, dx, dy, k): gli stessi segni ruotati, spostati e scalati
const libMossi = (oggetti, gradi = 0, dx = 0, dy = 0, k = 1) => { const m = matComponi(matScala(k), matRuota(gradi), matTrasla(dx, dy)); return oggetti.map(o => oggettoTrasformato(null, o, m)); };
// i simboli elettrici sono in millimetri di carta: il muro è l'asse X, il simbolo sta sopra
const libPresa = () => [libL(0, 0, 0, 1.5), libA(0, 4, 2.5, 180, 360), libL(-2.5, 4, 2.5, 4)];
const libComando = (cy, angoli) => [libC(0, cy, 1.2), ...angoli.flatMap(a => { const da = pPolare([0, cy], 1.2, a), fine = pPolare([0, cy], 4.2, a), dente = pPolare(fine, 1, a - 90); return [libL(da[0], da[1], fine[0], fine[1], dente[0], dente[1])]; })];
const libLampada = cy => [libC(0, cy, 2), libL(-1.41, cy - 1.41, 1.41, cy + 1.41), libL(-1.41, cy + 1.41, 1.41, cy - 1.41)];
const libAttacco = lettera => [libL(0, 0, 0, 1), libC(0, 3, 2), libT(0, 2.1, lettera, 1.8)];
function libScalaGrafica(liv) {
  const tacche = { 20: [0, 0.2, 0.5, 1], 50: [0, 0.5, 1, 2], 100: [0, 1, 2, 5], 200: [0, 2, 5, 10], 500: [0, 5, 10, 25], 1000: [0, 10, 20, 50], 2000: [0, 20, 50, 100], 5000: [0, 50, 100, 250] }[liv], mm = liv / 1000, lunga = tacche[3];
  return [libR(0, 0, lunga, 1.2 * mm), ...tacche.slice(1, 3).map(x => libL(x, 0, x, 1.2 * mm)), libL(tacche[0], 0.6 * mm, tacche[1], 0.6 * mm), libL(tacche[2], 0.6 * mm, tacche[3], 0.6 * mm),
    ...tacche.map(x => libT(x, 2.2 * mm, String(x).replace('.', ','), 2 * mm)), libT(lunga + 2.5 * mm, 0, 'm', 2 * mm, 'sx')];
}

// ---------- il catalogo ----------
// [nome, titolo, categoria, larghezza, profondità, lucido, tipo, disegno(livello) -> segni, { nota, famiglia, variante, finoA, segno }]
//   tipo      'muro' (da parete), 'centro', 'simbolo-muro' e 'simbolo' (in millimetri sulla carta), 'reale' (misure proprie a ogni livello),
//             'dettaglio' (nodi e stratigrafie: livelli 5, 10, 20 e 50; oltre 1:150 non si disegna)
//   in più, facoltativi: fonte ['neufert', 130], vista 'prospetto' | 'fianco' | 'sezione', stato 'verificare', parole per la ricerca,
//             ruoli { parete: 'M-CAPPOTTO', ... }: le tipologie che un nodo mette insieme (docs/contratti.md, sezione M); il disegno riceve anche quelle
//             scelte al posto loro: disegno(livello, { parete: tipologia }). serve { parete: 'muro fuori' }: che cosa devono avere (NOS_CRITERI, 37-nodi.js)
//   finoA     le soglie, se non sono quelle della categoria (LIB_SOGLIE)
//   segno     l'id del segno (LIB_SEGNI) che prende il posto del disegno oltre finoA.misura
// Le voci stanno in 37-libreria-interni.js (interni e impianti) e 37-libreria-urbana.js (urbanistica e spazi esterni).
const LIB_CATALOGO = [...LIB_INTERNI, ...LIB_URBANA, ...LIB_PERSONE, ...LIB_PUBBLICA, ...LIB_SIMBOLI, ...LIB_SEGNI_IMPIANTI, ...LIB_SCALE_BLOCCHI, ...LIB_AMBIENTI, ...LIB_EDIFICI, ...Object.keys(TPL_PRONTE).map(id => tplVoceBlocco(id)), ...LIB_NODI_TERRA, ...LIB_NODI_ALTI, ...LIB_NODI_TETTI, ...LIB_NODI_UNIONI];
const LIB_SOGLIE = { sanitari: 500, cucina: 500, arredi: 500, idrico: 500, elettrico: 200, simboli: 20000, verde: 500, mezzi: 500, strade: 1000, urbano: 500, esterni: 1000, territorio: 1000, serramenti: 200, persone: 200, pubblici: 500, sport: 2000, accessibilita: 500, antincendio: 5000, scale: 1000, ambienti: 500, nodi: 150, stratigrafie: 150 };

// libArrotonda(oggetti): numeri a quattro decimali, per non riempire il disegno di cifre
function libArrotonda(oggetti) {
  const tondo = v => typeof v === 'number' ? Math.round(v * 10000) / 10000 : Array.isArray(v) ? v.map(tondo) : v;
  return oggetti.map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tondo(v)])));
}

// libSegnoOggetti([['cerchio', 0, 0, 1]]) -> gli oggetti di un segno (37-libreria-segni.js), in millimetri
const libSegnoOggetti = segno => segno.map(([che, ...c]) => ({
  linea: () => libL(...c), chiusa: () => libP(...c), piena: () => libPieno(libCoppie(c)), cerchio: () => libC(...c), punto: () => libPieno(libCurva(c[0], c[1], c[2], c[2], 0, 337.5, 15)),
  arco: () => libA(...c), testo: () => libT(...c)
})[che]());

// libBlocco('LAVABO') -> il blocco pronto, nella forma dei blocchi del documento più i dati della libreria; undefined se non c'è.
//   { nome, base, oggetti, dettagli: { 50, 200, ... }, finoA, titolo, categoria, descrizione, famiglia, variante, origine,
//     misure: [larghezza, profondità], lucido, muro, simbolo, libreria: true }
// Per un simbolo le misure sono in millimetri sulla carta. Un livello uguale a quello che lo sostituirebbe non si scrive.
const LIB_EDIZIONE = 2;   // sale quando cambia il disegno di qualche blocco: AGGIORNABLOCCHI rifà quelli di un'edizione prima
const LIB_PRONTI = {}, LIB_DATI = new Map();
// libDati(voce del catalogo) -> tutto ciò che del blocco si sa senza disegnarlo: basta a elencarlo, a cercarlo e a filtrarlo
function libDati(voce) {
  if (LIB_DATI.has(voce)) return LIB_DATI.get(voce);
  const [nome, titolo, categoria, larghezza, profondita, lucido, tipo, , altro = {}] = voce, simbolo = tipo.startsWith('simbolo');
  const misure = simbolo ? 'simbolo di ' + misura(larghezza, 1) + ' x ' + misura(profondita, 1) + ' mm sulla carta' : misura(larghezza) + ' x ' + misura(profondita) + ' m';
  const dati = { nome, base: [0, 0], titolo, categoria, finoA: altro.finoA || { misura: simbolo ? 0 : LIB_SOGLIE[categoria], segno: LIB_SOGLIE[categoria] }, descrizione: titolo + ', ' + misure + (altro.nota ? '. ' + altro.nota : ''), misure: [larghezza, profondita], lucido,
    muro: tipo === 'muro' || tipo === 'simbolo-muro', simbolo, libreria: true, ...(altro.famiglia ? { famiglia: altro.famiglia, variante: altro.variante || {} } : {}), origine: { libreria: '{{NOME}}', nome, edizione: LIB_EDIZIONE }, ...(tipo === 'dettaglio' ? { dettaglio: true } : {}) };
  for (const [k, v] of Object.entries({ fonte: altro.fonte && libFonti(altro.fonte), vista: altro.vista, stato: altro.stato, parole: altro.parole, ruoli: altro.ruoli, tipologia: altro.tipologia })) if (v) dati[k] = v;
  LIB_DATI.set(voce, dati);
  return dati;
}
const libPronti = segni => libArrotonda(segni.map(oggettoControlla));
// libDettagli(disegno) -> { oggetti, dettagli } di un nodo o di una stratigrafia;   libConTexture(blocco) -> il blocco con le texture che usa: viaggiano
// con lui, ed entrando in un disegno gliele lascia (texDaBlocco)
const libDettagli = disegno => ({ oggetti: libPronti(disegno(50)), dettagli: Object.fromEntries([5, 10, 20].map(l => [l, libPronti(disegno(l))])) });
function libConTexture(blocco, nome = blocco.origine.nodo) {
  const usate = texUsate([], [blocco]);
  return usate.length ? { ...blocco, texture: Object.fromEntries(usate.map(n => { const d = texPronta(n); if (!d) throw new Error('blocco ' + nome + ': manca la texture ' + n); return [n, d]; })) } : blocco;
}
function libBlocco(nome) {
  if (LIB_PRONTI[nome]) return LIB_PRONTI[nome];
  const voce = LIB_CATALOGO.find(v => v[0] === nome);
  if (!voce) return undefined;
  const [, , , , , , tipo, disegno, altro = {}] = voce, dati = libDati(voce);
  const pronti = libPronti, uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const blocco = {};
  if (dati.simbolo) {   // un disegno solo, in millimetri: a ogni scala prende la sua misura
    blocco.oggetti = pronti(libMossi(LIB_SEGNI[nome] ? libSegnoOggetti(LIB_SEGNI[nome].disegno) : disegno(100), 0, 0, 0, 0.1));
  } else if (tipo === 'dettaglio') {
    Object.assign(blocco, libDettagli(disegno));
  } else {
    const livello = l => pronti(disegno(l)), d = blocco.dettagli = {};
    blocco.oggetti = livello(100); d[50] = livello(50); d[200] = livello(200);
    if (tipo === 'reale') for (const l of LIB_LIVELLI) d[l] = livello(l);
    else {
      const fine = livello(20), ingombro = pronti(altro.lontano ? disegno(500) : disegno(200).filter(o => o.chiusa || o.tipo === 'cerchio' || o.tipo === 'tratteggio'));
      if (!uguali(fine, d[50])) d[20] = fine;
      if (!uguali(ingombro, d[200])) d[500] = ingombro;
      if (altro.lontano) for (const l of LIB_LIVELLI) if (l > 500 && l <= libLivello(dati.finoA.misura)) d[l] = livello(l);
      const primo = LIB_LIVELLI.find(l => l > dati.finoA.misura);
      if (altro.segno && primo) d[primo] = pronti(libMossi(libSegnoOggetti(LIB_SEGNI[altro.segno].disegno), 0, 0, 0, primo / 1000));
    }
    delete d[100];
  }
  return LIB_PRONTI[nome] = { ...dati, ...libConTexture(blocco, nome) };
}

// ---------- la scala sceglie il disegno ----------
// libScelta(blocco, 200) -> { livello, segno, fattore }: quale livello si disegna a quella scala; livello 0 se a quella scala il blocco non si vede.
// Oltre finoA.misura valgono solo i livelli del segno, in millimetri di carta: il fattore li porta alla scala esatta.
function libScelta(blocco, scala) {
  const f = blocco.finoA || {}, misuraFino = f.misura >= 0 ? f.misura : Infinity, segno = scala > misuraFino;
  if (f.segno > 0 && scala > f.segno) return { livello: 0, segno, fattore: 1 };
  if (misuraFino === 0) return { livello: 100, segno, fattore: scala / 100 };
  const cerca = libLivelloFine(scala), suoi = [100, ...Object.keys(blocco.dettagli || {}).map(Number)].filter(l => l > 0 && l > misuraFino === segno).sort((a, b) => a - b);
  if (!suoi.length) return { livello: 100, segno: false, fattore: 1 };
  const livello = suoi.find(l => l >= cerca) || suoi[suoi.length - 1];
  return { livello, segno, fattore: segno ? scala / livello : 1 };
}
// libOggettiPerScala(blocco, 50) -> gli oggetti da disegnare a quella scala, nelle coordinate del blocco. Dipende solo da blocco e scala.
const LIB_SCALATI = new WeakMap();
function libOggettiPerScala(blocco, scala) {
  const { livello, fattore } = libScelta(blocco, scala);
  if (!livello) return [];
  const oggetti = livello === 100 ? blocco.oggetti : blocco.dettagli[livello];
  if (Math.abs(fattore - 1) < 1e-9) return oggetti;
  let fatti = LIB_SCALATI.get(oggetti);
  if (!fatti) LIB_SCALATI.set(oggetti, fatti = new Map());
  if (!fatti.has(fattore)) { const [x, y] = blocco.base || [0, 0]; fatti.set(fattore, oggetti.map(o => oggettoTrasformato(null, o, matComponi(matTrasla(-x, -y), matScala(fattore), matTrasla(x, y))))); }
  return fatti.get(fattore);
}
// libPerDisegno(doc, blocco) -> il blocco come entra nel documento: i suoi oggetti stanno sul lucido "0", come si usa per i blocchi
function libPerDisegno(doc, blocco) {
  const zero = (docLucido(doc, '0') || doc.lucidi[0]).id, sul = oggetti => oggetti.map(o => ({ ...o, lucido: zero }));
  return { ...copia(blocco), oggetti: sul(blocco.oggetti), ...(blocco.dettagli ? { dettagli: Object.fromEntries(Object.entries(blocco.dettagli).map(([k, v]) => [k, sul(v)])) } : {}) };
}

// libChiave('Letto matrimoniale') -> 'LETTO-MATRIMONIALE': un nome senza accenti, spazi e maiuscole diverse
const libChiave = testo => String(testo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// libVoce(blocco, delDisegno) -> la riga dell'elenco leggibile da una macchina
const libVoce = (b, nelDisegno) => ({ nome: b.nome, titolo: b.titolo || b.nome, categoria: b.libreria ? b.categoria : 'disegno', descrizione: b.descrizione || '', misure: b.misure || null,
  lucido: b.lucido || null, daParete: !!b.muro, simbolo: !!b.simbolo, nelDisegno, famiglia: b.famiglia || null, variante: b.variante || null, finoA: b.finoA || null,
  fonte: b.fonte || [{ testo: b.libreria ? 'propria' : 'disegno' }], vista: b.vista || 'pianta', ...(b.stato ? { stato: b.stato } : {}), ...(b.parole ? { parole: b.parole } : {}), ...(b.ruoli ? { ruoli: b.ruoli } : {}), ...(b.tipologia ? { tipologia: b.tipologia } : {}),
  scale: [b.dettaglio ? 1 : 20, b.finoA && b.finoA.segno > 0 ? b.finoA.segno : 20000] });
// libCorrisponde(voce, 'letto matr') -> true se ogni parola cercata è l'inizio di una parola del nome, del titolo o delle parole in più della voce
const libCorrisponde = (v, cerca) => { const parole = libChiave(v.nome + ' ' + v.titolo + ' ' + (v.parole || '')).split('-'); return libChiave(cerca).split('-').filter(Boolean).every(p => parole.some(x => x.startsWith(p))); };
// libElenco(doc, { categoria, cerca }) -> tutti i blocchi che si possono inserire: quelli della libreria e quelli salvati nel disegno
function libElenco(doc, { categoria, cerca } = {}) {
  const suoi = doc ? Object.values(doc.blocchi).filter(b => !b.libreria || !LIB_CATALOGO.some(v => v[0] === b.nome)) : [];
  const personali = Object.values(LIB_PERSONALI.blocchi).filter(b => !(doc && doc.blocchi[b.nome]));
  const tutti = [...LIB_CATALOGO.map(v => libVoce(libDati(v), !!(doc && doc.blocchi[v[0]]))), ...suoi.map(b => libVoce({ ...b, libreria: false }, true)), ...personali.map(b => libVoce({ ...b, categoria: 'personali', libreria: true }, false))];
  return tutti.filter(v => (!categoria || v.categoria === categoria) && libCorrisponde(v, cerca || ''));
}
// libDi(doc, 'LAVABO') -> il blocco con quel nome: del disegno, della libreria pronta o di quella personale
const libDi = (doc, nome) => (doc && doc.blocchi[nome]) || libBlocco(nome) || LIB_PERSONALI.blocchi[nome];
// libTrova(doc, 'letto matrimoniale') -> il blocco, del disegno o della libreria, dal nome, dal titolo o da un loro pezzo che ne indichi uno solo
function libTrova(doc, testo) {
  if (doc && doc.blocchi[testo]) return doc.blocchi[testo];
  const chiave = libChiave(testo), tutti = libElenco(doc), prendi = v => v && libDi(doc, v.nome);
  if (!chiave) return undefined;
  const esatto = tutti.find(v => libChiave(v.nome) === chiave) || tutti.find(v => libChiave(v.titolo) === chiave);
  if (esatto) return prendi(esatto);
  const inizio = tutti.filter(v => libChiave(v.nome).startsWith(chiave)), dentro = tutti.filter(v => libCorrisponde(v, testo));
  return prendi(inizio.length === 1 ? inizio[0] : dentro.length === 1 ? dentro[0] : null) || undefined;
}

// ---------- l'inserimento sceglie il dettaglio dalla scala ----------
// Il tipo "inserimento" del nucleo viene registrato di nuovo con due cose in più:
//   il livello di dettaglio, preso dalla scala del documento che riceve: il disegno, o una finestra di tavola con la sua scala;
//   "specchio" (facoltativo, true o false): il blocco ribaltato da destra a sinistra prima di essere ruotato.
// Un blocco della libreria non ancora nel disegno si vede lo stesso: serve all'anteprima mentre lo si inserisce.
tipoOggetto({
  ...TIPI.inserimento,
  campi: { ...TIPI.inserimento.campi, specchio: { tipo: 'booleano', titolo: 'Specchio', facoltativo: true } },
  primitive: (o, doc, livello = 0) => {
    const blocco = libDi(doc, o.blocco);
    if (!blocco || livello > 8) return [];
    const base = blocco.base || [0, 0];
    const m = matComponi(matTrasla(-base[0], -base[1]), matScala(o.scala), o.specchio ? [-1, 0, 0, 1, 0, 0] : matIdentita(), matRuota(o.angolo), matTrasla(o.pos[0], o.pos[1]));
    if (blocco.texture && doc && !doc.blocchi[o.blocco]) doc = { ...doc, texture: { ...blocco.texture, ...doc.texture } };   // in anteprima: le sue texture nel disegno non ci sono ancora
    return libOggettiPerScala(blocco, doc ? doc.scala : 100).flatMap(dentro => { const messo = oggettoTrasformato(doc, dentro, m), tipo = TIPI[messo.tipo]; const suoi = tipo ? tipo.primitive(messo, doc, livello + 1) : []; const veste = {}; for (const k of ['tipoLinea', 'penna']) if (messo[k]) veste[k] = messo[k]; return messo.tipoLinea || messo.penna ? suoi.map(x => ({ ...veste, ...x })) : suoi; });
  },
  dopoSpecchio: o => ({ specchio: !o.specchio, angolo: aNorma(o.angolo + 180) })
});
