// AREA DI DISEGNO: due tele sovrapposte. Sotto il disegno (griglia, sottofondi, oggetti, proposta, selezione), che si rifà solo
// quando qualcosa cambia; sopra ciò che segue il mouse (mirino, anteprima del comando, sovrapposizioni dei moduli).
// Qui arrivano anche i gesti del puntatore, che diventano eventi per chi si è registrato con puntatore() (54-registri.js).
const PRESA = 6;   // a quanti pixel dal segno un clic prende un oggetto

// I passi degli aiuti al disegno, scelti con il clic destro sulla loro icona nella barra di stato (D.imp.passi, preferenze di questo dispositivo).
//   griglia   in metri; 0: automatica, prende il passo tondo che si legge bene a quell'ingrandimento
//   snap      in metri: il punto va ai suoi multipli
//   polare    in gradi: le direzioni guidate sono i suoi multipli
const PASSI = { griglia: { partenza: 0, min: 0.001, max: 1000 }, snap: { partenza: 0.05, min: 0.001, max: 1000 }, polare: { partenza: 45, min: 1, max: 180 } };
function passoDi(id) { const v = typeof D !== 'undefined' && D && D.imp.passi ? D.imp.passi[id] : undefined; return Number.isFinite(v) && (v === 0 && id === 'griglia' || v >= PASSI[id].min && v <= PASSI[id].max) ? v : PASSI[id].partenza; }
function passoImposta(id, valore) { D.imp.passi = { ...D.imp.passi, [id]: valore }; salva(); notizia('stato', id); }
// passoTesto(0.05) -> '5 cm'     passoTesto(1) -> '1,00 m'     un passo si legge in centimetri finché è un numero tondo di centimetri sotto il metro
const passoTesto = m => { const cm = arrotonda(m * 100, 4); return m < 1 && Number.isInteger(cm) ? cm + ' cm' : m < 1 ? misura(cm) + ' cm' : misura(m) + ' m'; };
const passoGradi = g => (Number.isInteger(g) ? String(g) : misura(g)) + (g === 1 ? ' grado' : ' gradi');

const AREA = { tela: null, sopra: null, c: null, cs: null, dpr: 1, colori: {}, daFare: false, daFareSopra: false,
  schermo: null, mondo: null, punto: null,   // il puntatore: in pixel, nel disegno, e dopo SNAP, ORTO e agganci
  spazio: false, mossoConSpazio: false, giu: null, trascina: null, tocchi: new Map(), pizzico: null, immagini: new Map() };

// colore('--tavolo') -> il valore di un ruolo del tema, com'è adesso. inchiostro('azzurro') -> il colore di un inchiostro o di un colore scritto nei dati.
function colore(ruolo) { return AREA.colori[ruolo] || (AREA.colori[ruolo] = getComputedStyle(document.documentElement).getPropertyValue(ruolo).trim()); }
function inchiostro(nome) {
  if (INCHIOSTRI.includes(nome)) return colore('--ink-' + nome);
  // un colore arrivato da un file: si tiene, salvo quando sul tavolo di adesso non si vedrebbe
  const luce = esa => { const [r, g, b] = [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const [chiaro, scuro] = [luce(nome), luce(colore('--tavolo'))].sort((a, b) => b - a);
  return (chiaro + 0.05) / (scuro + 0.05) < 1.6 ? colore('--ink-nero') : nome;
}

function areaCostruisci(contenitore) {
  AREA.tela = el('canvas', { id: 'tela', 'aria-hidden': 'true' });
  AREA.sopra = el('canvas', { id: 'tela-sopra', tabindex: '0', role: 'img', 'aria-label': 'Area di disegno' });
  contenitore.append(AREA.tela, AREA.sopra);
  AREA.c = AREA.tela.getContext('2d'); AREA.cs = AREA.sopra.getContext('2d');
  new ResizeObserver(areaMisura).observe(contenitore);
  const t = AREA.sopra;
  t.addEventListener('pointerdown', puntatoreGiu);
  t.addEventListener('pointermove', puntatoreMosso);
  t.addEventListener('pointerup', puntatoreSu);
  t.addEventListener('pointercancel', puntatoreSu);
  t.addEventListener('pointerleave', () => { if (!AREA.giu) { AREA.schermo = AREA.mondo = AREA.punto = null; emetti('fuori', null, [0, 0]); ridisegnaSopra(); } });
  // Il disegno si sposta con i puntatori: senza questo, dopo un trascinamento veloce il browser crede a uno scorrimento con inerzia e usa
  // il tocco seguente per fermarlo, anche se cade su un pulsante, che così non risponde
  t.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  t.addEventListener('wheel', e => { e.preventDefault(); emetti('rotella', e, posto(e), { delta: e.deltaY }); }, { passive: false });
  t.addEventListener('dblclick', e => emetti('doppio', e, posto(e)));
  t.addEventListener('auxclick', e => { if (e.button === 1 && e.detail === 2) emetti('doppio', e, posto(e)); });
  t.addEventListener('contextmenu', e => { e.preventDefault(); emetti('destro', e, posto(e)); });
  for (const nome of ['documento', 'selezione', 'vista', 'proposta', 'aperto', 'stato', 'modo', 'tavola']) alla(nome, ridisegna);
  alla('tema', () => { AREA.colori = {}; ridisegna(); });
  alla('comando', ridisegnaSopra);
  areaMisura();
}
// le tele seguono la misura del loro riquadro; la vista sa quanto è grande l'area
function areaMisura() {
  const r = AREA.tela.parentNode.getBoundingClientRect();
  if (!r.width || !r.height) return;
  AREA.dpr = devicePixelRatio || 1;
  for (const tela of [AREA.tela, AREA.sopra]) { tela.width = Math.round(r.width * AREA.dpr); tela.height = Math.round(r.height * AREA.dpr); }
  if (W) { W.vista.largo = r.width; W.vista.alto = r.height; }
  ridisegna();
}
// ridisegna(): rifà il disegno al prossimo fotogramma (più richieste insieme costano un solo disegno). ridisegnaSopra(): solo la tela di sopra.
function ridisegna() { AREA.daFare = true; ridisegnaSopra(); }
function ridisegnaSopra() {
  if (AREA.daFareSopra) return;
  AREA.daFareSopra = true;
  requestAnimationFrame(() => {
    AREA.daFareSopra = false;
    if (!W || !AREA.tela || document.body.dataset.vista !== 'lavoro') return;
    if (W.vista.largo !== AREA.tela.width / AREA.dpr) { W.vista.largo = AREA.tela.width / AREA.dpr; W.vista.alto = AREA.tela.height / AREA.dpr; }
    if (AREA.daFare) { AREA.daFare = false; resaTela(); }   // 56-resa.js
    if (W.tavola) tavConCarta(disegnaSopra); else disegnaSopra();
  });
}

// ---------- resa ----------
const TRATTI = { continua: [], tratteggiata: [8, 5], puntinata: [2, 4], 'tratto-punto': [10, 4, 2, 4] };

// tracciaGiro(c, vista, punti, archi, chiusa): aggiunge al percorso una spezzata, con i lati curvi disegnati come archi veri
function tracciaGiro(c, v, punti, archi, chiusa) {
  const curva = !!disArchi(punti, archi), g = curva ? disGiro(punti, archi, chiusa) : { punti };
  g.punti.forEach((p, i) => {
    const [x, y] = vistaSchermo(v, p);
    if (!i) return c.moveTo(x, y);
    if (!curva || !disCurvo(g, i - 1)) return c.lineTo(x, y);
    const t = disTondo(g.punti[i - 1], p, g.archi[i - 1]), [cx, cy] = vistaSchermo(v, t.c), r = t.r * v.zoom, giro = v.giro || 0;
    if (r > 1e6) return c.lineTo(x, y);   // un raggio enorme a schermo è una retta, e canvas non lo saprebbe disegnare
    c.arc(cx, cy, r, -disRad((t.orario ? t.a : t.da) + giro), -disRad((t.orario ? t.da : t.a) + giro), !t.orario);
  });
  if (chiusa) c.closePath();
}
// traccia(c, primitiva, vista, stile): disegna una primitiva. stile = { colore, largo, tratto }
function traccia(c, prim, v, stile) {
  c.strokeStyle = c.fillStyle = stile.colore;
  c.lineWidth = stile.largo;
  c.setLineDash(stile.tratto || TRATTI[prim.tipoLinea] || []);
  c.globalAlpha = prim.tenue ? 0.55 : 1;
  if (prim.p === 'testo') {
    const [x, y] = vistaSchermo(v, prim.pos), alto = prim.h * v.zoom;
    c.save(); c.translate(x, y); c.rotate(-((prim.angolo || 0) + (v.giro || 0)) * Math.PI / 180);
    if (alto < 3) { const largo = carLargo(prim.testo, alto), x0 = prim.all === 'centro' ? -largo / 2 : prim.all === 'dx' ? -largo : 0; c.fillRect(x0, -alto, largo, Math.max(1, alto)); }   // troppo piccolo per leggersi: un segno al suo posto
    else { c.font = `${alto / 0.72}px "Space Grotesk", system-ui, sans-serif`; c.textAlign = prim.all === 'centro' ? 'center' : prim.all === 'dx' ? 'right' : 'left'; c.textBaseline = 'alphabetic'; c.fillText(prim.testo, 0, 0); }
    c.restore();
    return;
  }
  c.beginPath();
  if (prim.p === 'linea') {
    tracciaGiro(c, v, prim.punti, prim.archi, prim.chiusa);
    for (const x of prim.isole || []) tracciaGiro(c, v, x.punti, x.archi, true);
    if (prim.riempi) { c.fillStyle = prim.riempi === 'pieno' ? stile.colore : colore('--campitura'); c.fill('evenodd'); }
  } else {
    const [x, y] = vistaSchermo(v, prim.c), cerchio = prim.p === 'cerchio', giro = v.giro || 0;
    c.arc(x, y, prim.r * v.zoom, cerchio ? 0 : -(prim.da + giro) * Math.PI / 180, cerchio ? Math.PI * 2 : -(prim.a + giro) * Math.PI / 180, !cerchio);
  }
  c.stroke();
}
// pennaLarga(mm, doc, vista) -> i punti dello schermo di una linea: uno, o la misura vera con PENNE acceso; le penne sottilissime (le texture) mezzo, così si distinguono sempre
const pennaLarga = (mm, doc, v) => { const minimo = mm < 0.1 ? 0.5 : 1; return statoAcceso('penne') ? Math.max(minimo, mm / 1000 * doc.scala * v.zoom) : minimo; };
// tracciaOggetto(c, doc, oggetto, vista, stile, resa): tutte le primitive di un oggetto. Senza stile vale quello dell'oggetto e del suo lucido,
// tradotto da resa(stile) -> { colore, tratto, largo }: chi disegna su un altro piano (il foglio) ne dà una sua.
function tracciaOggetto(c, doc, o, v, stile, resa = s => ({ colore: inchiostro(s.colore), tratto: TRATTI[s.tipoLinea], largo: pennaLarga(s.penna, doc, v) })) {
  const diOggetto = oggettoStile(doc, o), suo = stile || resa(diOggetto);
  for (const prim of oggettoPrimitive(doc, o)) traccia(c, prim, v, !stile && (prim.tipoLinea || prim.colore || prim.penna) ? resa(primStile(prim, diOggetto)) : suo);
}

function disegnaTela() {
  const c = AREA.c, v = W.vista, doc = W.doc, visibile = vistaRiquadro(v);
  c.setTransform(AREA.dpr, 0, 0, AREA.dpr, 0, 0);
  c.globalAlpha = 1; c.setLineDash([]);
  c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, v.largo, v.alto);
  if (statoAcceso('griglia')) disegnaGriglia(c, v, visibile);
  // sottofondi: sotto tutto il resto; con una proposta in attesa, come li lascia lei (69-sottofondi-clic.js)
  const aiuti = { vista: v, schermo: p => vistaSchermo(v, p), colore, lavoro: W, cursore: AREA.punto };
  for (const { s, di } of sclicDaRendere(W)) { const l = docLucido(di.doc, s.lucido), resa = RESE_SOTTOFONDO[s.genere]; if (s.visibile && l && l.visibile && resa) { c.save(); try { resa.disegna(c, s, { ...aiuti, lavoro: di }); } finally { c.restore(); } } }
  // oggetti, nell'ordine del disegno; con una proposta in attesa, ciò che toglie o cambia si vede nel colore della rimozione
  const proposta = W.registro.proposta, diff = proposta ? proposta.differenze() : null;
  const via = new Set(diff ? [...diff.tolti, ...diff.cambiati.map(x => x.prima)].map(o => o.id) : []);
  const nascosto = new Map(doc.lucidi.map(l => [l.id, !l.visibile]));
  resaOggetti(c, doc, indVicini(doc, visibile).filter(o => !nascosto.get(o.lucido) && rqSiToccano(oggettoIngombro(doc, o), visibile)), v, { via, stileVia: { colore: colore('--rimozione'), largo: 2, tratto: [] } });   // 56-resa.js
  if (diff) for (const o of [...diff.aggiunti, ...diff.cambiati.map(x => x.dopo)]) tracciaOggetto(c, proposta.doc, o, v, { colore: colore('--proposta'), largo: 1.6, tratto: [5, 3] });
  // selezione: gli oggetti scelti ripassati nel colore dell'evidenza, con i quadratini sui punti notevoli
  const scelti = W.selezione.elenco().map(id => docOggetto(doc, id)).filter(Boolean);
  resaScelti(c, doc, scelti, v, visibile);
  c.setLineDash([]); c.globalAlpha = 1; c.fillStyle = colore('--evidenza');
  if (scelti.length <= 200) for (const o of scelti) for (const a of TIPI[o.tipo] && TIPI[o.tipo].agganci ? TIPI[o.tipo].agganci(o, doc) : []) { const [x, y] = vistaSchermo(v, a.p); c.fillRect(x - 3, y - 3, 6, 6); }
  // gli assi, in basso a sinistra
  c.strokeStyle = c.fillStyle = colore('--testo-2'); c.lineWidth = 1.2; c.font = '10px "Space Grotesk", system-ui, sans-serif'; c.textAlign = 'left';
  c.beginPath(); c.moveTo(16, v.alto - 41); c.lineTo(16, v.alto - 16); c.lineTo(41, v.alto - 16); c.stroke();
  c.fillText('X', 45, v.alto - 13); c.fillText('Y', 13, v.alto - 46);
}
// la griglia a puntini: fra i passi tondi si prende il più fitto che tiene i puntini ad almeno 14 pixel. Con un passo scelto si parte da
// quello, e riducendo si mostra un puntino ogni 2, 5, 10...: restano sempre punti veri della griglia.
function disegnaGriglia(c, v, visibile) {
  const scelto = passoDi('griglia'), passi = scelto ? [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].map(k => k * scelto) : [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 25, 50, 100, 250, 500, 1000];
  const passo = passi.find(p => p * v.zoom >= 14);
  if (!passo) return;
  c.fillStyle = colore('--griglia');
  for (let x = Math.ceil(visibile.x1 / passo) * passo; x <= visibile.x2; x += passo) for (let y = Math.ceil(visibile.y1 / passo) * passo; y <= visibile.y2; y += passo) {
    const [sx, sy] = vistaSchermo(v, [x, y]);
    c.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 2, 2);
  }
}

function disegnaSopra() {
  const c = AREA.cs, v = W.vista, foglio = W.tavola && !W.finestra;   // foglio: si è su una tavola, fuori dalle finestre
  c.setTransform(AREA.dpr, 0, 0, AREA.dpr, 0, 0);
  c.clearRect(0, 0, v.largo, v.alto);
  // anteprima del comando in corso: ciò che nascerebbe con il cursore dov'è adesso
  if (AREA.punto) for (const fantasma of W.sessione.anteprima(AREA.punto)) {
    try { for (const prim of TIPI[fantasma.tipo].primitive(oggettoControlla(fantasma), W.finestra ? tavDocFinestra(W.doc, tavDentro(W)) : W.doc)) traccia(c, prim, v, { colore: colore('--accento-testo'), largo: 1, tratto: [4, 3] }); } catch (e) { /* un'anteprima a metà non si disegna */ }
  }
  const aiuti = { vista: v, schermo: p => vistaSchermo(v, p), colore, lavoro: W, cursore: AREA.punto };
  for (const { fn } of SOVRAPPOSIZIONI) { if (foglio && !fn.foglio) continue; c.save(); try { fn(c, aiuti); } finally { c.restore(); } }
  // mirino: due linee per tutta l'area e il quadratino di presa; passa per il punto aggiustato, così si vede dove cadrà il clic
  if (AREA.punto && document.body.dataset.modo === 'desktop' && !AREA.trascina && !(foglio && !W.sessione.attiva())) {
    const [x, y] = vistaSchermo(v, AREA.punto).map(n => Math.round(n) + 0.5);
    c.setLineDash([]); c.globalAlpha = 1; c.strokeStyle = colore('--mirino'); c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, y); c.lineTo(v.largo, y); c.moveTo(x, 0); c.lineTo(x, v.alto); c.stroke();
    c.strokeStyle = colore('--testo'); c.strokeRect(x - PRESA + 1, y - PRESA + 1, PRESA * 2 - 2, PRESA * 2 - 2);
  }
}

// Sottofondo di genere immagine: l'allegato si legge una volta e si tiene pronto. larghezza e altezza del sottofondo sono le sue misure a scala 1.
resaSottofondo({ genere: 'immagine', disegna(c, s, { vista }) {
  let pronta = AREA.immagini.get(s.allegato);
  if (!pronta) {
    AREA.immagini.set(s.allegato, pronta = { img: null });
    allegatoLeggi(s.allegato).then(a => { if (!a) return; const img = new Image(); img.onload = () => { pronta.img = img; ridisegna(); }; img.src = URL.createObjectURL(a.dati instanceof Blob ? a.dati : new Blob([a.dati], { type: a.tipo })); });
  }
  if (!pronta.img || !(s.larghezza > 0 && s.altezza > 0)) return;
  const [x, y] = vistaSchermo(vista, s.pos), k = s.scala * vista.zoom;
  c.translate(x, y); c.rotate(-s.angolo * Math.PI / 180);
  if (s.ritaglio) { c.beginPath(); s.ritaglio.forEach((p, i) => (i ? c.lineTo(p[0] * k, -p[1] * k) : c.moveTo(p[0] * k, -p[1] * k))); c.closePath(); c.clip(); }
  c.globalAlpha = s.opacita;
  c.drawImage(pronta.img, 0, -s.altezza * k, s.larghezza * k, s.altezza * k);
} });

// ---------- puntatore ----------
const posto = e => { const r = AREA.sopra.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

// emetti('clic', eventoDelBrowser, [x, y]): costruisce l'evento e lo passa a chi ascolta, in ordine, finché uno risponde true
function emetti(tipo, originale, schermo, altro = {}) {
  if (!W) return;
  const mondo = vistaMondo(W.vista, schermo), attiva = W.sessione.attiva();
  const punto = puntoAggiustato(mondo, { da: attiva && attiva.richiesta.da || null, vista: W.vista, lavoro: W, schermo });
  if (tipo !== 'fuori') { AREA.schermo = schermo; AREA.mondo = mondo; AREA.punto = punto; W.sessione.cursore = punto; }
  const evento = { tipo, schermo, mondo, punto, tasto: originale ? originale.button : 0, maiusc: !!(originale && originale.shiftKey), ctrl: !!(originale && (originale.ctrlKey || originale.metaKey)),
    alt: !!(originale && originale.altKey), tocco: !!(originale && originale.pointerType === 'touch'), originale, ...altro,
    sotto: () => oggettiNelPunto(W.doc, mondo, PRESA / W.vista.zoom)[0] || null };
  for (const { fn } of PUNTATORI) if (fn(evento) === true) break;
  if (tipo === 'muovi') notizia('puntatore', punto);
  ridisegnaSopra();
}
function puntatoreGiu(e) {
  AREA.sopra.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') {
    AREA.tocchi.set(e.pointerId, posto(e));
    if (AREA.tocchi.size === 2) { const [a, b] = [...AREA.tocchi.values()]; AREA.pizzico = { distanza: pDist(a, b), centro: pMedio(a, b) }; AREA.giu = AREA.trascina = null; notizia('pizzico'); return; }
  }
  if (e.button === 1) e.preventDefault();   // il tasto centrale trascina il disegno: niente scorrimento automatico del browser
  AREA.giu = { schermo: posto(e), tasto: e.button, mosso: false };
  emetti('giu', e, posto(e));
}
function puntatoreMosso(e) {
  const p = posto(e);
  if (e.pointerType === 'touch' && AREA.tocchi.has(e.pointerId)) {
    AREA.tocchi.set(e.pointerId, p);
    if (AREA.pizzico && AREA.tocchi.size === 2) {   // due dita: ingrandiscono e trascinano insieme
      const [a, b] = [...AREA.tocchi.values()], distanza = pDist(a, b), centro = pMedio(a, b);
      vistaSposta(W.vista, centro[0] - AREA.pizzico.centro[0], centro[1] - AREA.pizzico.centro[1]);
      if (AREA.pizzico.distanza > 0) vistaZooma(W.vista, distanza / AREA.pizzico.distanza, centro);
      AREA.pizzico = { distanza, centro };
      return notizia('vista');
    }
  }
  if (AREA.giu && pDist(p, AREA.giu.schermo) > 4) AREA.giu.mosso = true;
  emetti('muovi', e, p, { dx: e.movementX, dy: e.movementY });
}
function puntatoreSu(e) {
  AREA.tocchi.delete(e.pointerId);
  if (AREA.pizzico) { if (AREA.tocchi.size < 2) AREA.pizzico = null; return; }
  const giu = AREA.giu;
  AREA.giu = null;
  if (!giu) return;
  emetti('su', e, posto(e));
  if (!giu.mosso && giu.tasto === 0 && e.type === 'pointerup') emetti('clic', e, posto(e));
}

// Ciò che il nucleo fa con il puntatore, dopo tutti gli altri (ordine 100).
puntatore(e => {
  const s = W.sessione, v = W.vista;
  if (e.tipo === 'rotella') { vistaZooma(v, Math.exp(-Math.max(-300, Math.min(300, e.delta)) * 0.0015), e.schermo); notizia('vista'); return true; }
  if (e.tipo === 'giu' && (e.tasto === 1 || (e.tasto === 0 && (AREA.spazio || ((e.tocco || W.lettura) && !s.attiva()))))) { AREA.trascina = e.schermo; return true; }
  if (e.tipo === 'muovi' && AREA.trascina) {
    vistaSposta(v, e.schermo[0] - AREA.trascina[0], e.schermo[1] - AREA.trascina[1]);
    AREA.trascina = e.schermo; AREA.mossoConSpazio = true;
    notizia('vista');
    return true;
  }
  if (e.tipo === 'su' && AREA.trascina) { AREA.trascina = null; return true; }
  if (e.tipo === 'doppio' && e.tasto === 1) { comandoEsegui(W, 'zoom', { modo: 'estensioni' }, { fonte: 'mouse' }); return true; }
  if (e.tipo === 'destro') {   // durante un comando vale Invio, con Maiusc sceglie un aggancio per un punto solo; a riposo apre il menu (58-contesto.js)
    if (!s.attiva()) ctxDisegno(e); else if (e.maiusc && !W.lettura) ctxAgganci(e); else s.invio();
    return true;
  }
  if (e.tipo !== 'clic' || AREA.spazio) return false;
  const attiva = s.attiva(), tipo = attiva && attiva.richiesta.tipo;
  if (tipo === 'punto' || tipo === 'distanza' || tipo === 'angolo') return s.punto(e.punto), true;
  if (tipo === 'oggetto') return s.punto(e.mondo, e.sotto()), true;
  if (attiva && tipo !== 'selezione') return true;   // il comando aspetta un testo o un'opzione: il clic non fa nulla
  // selezione con un clic: quello solo; con Maiusc, o mentre un comando chiede di selezionare, si aggiunge e si toglie
  const id = e.sotto();
  if (id) { if (e.maiusc || attiva) W.selezione.inverti([id]); else W.selezione.solo([id]); }
  else if (!e.maiusc && !attiva) W.selezione.svuota();
  return true;
}, 100);

// passoVoci('snap', [0.01, 0.05], testo, domanda) -> le voci del clic destro: i passi pronti, quello in uso se è un altro, e "Altro"
function passoVoci(id, pronti, testo, { titolo, etichetta }) {
  const ora = passoDi(id), tutti = pronti.includes(ora) ? pronti : [...pronti, ora].sort((a, b) => a - b), { min, max } = PASSI[id];
  return [...tutti.map(p => ({ titolo: testo(p), segno: p === ora, fai: () => passoImposta(id, p) })), { separatore: true },
    { titolo: 'Altro passo', fai: () => chiediValore({ titolo, etichetta, valore: ora ? String(ora).replace('.', ',') : '', controlla: t => { const n = leggiMisura(t); return n >= min && n <= max ? '' : `Serve un numero da ${String(min).replace('.', ',')} a ${max}.`; }, fai: t => passoImposta(id, leggiMisura(t)) }) }];
}

// SNAP: il punto va al multiplo più vicino del passo.  ORTO: rispetto al punto di partenza ci si muove solo in orizzontale o in verticale.
aggiustaPunto(p => { if (!statoAcceso('snap')) return p; const passo = passoDi('snap'); return p.map(n => arrotonda(Math.round(n / passo) * passo, 9)); }, 50);
aggiustaPunto((p, { da }) => statoAcceso('orto') && da ? (Math.abs(p[0] - da[0]) >= Math.abs(p[1] - da[1]) ? [p[0], da[1]] : [da[0], p[1]]) : p, 60);

interruttoreStato({ id: 'griglia', titolo: 'GRIGLIA', tasto: 'F7', ordine: 10, predefinito: true, get descrizione() { const p = passoDi('griglia'); return 'Mostra la griglia a puntini' + (p ? ', ogni ' + passoTesto(p) : ''); },
  opzioni: () => passoVoci('griglia', [0, 0.1, 0.5, 1, 5], p => (p ? passoTesto(p) : 'Automatica'), { titolo: 'Passo della griglia', etichetta: 'Metri fra un puntino e l\'altro' }) });
interruttoreStato({ id: 'snap', titolo: 'SNAP', tasto: 'F9', ordine: 20, get descrizione() { return 'Porta il punto ai multipli di ' + passoTesto(passoDi('snap')); },
  opzioni: () => passoVoci('snap', [0.01, 0.05, 0.1, 0.25, 0.5, 1], passoTesto, { titolo: 'Passo dello snap', etichetta: 'Passo in metri' }) });
interruttoreStato({ id: 'orto', titolo: 'ORTO', tasto: 'F8', ordine: 30, descrizione: 'Dal punto di partenza ci si muove solo in orizzontale o in verticale' });
// POLARE e AGGANCIO hanno già il loro interruttore e il loro tasto, ma li collega il modulo del disegno (docs/contratti.md, sezione H):
// finché non c'è, la barra di stato li mostra come non ancora attivi.
interruttoreStato({ id: 'polare', titolo: 'POLARE', tasto: 'F10', ordine: 40, daCollegare: true, descrizione: 'Guida il punto lungo gli angoli di 45 gradi' });
interruttoreStato({ id: 'aggancio', titolo: 'AGGANCIO', tasto: 'F3', ordine: 50, predefinito: true, daCollegare: true, descrizione: 'Aggancia il punto a estremi, punti medi, centri e intersezioni' });
interruttoreStato({ id: 'penne', titolo: 'PENNE', ordine: 90, descrizione: 'Mostra gli spessori delle penne alla scala del disegno' });
