// EDITOR DELLE TEXTURE: una schermata (#texture/NOME, #texture/+NOME per una copia, #texture per una nuova). A sinistra si disegna il modulo che si
// ripete, a destra lo si vede ripetuto dal vivo. Si lavora su una copia: solo Salva scrive, con il comando TXN, e la mette nel disegno.
// Ogni gesto del mouse si fa anche dalla tastiera: la casella "Scrivi un segno" accetta le stesse sigle del disegno (L, PL, REC, C, A, PT).

const TXED = { chiave: null, def: null, codice: '', partenza: '', passi: [], avanti: [], scelti: new Set(), strumento: 'linea', griglia: 0, aggancio: true, simmetria: '', punti: [], mouse: null, presa: null, vista: null, prova: 'vicino', nodo: null, esce: false };
const TXED_STRUMENTI = [['scegli', 'Scegli'], ['linea', 'Linea'], ['spezzata', 'Spezzata'], ['rettangolo', 'Rettangolo'], ['cerchio', 'Cerchio'], ['arco', 'Arco'], ['punto', 'Punto']];
const TXED_DETTO = { scegli: 'Clic su un segno per sceglierlo, Maiusc per aggiungerne; trascina per spostare, Canc per togliere', linea: 'Clic sul primo punto, poi sul secondo', spezzata: 'Un clic per punto, Invio per finire, un clic sul primo punto per chiudere', rettangolo: 'Clic su un angolo, poi su quello opposto', cerchio: 'Clic sul centro, poi sulla circonferenza', arco: 'Clic su inizio, punto intermedio e fine', punto: 'Un clic per ogni punto' };
const txedVuota = () => ({ misura: 'vera', largo: 0.6, alto: 0.6, sfalso: 0, categoria: 'pavimenti', titolo: '', oggetti: [] });
const txedUnita = () => (TXED.def.misura === 'carta' ? 'mm' : 'm');
const txedStato = () => { const { def } = TXED; return JSON.stringify(def); };
const txedSporca = () => !!TXED.def && txedStato() !== TXED.partenza;
// la definizione come va al comando, o null se non si può ancora usare; il motivo sta in TXED.guasto
function txedBuona() {
  try { TXED.guasto = ''; return texControlla({ ...copia(TXED.def), nome: 'PROVA', titolo: TXED.def.titolo || 'Prova' }); } catch (e) { TXED.guasto = e.message.replace(/^texture [^:]*: /, ''); return null; }
}
const txedTondo = v => Math.round(v * 1e6) / 1e6 + 0;
// un passo di griglia che stia bene al modulo: 1, 2 o 5 per una potenza di dieci, circa un dodicesimo del lato corto
function txedPasso(d) { const g = Math.min(d.largo, d.alto) / 10, p = 10 ** Math.floor(Math.log10(g)), r = g / p; return txedTondo((r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * p); }

// ---------- aprire e uscire ----------
function txedApri(chiave = '') {
  const copiaDi = chiave.startsWith('+'), nome = decodeURIComponent(copiaDi ? chiave.slice(1) : chiave), da = nome ? texDef(W.doc, nome) : null;
  if (nome && !da) return false;
  const { nome: codice, origine, ...resto } = da ? copia(da) : txedVuota(), nuova = !da || copiaDi || (Object.hasOwn(TEX_PRONTE, nome) && !texDi(W.doc, nome));
  let titolo = resto.titolo || '';
  if (da && nuova) { titolo = resto.titolo + ' copia'; for (let n = 2; texEsiste(texChiave(titolo)); n++) titolo = titolo.replace(/ \d+$/, '') + ' ' + n; }
  Object.assign(TXED, { chiave, def: { ...resto, titolo }, codice: nuova ? '' : codice, passi: [], avanti: [], scelti: new Set(), strumento: da ? 'scegli' : 'linea', punti: [], mouse: null, presa: null, vista: null, griglia: txedPasso(resto), simmetria: '' });
  TXED.partenza = txedStato();
  return true;
}
const texEsiste = codice => Object.hasOwn(TEX_PRONTE, codice) || Object.hasOwn(TEX_PERSONALI.voci, codice) || !!texDi(W.doc, codice);
function txedChiudi() { Object.assign(TXED, { def: null, chiave: null, nodo: null, passi: [], avanti: [] }); }
const txedDove = () => '#texture' + (TXED.chiave ? '/' + TXED.chiave : '');
// Si sta andando via con modifiche non salvate: si resta, e si chiede. La Guida si può aprire: al ritorno l'editor è com'era.
addEventListener('hashchange', e => {
  if (!TXED.def || /^#(texture|guida)/.test(location.hash) || TXED.esce) { TXED.esce = false; return; }
  if (!txedSporca()) return void txedChiudi();
  const verso = location.hash;
  e.stopImmediatePropagation();
  history.pushState(null, '', txedDove());
  txedChiedi(() => { location.hash = verso || '#'; });
});
addEventListener('beforeunload', e => { if (document.body.dataset.vista === 'texture' && txedSporca()) { e.preventDefault(); e.returnValue = ''; } });
alla('aperto', () => { if (TXED.def && document.body.dataset.vista !== 'texture') txedChiudi(); });
// txedChiedi(fai): una domanda sola prima di perdere le modifiche
function txedChiedi(fai) {
  if (!txedSporca()) { txedChiudi(); return void fai(); }
  let via = false;
  const f = finestra('Modifiche non salvate', el('h2', { testo: 'Modifiche non salvate' }), el('p', { testo: 'Uscendo adesso le modifiche alla texture si perdono.' }),
    el('div.azioni', {}, el('button.btn', { type: 'button', id: 'txed-perdi', testo: 'Esci senza salvare', onclick: () => { via = true; f.close(); } }), el('button.btn.principale', { type: 'button', id: 'txed-resta', testo: 'Continua a modificare', onclick: () => f.close() })));
  // la finestra restituisce il suo passo di cronologia: si cambia schermata solo dopo
  addEventListener('popstate', () => { if (via) { txedChiudi(); setTimeout(fai); } }, { once: true });
}
const txedEsci = () => txedChiedi(() => { location.hash = '#'; });

function txedVista(chiave = '') {
  const torna = testo => [el('p', { testo }), el('a.btn', { href: '#', testo: 'Torna al disegno' })];
  if (!W) return torna('Apri prima un disegno.');
  if (!dispDesktop()) return torna('L\'editor delle texture si usa al computer.');
  if ((TXED.chiave !== chiave || !TXED.def) && !txedApri(chiave)) return torna('Questa texture non c\'è più.');
  TXED.nodo = el('div.txed', { id: 'texture-editor', onkeydown: txedTasto });
  setTimeout(txedDisegna);
  return [TXED.nodo];
}
schermata({ nome: 'texture', titolo: 'Editor delle texture', vista: txedVista });
comando({
  nome: 'editortexture', sigla: 'TXE', titolo: 'Editor delle texture', gruppo: 'texture', icona: 'editortexture', ordine: 104, tavolozza: 'altri', solaLettura: true, assistente: false,
  parametri: { texture: { tipo: 'testo', facoltativo: true, descrizione: 'La texture da modificare; se manca, se ne comincia una nuova' }, duplica: { tipo: 'booleano', facoltativo: true, descrizione: 'true parte da una copia' } },
  aiuto: {
    breve: 'Apre la schermata dove si disegna il modulo che si ripete, con accanto la texture ripetuta dal vivo.',
    passi: ['Scrivi il nome della texture da modificare, oppure Invio per una nuova.', 'Disegna il modulo con linee, spezzate, cerchi, archi e punti, o parti da un modello e cambia le misure.', 'Premi Salva: la texture entra nel disegno.'],
    opzioni: 'Griglia e aggancio aiutano a chiudere il disegno sui bordi del modulo; Simmetria ripete ogni segno dall\'altra parte; Sfalsamento sposta ogni fila rispetto a quella sotto.',
    esempio: 'TXE PALLADIANA',
    attenzione: 'Una texture pronta si modifica in una copia. Modificando una texture del disegno cambiano tutti i tratteggi che la usano, e Annulla li riporta com\'erano.'
  },
  esegui(ctx, { texture, duplica }) {
    const v = texture ? texTrova(ctx.doc, texture) : null;
    if (v && v.genere !== 'texture') throw erroreUtente(v.titolo + ' non ha un modulo da modificare', 'argomento');
    if (TXED.def && txedSporca() && document.body.dataset.vista === 'texture') throw erroreUtente('L\'editor ha modifiche non salvate');
    txedChiudi();
    location.hash = '#texture' + (v ? '/' + (duplica ? '+' : '') + v.nome : '');
    return { messaggio: v ? 'Editor: ' + v.titolo : 'Editor: texture nuova' };
  },
  *guida(ctx) { const nome = yield chiedi.testo('Texture da modificare, Invio per una nuova', { facoltativo: true }); ctx.esegui(nome ? { texture: nome } : {}); }
});

// ---------- modifiche ----------
// txedCambia(fn, dati): un passo dell'editor. disegnato: true toglie il modello, perché il disegno non segue più le sue misure.
function txedCambia(fn, { disegnato = false } = {}) {
  const prima = txedStato();
  fn(TXED.def);
  if (disegnato) delete TXED.def.modello;
  if (txedStato() === prima) return;
  TXED.passi.push(prima); if (TXED.passi.length > 200) TXED.passi.shift();
  TXED.avanti = [];
  txedDopo(txedDisegna);
}
// dentro un evento di una casella il ridisegno aspetta: la casella deve finire il suo
const txedDopo = fn => setTimeout(fn);
function txedPassoIndietro(da, a) { if (!da.length) return; a.push(txedStato()); const misuraPrima = TXED.def.misura; TXED.def = JSON.parse(da.pop()); TXED.scelti = new Set(); TXED.punti = []; if (TXED.def.misura !== misuraPrima) { TXED.griglia = txedPasso(TXED.def); TXED.vista = null; } txedDisegna(); }
const txedAnnulla = () => txedPassoIndietro(TXED.passi, TXED.avanti), txedRipeti = () => txedPassoIndietro(TXED.avanti, TXED.passi);
const txedPulito = o => { const { id, lucido, ...resto } = oggettoControlla({ ...o }); return JSON.parse(JSON.stringify(resto, (k, v) => (typeof v === 'number' ? txedTondo(v) : v))); };
const txedMossi = (oggetti, m) => oggetti.map(o => txedPulito(oggettoTrasformato(null, o, m)));
const txedSpecchio = verso => { const { largo, alto } = TXED.def, x = largo / 2, y = alto / 2; return verso === 'x' ? matSpecchia([x, 0], [x, 1]) : matSpecchia([0, y], [1, y]); };
// txedAggiungi(oggetti): entrano con le copie della simmetria scelta; una copia uguale a ciò che c'è già non si aggiunge
function txedAggiungi(oggetti) {
  let nuovi = [];
  try { nuovi = oggetti.map(txedPulito); } catch (e) { return void avviso('Quel segno è troppo piccolo'); }
  if (TXED.simmetria.includes('x')) nuovi = [...nuovi, ...txedMossi(nuovi, txedSpecchio('x'))];
  if (TXED.simmetria.includes('y')) nuovi = [...nuovi, ...txedMossi(nuovi, txedSpecchio('y'))];
  const forma = o => (o.tipo === 'linea' ? [o.da, o.a].map(String).sort().join() : JSON.stringify(o)), visti = new Set(TXED.def.oggetti.map(forma));
  nuovi = nuovi.filter(o => !visti.has(forma(o)) && visti.add(forma(o)));
  if (nuovi.length) txedCambia(d => { d.oggetti.push(...nuovi); }, { disegnato: true });
}
const txedScelti = () => [...TXED.scelti].filter(i => TXED.def.oggetti[i]);
function txedTogli() { const via = new Set(txedScelti()); if (!via.size) return; TXED.scelti = new Set(); txedCambia(d => { d.oggetti = d.oggetti.filter((o, i) => !via.has(i)); }, { disegnato: true }); }
function txedMuovi(m, copiare = false) {
  const chi = txedScelti(); if (!chi.length) return;
  txedCambia(d => { const mossi = txedMossi(chi.map(i => d.oggetti[i]), m); if (copiare) { const da = d.oggetti.length; d.oggetti.push(...mossi); TXED.scelti = new Set(mossi.map((o, i) => da + i)); } else chi.forEach((i, n) => { d.oggetti[i] = mossi[n]; }); }, { disegnato: true });
}
function txedModello(tipo, misure = {}) {
  const nativa = ['diagonali', 'sparsi'].includes(tipo) ? 'carta' : 'vera', ora = TXED.def.misura, lungo = c => !c.uno && !c.parte && !c.gradi, k = ora === nativa ? 1 : ora === 'carta' ? 0.1 : 10;
  try {
    const fatto = texDaModello({ tipo, ...Object.fromEntries(Object.entries(misure).map(([c, v]) => [c, lungo(TEX_MODELLI[tipo].misure[c]) ? v * k : v])) });
    texControlla({ ...fatto, nome: 'PROVA', misura: nativa });
    const { nome, ...pronto } = texConMisura({ ...fatto, misura: nativa }, ora);
    txedCambia(d => { delete d.righe; Object.assign(d, JSON.parse(JSON.stringify(pronto, (c, v) => (typeof v === 'number' ? txedTondo(v) : v)))); });
    TXED.scelti = new Set(); TXED.vista = null; TXED.griglia = txedPasso(TXED.def);
  } catch (e) { avviso('Con queste misure il modulo non si chiude: ' + e.message.replace(/^texture [^:]*: /, ''), { durata: 5 }); txedDopo(txedDisegna); }
}

// ---------- un segno scritto ----------
// almeno due decimali, fino a quattro quando servono: 0,60   0,0125
const txedNumero = v => { const t = (Math.round(v * 1e4) / 1e4 + 0).toFixed(4).replace(/0{1,2}$/, ''); return t.replace('.', ','); }, txedPunto = p => txedNumero(p[0]) + ';' + txedNumero(p[1]);
// txedScrivi(oggetto) -> 'L 0,00;0,00 0,60;0,00'; txedLeggi rilegge la stessa forma
function txedScrivi(o) {
  return o.tipo === 'linea' ? 'L ' + txedPunto(o.da) + ' ' + txedPunto(o.a) : o.tipo === 'polilinea' ? 'PL ' + o.punti.map(txedPunto).join(' ') + (o.chiusa ? ' C' : '') : o.tipo === 'cerchio' ? 'C ' + txedPunto(o.centro) + ' ' + txedNumero(o.raggio)
    : o.tipo === 'arco' ? 'A ' + txedPunto(o.centro) + ' ' + txedNumero(o.raggio) + ' ' + txedNumero(o.da) + ' ' + txedNumero(o.a) : 'PT ' + txedPunto(o.pos);
}
function txedLeggi(testo) {
  const [sigla, ...pezzi] = testo.trim().split(/\s+/), s = (sigla || '').toUpperCase(), no = () => { throw new Error('Scrivi per esempio L 0;0 0,60;0 oppure C 0,30;0,30 0,10 oppure REC 0;0 0,20;0,10'); };
  const chiusa = s === 'PL' && /^c$/i.test(pezzi[pezzi.length - 1] || '') && !!pezzi.pop(), punti = [], numeri = [];
  for (const x of pezzi) { const p = /[;<]/.test(x) ? leggiPunto(x, punti[punti.length - 1]) : null, n = p ? NaN : leggiNumero(x); if (p) punti.push(p); else if (Number.isFinite(n)) numeri.push(n); else no(); }
  if (s === 'L' && punti.length >= 2 && !numeri.length) return punti.slice(1).map((p, i) => ({ tipo: 'linea', da: punti[i], a: p }));
  if (s === 'PL' && punti.length >= (chiusa ? 3 : 2)) return [{ tipo: 'polilinea', punti, chiusa }];
  if (s === 'REC' && punti.length === 2) return [{ tipo: 'polilinea', punti: rqAngoli(rqDaPunti(punti)), chiusa: true }];
  if (s === 'C' && punti.length === 1 && numeri[0] > 0) return [{ tipo: 'cerchio', centro: punti[0], raggio: numeri[0] }];
  if (s === 'A' && punti.length === 1 && numeri.length === 3 && numeri[0] > 0) return [{ tipo: 'arco', centro: punti[0], raggio: numeri[0], da: numeri[1], a: numeri[2] }];
  if (s === 'PT' && punti.length) return punti.map(pos => ({ tipo: 'punto', pos }));
  return no();
}

// ---------- la tela del modulo ----------
const txedPrim = o => (o.tipo === 'punto' ? [] : TIPI[o.tipo].primitive(o, null));
// txedReticolo(raggio) -> gli spostamenti delle copie vicine
const txedReticolo = n => { const { largo, alto, sfalso } = TXED.def, f = []; for (let j = -n; j <= n; j++) for (let i = -n - 1; i <= n + 1; i++) if (i || j) f.push([i * largo + j * (sfalso || 0), j * alto]); return f; };
function txedVistaDi(tela) {
  const { largo, alto } = TXED.def, L = tela.clientWidth, A = tela.clientHeight;
  if (!TXED.vista || TXED.vista.largo !== L || TXED.vista.alto !== A) TXED.vista = { ...vistaNuova(), largo: L, alto: A, giro: 0, cx: largo / 2, cy: alto / 2, zoom: Math.min(L / largo, A / alto) * 0.66 };
  return TXED.vista;
}
// ciò a cui ci si aggancia: angoli e metà del modulo, estremi, metà e centri dei segni, anche nelle copie vicine
function txedAgganci() {
  const { largo: W_, alto: H, sfalso: s = 0, oggetti = [] } = TXED.def, suoi = oggetti.flatMap(o => (o.tipo === 'linea' ? [o.da, o.a, pMedio(o.da, o.a)] : o.tipo === 'polilinea' ? o.punti : o.tipo === 'punto' ? [o.pos] : o.tipo === 'arco' ? [o.centro, pPolare(o.centro, o.raggio, o.da), pPolare(o.centro, o.raggio, o.a)] : [o.centro, ...[0, 90, 180, 270].map(a => pPolare(o.centro, o.raggio, a))]));
  const bordo = [[0, 0], [W_, 0], [0, H], [W_, H], [W_ / 2, 0], [W_ / 2, H], [0, H / 2], [W_, H / 2], [W_ / 2, H / 2], [s, H], [W_ + s, H]];
  return [...bordo, ...suoi, ...(suoi.length < 600 ? txedReticolo(1).flatMap(d => suoi.map(p => pSomma(p, d))) : [])];
}
function txedAggancia(p) {
  const v = TXED.vista;
  if (!TXED.aggancio) return { p: p.map(txedTondo), genere: '' };
  let scelto = null, minima = 9 / v.zoom;
  for (const q of [...txedAgganci(), ...TXED.punti]) { const d = pDist(p, q); if (d < minima) { minima = d; scelto = q; } }
  const g = TXED.griglia;
  return scelto ? { p: scelto.map(txedTondo), genere: 'segno' } : { p: g > 0 ? p.map(x => txedTondo(Math.round(x / g) * g)) : p.map(txedTondo), genere: g > 0 ? 'griglia' : '' };
}
function txedSotto(p) {
  let scelto = -1, minima = 8 / TXED.vista.zoom;
  TXED.def.oggetti.forEach((o, i) => { const d = o.tipo === 'punto' ? pDist(o.pos, p) : txedPrim(o).reduce((m, x) => Math.min(m, primDistanza(x, p)), Infinity); if (d < minima) { minima = d; scelto = i; } });
  return scelto;
}
// l'oggetto che nascerebbe dai punti dati; null se non bastano o se non fanno una figura
function txedFigura(punti) {
  const [a, b, c] = punti, t = TXED.strumento;
  if (t === 'punto') return a ? { tipo: 'punto', pos: a } : null;
  if (!b || pDist(a, b) < 1e-9) return null;
  if (t === 'linea') return { tipo: 'linea', da: a, a: b };
  if (t === 'spezzata') return { tipo: 'polilinea', punti, chiusa: false };
  if (t === 'rettangolo') return Math.abs(a[0] - b[0]) > 1e-9 && Math.abs(a[1] - b[1]) > 1e-9 ? { tipo: 'polilinea', punti: rqAngoli(rqDaPunti([a, b])), chiusa: true } : null;
  if (t === 'cerchio') return { tipo: 'cerchio', centro: a, raggio: pDist(a, b) };
  if (t !== 'arco') return null;
  if (!c) return { tipo: 'linea', da: a, a: b };
  const D = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), q = p => p[0] * p[0] + p[1] * p[1];
  if (Math.abs(D) < 1e-12) return null;
  const centro = [(q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / D, (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / D], gradi = p => aNorma(Math.atan2(p[1] - centro[1], p[0] - centro[0]) * 180 / Math.PI), sinistra = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
  return { tipo: 'arco', centro, raggio: pDist(centro, a), da: gradi(sinistra ? a : c), a: gradi(sinistra ? c : a) };
}
const TXED_SERVONO = { linea: 2, rettangolo: 2, cerchio: 2, arco: 3, punto: 1 };
function txedMetti(p) {
  const t = TXED.strumento, u = TXED.punti[TXED.punti.length - 1];
  if (u && pUguali(u, p, 1e-9)) { if (t === 'spezzata') txedFinisci(); return; }
  if (t === 'spezzata' && TXED.punti.length > 2 && pUguali(TXED.punti[0], p, 1e-9)) { const punti = TXED.punti; TXED.punti = []; return void txedAggiungi([{ tipo: 'polilinea', punti, chiusa: true }]); }
  TXED.punti = [...TXED.punti, p];
  if (TXED.punti.length < (TXED_SERVONO[t] || Infinity)) return void txedTela();
  const figura = txedFigura(TXED.punti); TXED.punti = [];
  if (figura) txedAggiungi([figura]); else { avviso('Con quei punti non nasce una figura'); txedTela(); }
}
function txedFinisci() { const figura = TXED.strumento === 'spezzata' ? txedFigura(TXED.punti) : null; TXED.punti = []; if (figura) txedAggiungi([figura]); else txedTela(); }
const txedModificabile = () => Array.isArray(TXED.def.oggetti);

function txedPuntatore(tela) {
  const dove = e => { const r = tela.getBoundingClientRect(); return vistaMondo(txedVistaDi(tela), [e.clientX - r.left, e.clientY - r.top]); };
  tela.addEventListener('pointerdown', e => {
    tela.focus({ preventScroll: true });
    const mondo = dove(e), v = TXED.vista;
    if (e.button === 1 || (e.button === 0 && e.altKey)) { TXED.presa = { genere: 'vista', da: [e.clientX, e.clientY], cx: v.cx, cy: v.cy }; tela.setPointerCapture(e.pointerId); return e.preventDefault(); }
    if (e.button !== 0 || !txedModificabile()) return;
    tela.setPointerCapture(e.pointerId);
    if (TXED.strumento === 'scegli') {
      const i = txedSotto(mondo);
      if (i < 0) { if (!e.shiftKey) TXED.scelti = new Set(); TXED.presa = null; return void txedDisegna(); }
      if (e.shiftKey) { if (TXED.scelti.has(i)) TXED.scelti.delete(i); else TXED.scelti.add(i); } else if (!TXED.scelti.has(i)) TXED.scelti = new Set([i]);
      TXED.presa = { genere: 'sposta', da: txedAggancia(mondo).p, verso: [0, 0] };
      return void txedDisegna();
    }
    const { p } = txedAggancia(mondo);
    TXED.presa = { genere: 'punto', da: [e.clientX, e.clientY] };
    txedMetti(p);
  });
  tela.addEventListener('pointermove', e => {
    const mondo = dove(e), presa = TXED.presa;
    if (presa && presa.genere === 'vista') { TXED.vista.cx = presa.cx - (e.clientX - presa.da[0]) / TXED.vista.zoom; TXED.vista.cy = presa.cy + (e.clientY - presa.da[1]) / TXED.vista.zoom; return void txedTela(); }
    TXED.mouse = txedAggancia(mondo);
    if (presa && presa.genere === 'sposta') presa.verso = pDiff(TXED.mouse.p, presa.da);
    txedTela();
  });
  tela.addEventListener('pointerup', e => {
    const presa = TXED.presa; TXED.presa = null;
    if (!presa) return;
    if (presa.genere === 'sposta' && Math.hypot(...presa.verso) > 1e-9) return void txedMuovi(matTrasla(...presa.verso));
    // premuto, trascinato e lasciato: è come due clic
    if (presa.genere === 'punto' && TXED.punti.length && Math.hypot(e.clientX - presa.da[0], e.clientY - presa.da[1]) > 8) txedMetti(txedAggancia(dove(e)).p);
  });
  tela.addEventListener('pointerleave', () => { if (!TXED.presa) { TXED.mouse = null; txedTela(); } });
  tela.addEventListener('dblclick', () => { if (TXED.strumento === 'spezzata') txedFinisci(); });
  tela.addEventListener('wheel', e => { e.preventDefault(); const v = txedVistaDi(tela), m = dove(e), k = Math.exp(-e.deltaY * 0.0015); v.zoom *= k; v.cx = m[0] - (m[0] - v.cx) / k; v.cy = m[1] - (m[1] - v.cy) / k; txedTela(); }, { passive: false });
}
function txedTasto(e) {
  const ctrl = e.ctrlKey || e.metaKey, tasto = e.key.toLowerCase(), campo = e.target.matches('input, select, textarea');
  if (ctrl && !campo && (tasto === 'z' || tasto === 'y')) { e.preventDefault(); e.stopPropagation(); return tasto === 'y' || e.shiftKey ? txedRipeti() : txedAnnulla(); }
  if (campo || e.target.closest('dialog')) return;
  const g = (TXED.griglia || txedPasso(TXED.def)) * (e.shiftKey ? 5 : 1), verso = { ArrowLeft: [-g, 0], ArrowRight: [g, 0], ArrowUp: [0, g], ArrowDown: [0, -g] }[e.key];
  if (e.key === 'Escape' && (TXED.punti.length || TXED.scelti.size)) { e.preventDefault(); e.stopPropagation(); TXED.punti = []; TXED.scelti = new Set(); return txedDisegna(); }
  if (e.key === 'Enter' && TXED.punti.length) { e.preventDefault(); return txedFinisci(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && TXED.scelti.size) { e.preventDefault(); return txedTogli(); }
  if (verso && TXED.scelti.size && e.target.id === 'txed-tela') { e.preventDefault(); txedMuovi(matTrasla(...verso)); }
}

// txedTela(): ridipinge il modulo; txedProva(): la texture ripetuta. Le altre parti non cambiano.
function txedTela() {
  const tela = document.getElementById('txed-tela');
  if (!tela || !TXED.def) return;
  const v = txedVistaDi(tela), d = TXED.def, { largo, alto, sfalso = 0 } = d, presa = TXED.presa, dpr = Math.max(1, devicePixelRatio || 1), c = tela.getContext('2d');
  if (tela.width !== Math.round(v.largo * dpr) || tela.height !== Math.round(v.alto * dpr)) { tela.width = Math.round(v.largo * dpr); tela.height = Math.round(v.alto * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.setLineDash([]);
  c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, v.largo, v.alto);
  const S = p => vistaSchermo(v, p), linea = (...punti) => { c.beginPath(); punti.forEach((p, i) => { const [x, y] = S(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); };
  const g = TXED.griglia;
  if (g > 0 && g * v.zoom >= 5) {
    c.fillStyle = colore('--contorno');
    for (let x = Math.ceil(vistaMondo(v, [0, 0])[0] / g) * g; S([x, 0])[0] < v.largo; x += g) for (let y = Math.ceil(vistaMondo(v, [0, v.alto])[1] / g) * g; S([0, y])[1] > 0; y += g) { const [X, Y] = S([x, y]); c.fillRect(X - 0.5, Y - 0.5, 1, 1); }
  }
  const punto = (p, r = 2) => { const [x, y] = S(p); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  const dipingi = (o, stile, d = null) => { c.globalAlpha = stile.alfa || 1; if (o.tipo === 'punto') { c.fillStyle = stile.colore; punto(d ? pSomma(o.pos, d) : o.pos, stile.largo + 1); } else for (const x of txedPrim(d ? oggettoTrasformato(null, o, matTrasla(...d)) : o)) { traccia(c, x, v, stile); } c.globalAlpha = 1; c.setLineDash([]); };
  // le copie intorno, tenui, per vedere come si chiude il disegno
  if (d.oggetti && d.oggetti.length < 400) for (const s of txedReticolo(1)) for (const o of d.oggetti) { const x = { colore: colore('--testo-2'), largo: 1, tratto: [], alfa: 0.38 }; if (o.tipo === 'punto') dipingi(o, x, s); else { c.globalAlpha = 0.38; for (const y of txedPrim(oggettoTrasformato(null, o, matTrasla(...s)))) { traccia2(c, y, v, x); } c.globalAlpha = 1; } }
  if (d.righe) for (const [a, b] of txedRighe()) { c.strokeStyle = colore('--ink-nero'); c.lineWidth = 1.2; linea(a, b); }
  c.strokeStyle = colore('--accento-testo'); c.lineWidth = 1.5; c.setLineDash([6, 4]);
  linea([0, 0], [largo, 0], [largo, alto], [0, alto], [0, 0]);
  if (sfalso) { c.lineWidth = 1; c.setLineDash([2, 4]); linea([sfalso, alto], [sfalso, alto * 2], [largo + sfalso, alto * 2], [largo + sfalso, alto]); }
  if (TXED.simmetria) { c.lineWidth = 1; c.setLineDash([10, 4, 2, 4]); if (TXED.simmetria.includes('x')) linea([largo / 2, -alto * 0.05], [largo / 2, alto * 1.05]); if (TXED.simmetria.includes('y')) linea([-largo * 0.05, alto / 2], [largo * 1.05, alto / 2]); }
  c.setLineDash([]);
  (d.oggetti || []).forEach((o, i) => { const scelto = TXED.scelti.has(i), mosso = scelto && presa && presa.genere === 'sposta'; dipingi(o, { colore: colore(scelto ? '--evidenza' : '--ink-nero'), largo: scelto ? 2.4 : 1.6, tratto: [] }, mosso ? presa.verso : null); });
  // la figura che sta nascendo
  if (TXED.punti.length) {
    const figura = txedFigura([...TXED.punti, ...(TXED.mouse ? [TXED.mouse.p] : [])]), stile = { colore: colore('--evidenza'), largo: 1.6, tratto: [5, 4] };
    if (figura) dipingi(figura, stile);
    c.fillStyle = colore('--evidenza'); TXED.punti.forEach(p => punto(p, 3));
  }
  if (TXED.mouse && TXED.strumento !== 'scegli' && d.oggetti) { const [x, y] = S(TXED.mouse.p); c.strokeStyle = colore('--evidenza'); c.lineWidth = 1.5; c.strokeRect(x - 4.5, y - 4.5, 9, 9); }
  const stato = document.getElementById('txed-stato');
  if (stato) stato.textContent = d.righe ? 'Questa texture è fatta di famiglie di rette: qui si cambiano nome, categoria e misura' : (TXED.mouse ? txedPunto(TXED.mouse.p) + ' ' + txedUnita() + (TXED.mouse.genere === 'segno' ? ', agganciato' : '') + '. ' : '') + TXED_DETTO[TXED.strumento];
}
// come traccia, senza toccare la trasparenza
function traccia2(c, x, v, stile) { const alfa = c.globalAlpha; c.strokeStyle = stile.colore; c.lineWidth = stile.largo; c.setLineDash([]); c.beginPath(); if (x.p === 'linea') tracciaGiro(c, v, x.punti, x.archi, x.chiusa); else { const [X, Y] = vistaSchermo(v, x.c); c.arc(X, Y, x.r * v.zoom, x.p === 'cerchio' ? 0 : -x.da * Math.PI / 180, x.p === 'cerchio' ? Math.PI * 2 : -x.a * Math.PI / 180, x.p !== 'cerchio'); } c.globalAlpha = alfa; c.stroke(); }
const txedRighe = () => { const def = txedBuona(); return def ? libRetteTratti(texRette(def, { fattore: def.misura === 'carta' ? 10 : 1, carta: false }, 1, 0), { contorno: rqAngoli({ x1: -def.largo, y1: -def.alto, x2: def.largo * 2, y2: def.alto * 2 }) }, 0) : []; };
function txedProva() {
  const tela = document.getElementById('txed-prova'), nota = document.getElementById('txed-nota');
  if (!tela || !TXED.def) return;
  const largo = tela.clientWidth, alto = tela.clientHeight, def = txedBuona(), lucido = docLucido(W.doc, W.doc.corrente), base = { largo, alto, stile: { colore: lucido.colore } };
  if (!def) { texDipingi(tela, [], { ...base, zoom: 1, centro: [0, 0] }); nota.textContent = TXED.guasto === 'il modulo è vuoto, o ha troppi segni' ? (TXED.def.oggetti || []).length ? 'Troppi segni in un modulo solo' : 'Il modulo è vuoto: disegna qualcosa, o parti da un modello' : 'Non va: ' + TXED.guasto; return; }
  const vicino = TXED.prova === 'vicino', carta = def.misura === 'carta', k = carta ? 0.1 : 1, lato = Math.max(def.largo, def.alto, 2.2 * Math.min(def.largo, def.alto)) * k * 2.8;
  // da vicino: qualche modulo, qualunque sia la misura; com'è stampata: un pezzo di foglio alla scala del disegno, 4 punti per millimetro
  const L = vicino ? lato * Math.max(1, largo / alto) : largo / 4 * W.doc.scala / 1000, A = L * alto / largo, contorno = [[0, 0], [L, 0], [L, A], [0, A]], o = { tipo: 'tratteggio', contorno, angolo: 0, texture: def.nome, fattore: 1, carta: vicino ? false : carta, prova: def, partenza: [0, 0] };
  const scala = vicino ? L * 1000 / 150 : W.doc.scala, doc = { ...W.doc, scala, texture: { PROVA: def } };
  texDipingi(tela, TIPI.tratteggio.primitive(o, doc), { ...base, zoom: largo / L, centro: [L / 2, A / 2], penna: vicino ? 1.2 : lucido.penna * 4 });
  const f = texFamiglie(def), detto = vicino ? '' : texDetta(doc, o);
  nota.textContent = (detto ? detto + '. ' : '') + 'Modulo ' + texModuloTesto(def) + (vicino ? '' : ', stampata a 1:' + W.doc.scala) + '. ' + (f.sciolti.length ? 'Ha curve, o tratti che non si ripetono: nei DXF si scrive a pezzi.' : 'Tutta di tratti dritti: nei DXF è un motivo vero.');
}

// ---------- la schermata ----------
function txedDisegna() {
  const nodo = TXED.nodo, d = TXED.def;
  if (!nodo || !nodo.isConnected || !d) return;
  const u = txedUnita(), riprendi = campoTieni(nodo), libera = txedModificabile(), scelti = txedScelti();
  const riquadro = (etichetta, id, controllo, classe = '') => el('div.txed-campo' + classe, {}, el('label.etichetta', { for: id, testo: etichetta }), controllo);
  const casella = (id, valore, scrivi, altro = {}) => el('input.casella', { type: 'text', id, value: valore, autocomplete: 'off', onchange: e => scrivi(e.target.value, e.target), ...altro });
  const numero = (id, valore, buono, scrivi, errore, altro) => casella(id, txedNumero(valore), (t, campo) => { const n = leggiNumero(t); if (buono(n)) scrivi(n); else { avviso(errore); campo.value = txedNumero(valore); } }, { inputmode: 'decimal', ...altro });
  const menu = (id, voci, ora, scrivi, altro = {}) => el('select.casella', { id, onchange: e => scrivi(e.target.value), ...altro }, voci.map(([valore, testo]) => el('option', { value: valore, testo, selected: valore === ora })));
  const tasto = (id, testo, fai, { premuto, spento = false, titolo } = {}) => el('button', { type: 'button', id: 'txed-' + id, testo, title: titolo || testo, disabled: spento, 'aria-pressed': premuto === undefined ? false : String(premuto), onclick: fai });
  const modello = d.modello && TEX_MODELLI[d.modello.tipo] ? d.modello : null, positivo = n => n > 0;
  const tela = libera || d.righe ? el('canvas', { id: 'txed-tela', tabindex: '0', role: 'img', 'aria-label': 'Il modulo della texture. I segni si scrivono anche nella casella sotto', 'data-strumento': TXED.strumento }) : null;
  if (tela) txedPuntatore(tela);
  nodo.replaceChildren(...[
    el('div.txed-riga', {},
      riquadro('Nome', 'txed-nome', casella('txed-nome', d.titolo, t => txedCambia(x => { x.titolo = t.trim(); }), { placeholder: 'Per esempio Gres 30 x 60', maxlength: 60 }), '.largo'),
      riquadro('Categoria', 'txed-categoria', menu('txed-categoria', TEX_CATEGORIE, d.categoria, c => txedCambia(x => { x.categoria = c; })), '.largo'),
      el('div.txed-campo.misura', {}, el('span.etichetta', {}, 'Misura', info('texture-misura')), segmenti('txed-misura', 'Misura della texture', [['vera', 'Vera, m'], ['carta', 'Carta, mm']], d.misura, v => { if (v === d.misura) return; txedCambia(x => { const { nome, ...nuova } = texConMisura({ ...x }, v); for (const c of Object.keys(x)) delete x[c]; Object.assign(x, JSON.parse(JSON.stringify(nuova, (c, y) => (typeof y === 'number' ? txedTondo(y) : y)))); }); TXED.vista = null; TXED.griglia = txedPasso(TXED.def); })),
      riquadro('Parti da', 'txed-modello', menu('txed-modello', [['', modello || !libera ? 'Vuota' : 'Disegno a mano'], ...Object.entries(TEX_MODELLI).map(([id, m]) => [id, m.titolo])], modello ? modello.tipo : '', t => { if (t) return txedModello(t); txedCambia(x => { delete x.righe; x.oggetti = []; }, { disegnato: true }); }), '.largo')),
    modello ? el('div.txed-riga', { id: 'txed-parametri', role: 'group', 'aria-label': 'Misure del modello' }, Object.entries(TEX_MODELLI[modello.tipo].misure).map(([c, m]) => riquadro(m.titolo + (m.uno || m.parte ? '' : m.gradi ? ', gradi' : ', ' + u), 'txed-m-' + c, numero('txed-m-' + c, modello[c], n => Number.isFinite(n) && (n > 0 || m.zero || m.parte || m.gradi), n => { const { tipo, ...misure } = modello; txedModello(tipo, { ...misure, [c]: n }); }, 'Serve un numero più grande di zero')))) : null,
    el('div.txed-piano', {},
      el('div.txed-riquadro', {}, el('h2', { testo: 'Modulo' }),
        libera ? el('div.txed-strumenti', { role: 'group', 'aria-label': 'Strumenti' }, TXED_STRUMENTI.map(([id, testo]) => tasto('s-' + id, testo, () => { TXED.strumento = id; TXED.punti = []; if (id !== 'scegli') TXED.scelti = new Set(); txedDisegna(); }, { premuto: TXED.strumento === id, titolo: TXED_DETTO[id] }))) : null,
        libera ? el('div.txed-strumenti', { role: 'group', 'aria-label': 'Griglia, aggancio e simmetria' },
          tasto('aggancio', 'Aggancio', () => { TXED.aggancio = !TXED.aggancio; txedDisegna(); }, { premuto: TXED.aggancio, titolo: 'Aggancia a griglia, angoli, estremi, metà e centri' }),
          el('label', {}, 'Griglia', numero('txed-griglia', TXED.griglia, n => n >= 0, n => { TXED.griglia = n; txedDopo(txedDisegna); }, 'Serve un passo, o zero per spegnerla', { 'aria-label': 'Passo della griglia, in ' + (u === 'm' ? 'metri' : 'millimetri') })),
          el('label', {}, 'Simmetria', menu('txed-simmetria', [['', 'Nessuna'], ['x', 'Destra e sinistra'], ['y', 'Sopra e sotto'], ['xy', 'Tutte e due']], TXED.simmetria, s => { TXED.simmetria = s; txedDopo(txedDisegna); }, { 'aria-label': 'Simmetria dei segni nuovi' }))) : null,
        tela, el('p.txed-stato', { id: 'txed-stato', role: 'status' }),
        el('div.txed-riga', {}, riquadro('Larghezza, ' + u, 'txed-largo', numero('txed-largo', d.largo, positivo, n => txedCambia(x => { x.largo = n; }, { disegnato: true }), 'Serve una misura più grande di zero', { disabled: !libera })), riquadro('Altezza, ' + u, 'txed-alto', numero('txed-alto', d.alto, positivo, n => txedCambia(x => { x.alto = n; }, { disegnato: true }), 'Serve una misura più grande di zero', { disabled: !libera })),
          riquadro('Sfalsamento, ' + u, 'txed-sfalso', numero('txed-sfalso', d.sfalso || 0, Number.isFinite, n => txedCambia(x => { x.sfalso = n; }, { disegnato: true }), 'Serve un numero', { disabled: !libera, title: 'Di quanto ogni fila è spostata rispetto a quella sotto' })))),
      el('div.txed-riquadro', {}, el('h2', { testo: 'Ripetuta' }), el('div.txed-strumenti', { role: 'group', 'aria-label': 'Come vederla' }, tasto('vicino', 'Da vicino', () => { TXED.prova = 'vicino'; txedDisegna(); }, { premuto: TXED.prova === 'vicino' }), tasto('stampata', 'Come stampata a 1:' + W.doc.scala, () => { TXED.prova = 'stampa'; txedDisegna(); }, { premuto: TXED.prova !== 'vicino' })),
        el('canvas', { id: 'txed-prova', role: 'img', 'aria-label': 'La texture ripetuta' }), el('p.txed-stato', { id: 'txed-nota', role: 'status' }))),
    libera ? el('div.txed-riquadro', {},
      el('div.txed-strumenti', { role: 'group', 'aria-label': 'Segni scelti' }, el('span.etichetta', { testo: scelti.length ? conta(scelti.length, 'segno scelto', 'segni scelti') : conta(d.oggetti.length, 'segno', 'segni') }), tasto('tutti', 'Scegli tutti', () => { TXED.strumento = 'scegli'; TXED.scelti = new Set(d.oggetti.map((o, i) => i)); txedDisegna(); }, { spento: !d.oggetti.length }),
        tasto('copia', 'Copia accanto', () => txedMuovi(matTrasla(TXED.griglia || txedPasso(d), 0), true), { spento: !scelti.length }), tasto('specchia-x', 'Specchia in orizzontale', () => txedMuovi(txedSpecchio('x')), { spento: !scelti.length }), tasto('specchia-y', 'Specchia in verticale', () => txedMuovi(txedSpecchio('y')), { spento: !scelti.length }),
        tasto('ruota', 'Ruota di 90', () => txedMuovi(matRuota(90, [d.largo / 2, d.alto / 2])), { spento: !scelti.length }), tasto('togli', 'Togli', txedTogli, { spento: !scelti.length })),
      el('div.txed-scrivi', {}, el('input.casella', { type: 'text', id: 'txed-scrivi', autocomplete: 'off', 'aria-label': 'Scrivi un segno', placeholder: scelti.length === 1 ? 'Riscrivi il segno scelto, poi Invio' : 'Scrivi un segno: L 0;0 0,60;0   PL   REC   C 0,30;0,30 0,10   A   PT', value: scelti.length === 1 ? txedScrivi(d.oggetti[scelti[0]]) : '',
        onkeydown: e => { if (e.key !== 'Enter' || !e.target.value.trim()) return; e.preventDefault(); let nuovi; try { nuovi = txedLeggi(e.target.value); nuovi.map(txedPulito); } catch (x) { return void avviso(/^Scrivi/.test(x.message) ? x.message : 'Quel segno non va', { durata: 5 }); } e.target.value = ''; const solo = txedScelti(); if (solo.length === 1) txedCambia(x => { x.oggetti.splice(solo[0], 1, ...nuovi.map(txedPulito)); }, { disegnato: true }); else txedAggiungi(nuovi); } }), info('texture-editor')),
      d.oggetti.length ? el('ul.txed-elenco', { 'aria-label': 'I segni del modulo' }, d.oggetti.slice(0, 200).map((o, i) => el('li', {}, el('button', { type: 'button', id: 'txed-o-' + i, 'aria-pressed': String(TXED.scelti.has(i)), testo: txedScrivi(o), onclick: e => { TXED.strumento = 'scegli'; if (e.shiftKey || e.ctrlKey) { if (TXED.scelti.has(i)) TXED.scelti.delete(i); else TXED.scelti.add(i); } else TXED.scelti = new Set([i]); txedDisegna(); } })))) : null) : null,
    el('div.azioni.txed-fine', {}, el('button.btn', { type: 'button', id: 'txed-annulla', testo: 'Annulla', title: 'Annulla l\'ultimo passo dell\'editor (Ctrl+Z)', disabled: !TXED.passi.length, onclick: txedAnnulla }), el('button.btn', { type: 'button', id: 'txed-ripeti', testo: 'Ripeti', title: 'Ripeti (Ctrl+Y)', disabled: !TXED.avanti.length, onclick: txedRipeti }),
      el('button.btn', { type: 'button', id: 'txed-esci', testo: 'Esci', onclick: txedEsci }), el('button.btn', { type: 'button', id: 'txed-tieni', testo: 'Salva fra le personali', title: 'La mette nel disegno e la tiene pronta per tutti gli altri', onclick: () => txedSalva(true) }), el('button.btn.principale', { type: 'button', id: 'txed-salva', testo: 'Salva nel disegno', onclick: () => txedSalva(false) }))].filter(Boolean));
  riprendi();
  txedTela(); txedProva();
}
addEventListener('resize', () => { if (TXED.nodo && TXED.nodo.isConnected) { txedTela(); txedProva(); } });
alla('tema', () => { if (TXED.nodo && TXED.nodo.isConnected) { txedTela(); txedProva(); } });
function txedSalva(personale) {
  const titolo = TXED.def.titolo.trim(), codice = TXED.codice || texChiave(titolo);
  if (!titolo || !codice) { avviso('Dai un nome alla texture'); return void document.getElementById('txed-nome').focus(); }
  if (!txedBuona()) return void avviso(TXED.def.oggetti && !TXED.def.oggetti.length ? 'Il modulo è vuoto' : 'Non va: ' + TXED.guasto, { durata: 5 });
  if (!TXED.codice && texEsiste(codice)) { avviso('C\'è già una texture ' + codice + ': scegli un altro nome', { durata: 5 }); return void document.getElementById('txed-nome').focus(); }
  if (personale && Object.hasOwn(TEX_PRONTE, codice)) return void avviso('È il nome di una texture pronta: per tenerla fra le personali duplicala con un altro nome', { durata: 6 });
  const esito = faiComando('texturecrea', { nome: codice, titolo, categoria: TXED.def.categoria, misura: TXED.def.misura, definizione: JSON.stringify({ ...TXED.def, titolo }) }, 'pannello');
  if (!esito.ok) return;
  if (personale) { if (!texPersonale({ azione: 'salva', texture: codice }).ok) { TXED.codice = codice; TXED.partenza = txedStato(); return; } } else avviso(esito.messaggio);
  Object.assign(TEX_ULTIMI, { texture: 'texture:' + codice, scala: 1, angolo: undefined, misura: undefined });
  TEX_STATO.scelta = 'texture:' + codice; TEX_STATO.categoria = personale ? 'personali' : 'disegno'; TEX_STATO.cerca = '';
  texRecente('texture:' + codice);
  txedChiudi();
  if (dispDesktop()) texApriChiudi(true);
  location.hash = '#'; notizia('texture');
}
