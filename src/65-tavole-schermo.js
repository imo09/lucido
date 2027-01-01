// TAVOLE A SCHERMO: il foglio bianco sul piano grigio, le finestre con il disegno, i gesti del mouse sul foglio, il pannello Tavola.
// I conti stanno in 35-tavole.js, i comandi in 65-tavole-comandi.js: qui ogni gesto che cambia qualcosa diventa uno di quei comandi.
//   tavConCarta(fn)                 esegue fn con i colori del tema chiaro: sulla carta gli inchiostri sono quelli della stampa
//   tavTela()                       rende la tavola aperta sull'area di disegno (al posto di disegnaTela, 56-area.js)
//   tavFoglioRendi(c, doc, tavola, vista, { finestre, attiva, ombra })    il foglio su una tela qualsiasi: anche le miniature del Tavolo
//   tavApri(id | null)              apre una tavola, o torna al Modello

Object.assign(ICONE, {
  tavola: 'M3.5 5h17v14h-17zM6 7.5h12v9H6zM12.5 13.5H18',
  'finestra-tavola': 'M3.5 5h17v14h-17zM7 8.5h7v6H7z',
  tavolo: 'M3.5 4.5h7.5v6H3.5zM13 4.5h7.5v6H13zM3.5 13.5h7.5v6H3.5zM13 13.5h7.5v6H13z',
  spunta: 'M5 12.5l4.5 4.5L19 7.5'
});
// tavSpunta(id, accesa, etichetta, alCambio, testi): una casella da spuntare, grande quanto serve a dito e a mouse
const tavSpunta = (id, accesa, etichetta, alCambio, ...testi) => el('button.tav-spunta', { type: 'button', role: 'checkbox', id, 'aria-checked': String(accesa), 'aria-label': etichetta, onclick: () => alCambio(!accesa) }, el('span.quadro', {}, icona('spunta')), ...testi);

const TAV = { chiari: null, figure: new Map(), tira: null, inquadra: null, sopra: null };   // sopra: la finestra sotto il puntatore, che un clic sceglierebbe
// i cartigli propri stanno nelle preferenze del dispositivo: valgono in tutti i disegni
TAV_PROPRI.elenco = () => (D && Array.isArray(D.imp.cartigli) ? D.imp.cartigli : []).map(tavCartiglioControlla).filter(Boolean);

function tavConCarta(fn) {
  if (!TAV.chiari) TAV.chiari = new Proxy({}, { get: (_, ruolo) => (typeof ruolo === 'string' ? espRuoloChiaro(ruolo) : undefined), set: () => true });
  const prima = AREA.colori;
  AREA.colori = TAV.chiari;
  try { return fn(); } finally { AREA.colori = prima; }
}
const tavEtichetta = l => { const t = tavAperta(l), f = t && tavDentro(l); return !t ? '' : f ? `${t.nome}, ${tavNomeFinestra(t, f)}: scala 1:${tavNumero(f.scala)}` : `${t.nome}: ${t.formato} ${t.orientamento}` + (t.finestre.length ? ', scala ' + tavScale(t) : ''); };
function tavApri(id) { W.sessione.termina(); tavoloChiudi(); tavVai(W, id); }

// tavDopo(fn): rifà una parte di pagina quando un campo è stato lasciato: dopo che il fuoco è passato al controllo seguente e, se si è premuto
// un pulsante, dopo il suo clic. Rifarla subito farebbe perdere l'uno e l'altro.
let tavPremuto = false;
for (const [nome, vale] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(nome, () => { tavPremuto = vale; }, true);
function tavDopo(fn) { if (tavPremuto) addEventListener('pointerup', () => setTimeout(fn), { once: true }); else setTimeout(fn); }

// ---------- resa ----------
// la figura di un logo o di un'immagine del cartiglio, letta una volta
function tavFigura(src) {
  if (!TAV.figure.has(src)) { const im = new Image(); TAV.figure.set(src, im); im.onload = () => { ridisegna(); notizia('tavola'); }; im.src = src; }
  const im = TAV.figure.get(src);
  return im.complete && im.naturalWidth ? im : null;
}
function tavSegno(c, s, v) {
  if (s.p !== 'immagine') return traccia(c, s, v, { colore: colore('--ink-nero'), largo: Math.max(0.6, (s.penna || 0.25) * v.zoom), tratto: [] });
  const im = tavFigura(s.src), [x, y] = vistaSchermo(v, [s.x, s.y + s.alto]), L = s.largo * v.zoom, A = s.alto * v.zoom;
  if (!im) return;
  const k = Math.min(L / im.naturalWidth, A / im.naturalHeight), l = im.naturalWidth * k, a = im.naturalHeight * k;
  c.globalAlpha = 1; c.drawImage(im, x + (L - l) / 2, y + (A - a) / 2, l, a);
}
// gli oggetti di una finestra: inchiostro della carta, penna in millimetri veri. Un tratto sottile resta visibile anche da lontano.
function tavOggetti(c, visto, oggetti, v, stile = null) {
  const mm = v.zoom * visto.scala / 1000, resa = s => ({ colore: inchiostro(s.colore), tratto: TRATTI[s.tipoLinea], largo: Math.max(0.6, s.penna * mm) });
  resaOggetti(c, visto, oggetti, v, { stile, resa });
}
function tavFoglioRendi(c, doc, t, g, { finestre = t.finestre, attiva = null, miniatura = false } = {}) {
  const { largo, alto } = tavFoglio(t), [x, y] = vistaSchermo(g, [0, alto]);
  c.save();
  if (!miniatura) { c.shadowColor = colore('--contorno'); c.shadowBlur = 10; c.shadowOffsetY = 2; }
  c.fillStyle = colore('--rialzo'); c.fillRect(x, y, largo * g.zoom, alto * g.zoom);
  c.restore();
  const proposta = !miniatura && doc === W.doc ? W.registro.proposta : null, diff = proposta ? proposta.differenze() : null;
  const via = new Set(diff ? [...diff.tolti, ...diff.cambiati.map(v => v.prima)].map(o => o.id) : []);
  for (const f of finestre) {
    const visto = tavDocFinestra(doc, f), v = { ...tavVistaFinestra(doc, f, g), largo: g.largo, alto: g.alto }, [fx, fy] = vistaSchermo(g, [f.x, f.y + f.alto]), dentro = f.id === attiva;
    c.save();
    c.beginPath(); c.rect(fx, fy, f.largo * g.zoom, f.alto * g.zoom); c.clip();
    if (dentro && statoAcceso('griglia')) disegnaGriglia(c, v, vistaRiquadro(v));
    const conSotto = proposta ? tavDocFinestra(proposta.doc, f) : visto;   // con una proposta in attesa, i sottofondi come li lascia lei
    if (f.sottofondi) for (const s of tavSottofondiDi(conSotto)) {
      c.save();
      // il dettaglio di una pagina di PDF si chiede solo per la finestra in cui si è: due finestre sulla stessa pagina se lo ruberebbero a vicenda
      try { RESE_SOTTOFONDO[s.genere].disegna(c, s, { vista: v, schermo: p => vistaSchermo(v, p), colore, lavoro: { doc: conSotto }, cursore: null }, dentro ? {} : { tasselli: [] }); } finally { c.restore(); }
    }
    const oggetti = tavOggettiVisibili(doc, t, f);
    tavOggetti(c, visto, via.size ? oggetti.filter(o => !via.has(o.id)) : oggetti, v);
    if (via.size) tavOggetti(c, visto, oggetti.filter(o => via.has(o.id)), v, { colore: colore('--rimozione'), largo: 2, tratto: [] });
    if (diff) { const spenti = new Set(f.spenti), dopo = tavDocFinestra(proposta.doc, { ...f, spenti: [] }); for (const o of [...diff.aggiunti, ...diff.cambiati.map(q => q.dopo)]) if (!spenti.has(o.lucido)) tracciaOggetto(c, dopo, o, v, { colore: colore('--proposta'), largo: 1.6, tratto: [5, 3] }); }
    if (dentro) {
      const scelti = W.selezione.elenco().map(id => docOggetto(doc, id)).filter(Boolean);
      resaScelti(c, visto, scelti, v, vistaRiquadro(v));
      c.setLineDash([]); c.globalAlpha = 1; c.fillStyle = colore('--evidenza');
      if (scelti.length <= 200) for (const o of scelti) for (const a of TIPI[o.tipo] && TIPI[o.tipo].agganci ? TIPI[o.tipo].agganci(o, doc) : []) { const [ax, ay] = vistaSchermo(v, a.p); c.fillRect(ax - 3, ay - 3, 6, 6); }
    }
    c.restore();
  }
  for (const s of tavSegni(doc, { ...t, finestre })) tavSegno(c, s, g);
  c.globalAlpha = 1; c.setLineDash([]);
}
function tavTela() {
  tavAllinea(W);
  const t = tavAperta(W);
  if (!t) { tavBarra(); return disegnaTela(); }
  const c = AREA.c, g = tavVistaFoglio(W), piano = colore('--piano'), finestre = tavFinestre(W, t);
  c.setTransform(AREA.dpr, 0, 0, AREA.dpr, 0, 0);
  c.globalAlpha = 1; c.setLineDash([]);
  c.fillStyle = piano; c.fillRect(0, 0, g.largo, g.alto);
  tavConCarta(() => {
    tavFoglioRendi(c, W.doc, t, g, { finestre, attiva: W.finestra });
    const cornice = (f, stile) => traccia(c, { p: 'linea', chiusa: true, punti: rqAngoli(tavRq(f)) }, g, stile), foglio = tavFoglio(t);
    // una finestra senza bordo si vede lo stesso, tratteggiata: sulla carta non c'è
    for (const f of finestre) if (!f.bordo && f.id !== W.finestra && (f.x > 0 || f.y > 0 || f.largo < foglio.largo || f.alto < foglio.alto)) cornice(f, { colore: colore('--contorno'), largo: 1, tratto: [3, 4] });
    const scelta = finestre.find(f => f.id === (W.finestra || W.scelta)), sopra = !W.finestra && !W.sessione.attiva() && finestre.find(f => f.id === TAV.sopra && f !== scelta);
    if (sopra) cornice(sopra, { colore: colore('--evidenza'), largo: 1.5, tratto: [6, 4] });
    tavBarra(t, W.mossa || W.sessione.attiva() ? null : scelta, g);
    if (!scelta) return;
    cornice(scelta, { colore: colore('--evidenza'), largo: W.finestra ? 3 : 2, tratto: [] });
    if (!W.finestra) { c.fillStyle = colore('--rialzo'); for (const m of tavManiglie(scelta)) { const [x, y] = vistaSchermo(g, m.p); c.fillRect(x - 4, y - 4, 8, 8); c.strokeRect(x - 4, y - 4, 8, 8); } }
  });
}

// ---------- la barra della finestra scelta ----------
// tavBarra(tavola, finestra, vista): accanto alla finestra scelta, o a quella in cui si è, ciò che le si cambia più spesso: scala, adatta, blocco,
// entra o torna al foglio, e il menu con tutto il resto. Senza finestra si nasconde. Si rifà solo se cambia, così non perde il fuoco.
function tavBarra(t, f, g) {
  let b = document.getElementById('tav-barra');
  if (!f || W.lettura || W.registro.proposta) { if (b) b.hidden = true; return; }
  if (!b) { b = el('div', { id: 'tav-barra', role: 'toolbar' }); AREA.sopra.parentNode.append(b); }
  const nome = tavNomeFinestra(t, f), com = JSON.stringify([t.id, f.id, nome, f.scala, f.bloccata, !!W.finestra]), cambia = campi => faiComando('finestratavola', { azione: 'cambia', tavola: t.id, finestra: f.id, ...campi }, 'pannello');
  if (b.dataset.com !== com) {
    const fuoco = b.contains(document.activeElement) ? document.activeElement.id : '';
    b.dataset.com = com; b.setAttribute('aria-label', nome);
    const tasto = (id, segno, titolo, fai, altro = {}) => el('button.bq', { type: 'button', id, title: titolo, 'aria-label': titolo, onclick: fai, ...altro }, icona(segno));
    const scala = el('button.tav-barra-scala', { type: 'button', id: 'tav-barra-scala', 'aria-haspopup': 'menu', title: f.bloccata ? 'Inquadratura bloccata: prima sbloccala' : 'Scala della finestra', 'aria-label': 'Scala 1:' + tavNumero(f.scala) + ', cambia', disabled: f.bloccata, testo: '1:' + tavNumero(f.scala),
      onclick: () => menuApri(scala, tavVociScala(() => tavFinestra(tavAperta(W), f.id) || f, s => cambia({ scala: s }))) });
    const altro = tasto('tav-barra-altro', 'punti', 'Altro: ' + nome, () => { const r = altro.getBoundingClientRect(); contestoApri('finestra', { tavola: tavAperta(W), finestra: f, punto: [f.x, f.y] }, { clientX: r.left, clientY: r.bottom + 2, target: altro }); }, { 'aria-haspopup': 'menu' });
    b.replaceChildren(scala, tasto('tav-barra-adatta', 'tutto', 'Adatta: la scala tonda che fa stare tutto il disegno', () => faiComando('finestratavola', { azione: 'adatta', tavola: t.id, finestra: f.id }, 'pannello'), { disabled: f.bloccata }),
      tasto('tav-barra-blocca', 'lucchetto', f.bloccata ? 'Sblocca l\'inquadratura' : 'Blocca l\'inquadratura', () => cambia({ bloccata: !f.bloccata }), { 'aria-pressed': String(f.bloccata) }),
      W.finestra ? tasto('tav-barra-esci', 'indietro', 'Torna al foglio (Esc)', () => tavEntra(W, null)) : tasto('tav-barra-entra', 'matita', 'Entra nella finestra (doppio clic)', () => tavEntraCon(f)), altro);
    if (fuoco) (document.getElementById(fuoco) || scala).focus();
  }
  b.hidden = false;
  // sopra la finestra; se non ci sta, dentro, staccata dai quadratini. Sempre tutta nell'area.
  const [x, y] = vistaSchermo(g, [f.x, f.y + f.alto]), L = b.offsetWidth, A = b.offsetHeight, sopra = y - A - 8 >= 8, px = sopra ? x : x + 14, py = sopra ? y - A - 8 : y + 14;
  Object.assign(b.style, { left: Math.round(Math.max(8, Math.min(px, g.largo - L - 8))) + 'px', top: Math.round(Math.max(px < 320 ? 48 : 8, Math.min(py, g.alto - A - 8))) + 'px' });
}
// le voci con cui si sceglie una scala: le solite e una da scrivere
const tavVociScala = (f, cambia) => [...TAV_SCALE_COMUNI.map(s => ({ titolo: '1:' + s, segno: f().scala === s, fai: () => cambia(s) })), { separatore: true },
  { titolo: 'Altra scala', fai: () => chiediValore({ titolo: 'Scala della finestra', etichetta: 'Denominatore: 75 per 1:75', valore: tavNumero(f().scala), controlla: t => (leggiMisura(t) >= 0.1 ? '' : 'Serve un numero da 0,10 in su.'), fai: t => cambia(leggiMisura(t)) }) }];

// ---------- gesti sul foglio ----------
// tavManiglie(finestra) -> gli otto punti da cui si ridimensiona. chi: i lati che si muovono ('o', 'e' in largo; 'n', 's' in alto)
function tavManiglie(f) {
  const x = [f.x, f.x + f.largo / 2, f.x + f.largo], y = [f.y, f.y + f.alto / 2, f.y + f.alto];
  return [['so', 0, 0], ['s', 1, 0], ['se', 2, 0], ['e', 2, 1], ['ne', 2, 2], ['n', 1, 2], ['no', 0, 2], ['o', 0, 1]].map(([chi, i, j]) => ({ chi, p: [x[i], y[j]] }));
}
const TAV_CURSORI = { so: 'nesw-resize', ne: 'nesw-resize', se: 'nwse-resize', no: 'nwse-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', o: 'ew-resize' };
const tavSopra = (t, p) => [...t.finestre].reverse().find(f => rqContienePunto(tavRq(f), p)) || null;
// tavGuide(tavola, esclusa) -> le quote del foglio a cui ci si attacca: riquadro, cartiglio, lati delle altre finestre
function tavGuide(t, esclusa) {
  const cart = tavCartiglioRq(W.doc, t), u = tavUtile(t), rq = [u, rqAllarga(u, -TAV_ARIA), ...(cart ? [cart, rqAllarga(cart, TAV_ARIA)] : []), ...t.finestre.filter(f => f.id !== esclusa).flatMap(f => [tavRq(f), rqAllarga(tavRq(f), TAV_ARIA)])];
  return { x: rq.flatMap(r => [r.x1, r.x2]), y: rq.flatMap(r => [r.y1, r.y2]) };
}
const TAV_PRESA = 6;   // a quanti pixel una quota attira
function tavAttacca(valore, guide, zoom) {
  const vicina = guide.reduce((m, g) => (Math.abs(g - valore) < Math.abs(m - valore) ? g : m), Infinity);
  return Math.abs(vicina - valore) * zoom <= TAV_PRESA ? vicina : null;
}
const tavMezzo = n => Math.round(n * 2) / 2;
// tavTirata(tira, [x, y]) -> i campi della finestra mentre la si trascina, o mentre si tira una maniglia
function tavTirata({ f, chi, da, guide }, p) {
  const z = W.vista.zoom, dx = p[0] - da[0], dy = p[1] - da[1], due = n => Math.round(n * 100) / 100;
  if (!chi) {
    const lato = (v, misura, g) => { const a = tavAttacca(v, g, z), b = tavAttacca(v + misura, g, z); return a !== null ? a : b !== null ? b - misura : tavMezzo(v); };
    return { x: due(lato(f.x + dx, f.largo, guide.x)), y: due(lato(f.y + dy, f.alto, guide.y)) };
  }
  const r = tavRq(f), bordo = (v, g) => { const a = tavAttacca(v, g, z); return a !== null ? a : tavMezzo(v); };
  if (chi.includes('o')) r.x1 = Math.min(bordo(r.x1 + dx, guide.x), r.x2 - TAV_MINIMA);
  if (chi.includes('e')) r.x2 = Math.max(bordo(r.x2 + dx, guide.x), r.x1 + TAV_MINIMA);
  if (chi.includes('s')) r.y1 = Math.min(bordo(r.y1 + dy, guide.y), r.y2 - TAV_MINIMA);
  if (chi.includes('n')) r.y2 = Math.max(bordo(r.y2 + dy, guide.y), r.y1 + TAV_MINIMA);
  return { x: due(r.x1), y: due(r.y1), largo: due(r.x2 - r.x1), alto: due(r.y2 - r.y1) };
}
// tavLascia(): fine del trascinamento. Ciò che si è visto diventa il comando FT, un passo solo.
function tavLascia() {
  const mossa = W.mossa;
  TAV.tira = TAV.inquadra = null; W.mossa = null;
  if (mossa) faiComando('finestratavola', { azione: 'cambia', finestra: mossa.id, ...mossa.campi }, 'mouse');
  ridisegna();
}
function tavEntraCon(f) { W.sessione.termina(); faiComando('vai', { dove: 'finestra', finestra: f.id }, 'mouse'); }

puntatore(e => {
  const t = W.tavola && tavAperta(W);
  if (t && e.tipo === 'fuori' && TAV.sopra) { TAV.sopra = null; ridisegna(); }
  if (!t || e.tipo === 'rotella' || e.tipo === 'fuori') return false;
  const p = vistaMondo(tavVistaFoglio(W), e.schermo), ferma = W.lettura || !!W.registro.proposta, attiva = W.sessione.attiva();
  if (W.finestra) {
    const f = tavDentro(W);
    if (!f) return false;
    if (TAV.inquadra) {
      if (e.tipo === 'muovi') { const { v, da, centro } = TAV.inquadra, a = vistaMondo(v, da), b = vistaMondo(v, e.schermo); W.mossa = { id: f.id, campi: { centro: [0, 1].map(i => Math.round((centro[i] + a[i] - b[i]) * 1e4) / 1e4) } }; AREA.mossoConSpazio = true; ridisegna(); return true; }
      if (e.tipo === 'su') { tavLascia(); return true; }
    }
    const dentro = rqContienePunto(tavRq(f), p);
    // il tasto centrale, o la barra spaziatrice, sposta il disegno nella finestra; se è bloccata, o c'è un comando in corso, sposta il foglio
    if (e.tipo === 'giu' && dentro && !ferma && !attiva && !f.bloccata && !e.tocco && (e.tasto === 1 || (e.tasto === 0 && AREA.spazio))) { TAV.inquadra = { da: e.schermo, centro: tavCentro(W.doc, f), v: { ...W.vista } }; return true; }
    if (dentro || attiva) return false;
    if (e.tipo === 'doppio' && e.tasto === 0) { const altra = tavSopra(t, p); if (altra) tavEntraCon(altra); else tavEntra(W, null); return true; }
    return (e.tipo === 'giu' || e.tipo === 'clic') && e.tasto === 0 && !AREA.spazio && !W.lettura && !e.tocco;   // fuori dalla finestra il disegno non si sceglie
  }
  if (attiva) return false;   // un comando del foglio chiede un punto
  if (e.tipo === 'doppio' && e.tasto === 0) { const f = tavSopra(t, p); if (f) tavEntraCon(f); return true; }
  if (e.tipo === 'giu' && e.tasto === 0 && !AREA.spazio) {
    const scelta = !ferma && t.finestre.find(f => f.id === W.scelta), m = scelta && tavManiglie(scelta).find(v => pDist(vistaSchermo(W.vista, v.p), e.schermo) <= 8), f = m ? scelta : tavSopra(t, p);
    tavScegli(W, f ? f.id : null);
    if (ferma || e.tocco) return false;
    TAV.tira = f ? { f, chi: m ? m.chi : '', da: p, guide: tavGuide(t, f.id) } : null;
    return true;
  }
  if (e.tipo === 'muovi' && TAV.tira) { if (AREA.giu && AREA.giu.mosso) { W.mossa = { id: TAV.tira.f.id, campi: tavTirata(TAV.tira, p) }; ridisegna(); } return true; }
  if (e.tipo === 'muovi' && !AREA.trascina) {
    const scelta = !ferma && t.finestre.find(f => f.id === W.scelta), m = scelta && tavManiglie(scelta).find(v => pDist(vistaSchermo(W.vista, v.p), e.schermo) <= 8);
    const sotto = tavSopra(t, p), suo = sotto ? sotto.id : null;
    if (suo !== TAV.sopra) { TAV.sopra = suo; ridisegna(); }
    AREA.sopra.style.cursor = m ? TAV_CURSORI[m.chi] : scelta && rqContienePunto(tavRq(scelta), p) ? 'move' : sotto ? 'pointer' : '';
  }
  if (e.tipo === 'su' && TAV.tira) { tavLascia(); return true; }
  return e.tipo === 'clic';
}, 20);
// sul foglio il punto si attacca alle quote del foglio, non agli oggetti del modello; altrimenti va al millimetro
aggiustaPunto((p, { vista }) => {
  const t = W && W.tavola && !W.finestra && tavAperta(W);
  if (!t) return p;
  const guide = tavGuide(t), asse = (v, g) => { const a = tavAttacca(v, g, vista.zoom); return a !== null ? a : Math.round(v); };
  return { p: [asse(p[0], guide.x), asse(p[1], guide.y)], fermo: true };
}, 1);

// Tastiera sulla tavola: Esc esce dalla finestra, poi toglie la scelta; Canc elimina la finestra scelta; le frecce la spostano di 1 mm, con Maiusc di 10.
addEventListener('keydown', e => {
  if (!W || !W.tavola || document.body.dataset.vista !== 'lavoro' || document.querySelector('dialog[open]') || menuAperto || infoAperta || TAVOLO.aperto) return;
  const campo = document.getElementById('comando'), qui = e.target;
  if (W.sessione.attiva() || W.registro.proposta || (campo && campo.value) || (qui !== campo && qui instanceof Element && qui.matches('input, textarea, select, [contenteditable]'))) return;
  const mio = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape') { if (W.finestra) { if (!W.selezione.quanti() && !RIQ.primo) { mio(); tavEntra(W, null); } } else if (W.scelta) { mio(); tavScegli(W, null); } return; }
  if (W.finestra || !W.scelta || W.lettura) return;
  if (e.key === 'Delete') { mio(); faiComando('finestratavola', { azione: 'elimina' }, 'tasto'); return; }
  const verso = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], f = verso && tavFinestra(tavAperta(W), W.scelta);
  if (f && qui === AREA.sopra) { mio(); const k = e.shiftKey ? 10 : 1; faiComando('finestratavola', { azione: 'cambia', x: f.x + verso[0] * k, y: f.y + verso[1] * k }, 'tasto'); }
}, true);

alla('documento', () => { if (W && W.tavola) tavAllinea(W); });
for (const nome of ['tavola', 'aperto', 'modo']) alla(nome, () => {
  if (!W || document.body.dataset.vista !== 'lavoro') return;
  document.getElementById('lavoro').dataset.foglio = !W.tavola ? '' : W.finestra ? 'finestra' : 'foglio';
  if (AREA.sopra) AREA.sopra.style.cursor = '';
  if (!W.tavola) tavBarra();
  pannelliAggiorna('tavola');
});

// ---------- pannello Tavola ----------
// Compare solo su una tavola (quando): il foglio in alto, sotto la finestra scelta o quella in cui si è.
const tavImposta = campi => faiComando('tavola', { azione: 'cambia', ...campi }, 'pannello');
const tavImpostaFinestra = campi => { const esito = faiComando('finestratavola', { azione: 'cambia', ...campi }, 'pannello'); if (!esito.ok) pannelliAggiorna('tavola'); return esito; };
const tavRigaPannello = (titolo, ...cosa) => el('div.prop', {}, el('dt', { testo: titolo }), el('dd', {}, cosa));
function tavMenuScelta(id, titolo, attuale, voci, alCambio) {
  return tavRigaPannello(titolo, el('select.tav-scelta', { id, 'aria-label': titolo, onchange: e => alCambio(e.target.value) }, voci.map(([v, testo]) => el('option', { value: v, testo, selected: v === attuale }))));
}
// una misura da scrivere: Invio o uscire dal campo la applica, Esc la lascia com'era
function tavMisura(id, titolo, valore, alCambio, leggi = leggiMisura) {
  const campo = el('input.tav-misura', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: valore, 'aria-label': titolo,
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); campo.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); campo.value = valore; campo.blur(); } },
    onblur: () => { const testo = campo.value.trim(); if (testo === valore) return; const n = leggi(testo); if (!Number.isFinite(n)) { campo.value = valore; avviso('Serve un numero, per esempio 50'); return; } tavDopo(() => alCambio(n)); } });
  return campo;
}
const TAV_SCALE_COMUNI = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
function tavPannelloFinestra(t, f) {
  const imposta = campi => tavImpostaFinestra({ tavola: t.id, finestra: f.id, ...campi });
  const nome = tavNomeFinestra(t, f), n2 = v => misura(v), premi = (id, titolo, acceso, campi, spenta = false) => el('button.bo', { type: 'button', id, testo: titolo, 'aria-pressed': String(acceso), disabled: spenta, onclick: () => imposta(campi) });
  const scale = TAV_SCALE_COMUNI.includes(f.scala) ? TAV_SCALE_COMUNI : [...TAV_SCALE_COMUNI, f.scala].sort((a, b) => a - b), spenti = new Set(f.spenti), azione = (id, titolo, fai) => el('button.bo', { type: 'button', id, testo: titolo, onclick: fai });
  const scala = tavMisura('tav-scala', 'Scala 1:', tavNumero(f.scala), v => imposta({ scala: v }));
  scala.setAttribute('list', 'tav-scale'); scala.disabled = f.bloccata;
  const angolo = tavMisura('tav-angolo', 'Rotazione, gradi', tavNumero(f.angolo), v => imposta({ angolo: v }), testo => leggiAngolo(testo));
  angolo.disabled = f.bloccata;
  return [el('h3.tav-titolo', { id: 'tav-finestra', testo: nome }),
    el('dl', {},
      tavRigaPannello('Scala 1:', scala, el('datalist', { id: 'tav-scale' }, scale.map(s => el('option', { value: tavNumero(s) }))), el('button.bo', { type: 'button', id: 'tav-adatta', testo: 'Adatta', title: 'La scala tonda più grande che fa stare tutto il disegno', disabled: f.bloccata, onclick: () => faiComando('finestratavola', { azione: 'adatta' }, 'pannello') })),
      tavRigaPannello('Rotazione', angolo, el('span', { testo: '°' })),
      tavRigaPannello('X, Y in mm', tavMisura('tav-x', 'Distanza dal bordo sinistro, mm', n2(f.x), v => imposta({ x: v })), tavMisura('tav-y', 'Distanza dal bordo basso, mm', n2(f.y), v => imposta({ y: v }))),
      tavRigaPannello('Misure in mm', tavMisura('tav-largo', 'Larghezza, mm', n2(f.largo), v => imposta({ largo: v })), tavMisura('tav-alto', 'Altezza, mm', n2(f.alto), v => imposta({ alto: v })))),
    el('div.tav-tasti', { role: 'group', 'aria-label': nome }, premi('tav-bordo', 'Bordo', f.bordo, { bordo: !f.bordo }), premi('tav-blocca', 'Bloccata', f.bloccata, { bloccata: !f.bloccata }), premi('tav-sottofondi', 'Sottofondi', f.sottofondi, { sottofondi: !f.sottofondi })),
    el('div.tav-tasti', {}, W.finestra ? azione('tav-esci', 'Torna al foglio', () => tavEntra(W, null)) : azione('tav-entra', 'Entra', () => tavEntraCon(f)), azione('tav-duplica', 'Duplica', () => faiComando('finestratavola', { azione: 'duplica' }, 'pannello')), azione('tav-elimina', 'Elimina', () => faiComando('finestratavola', { azione: 'elimina' }, 'pannello'))),
    f.nascosti.length > 0 && el('div.tav-tasti', {}, el('span', { testo: conta(f.nascosti.length, 'oggetto nascosto qui', 'oggetti nascosti qui') }), azione('tav-mostra', 'Mostra', () => faiComando('oggettifinestra', { azione: 'tutti' }, 'pannello'))),
    el('details.tav-lucidi', { id: 'tav-lucidi', open: TAV.lucidi, ontoggle: e => { TAV.lucidi = e.target.open; } }, el('summary', { testo: 'Lucidi in questa finestra' + (spenti.size ? ', ' + conta(spenti.size, 'spento', 'spenti') : '') }), W.doc.lucidi.map(l => el('div.lucido', { 'data-visibile': l.visibile && !spenti.has(l.id) ? 'si' : 'no' }, el('span.nome', { testo: l.nome + (l.visibile ? '' : ' (spento nel disegno)') }),
      el('button.bl', { type: 'button', id: 'tav-lucido-' + l.id, 'aria-pressed': String(!spenti.has(l.id)), 'aria-label': l.nome + ' visibile in ' + nome, disabled: !l.visibile, onclick: () => faiComando('lucidifinestra', { azione: spenti.has(l.id) ? 'accendi' : 'spegni', lucidi: l.nome }, 'pannello') }, icona('occhio')))))];
}
pannello({
  id: 'tavola', titolo: 'Tavola', ordine: 5, aiuto: 'tavola', quando: () => !!W.tavola, ascolta: ['documento', 'aperto', 'tavola'],
  disegna: () => {
    const t = tavAperta(W);
    if (!t) return [];
    const f = tavFinestre(W, t).find(v => v.id === (W.finestra || W.scelta)), cartigli = tavCartigli(W.doc);
    return [!W.finestra && el('dl', {},
      tavMenuScelta('tav-formato', 'Formato', t.formato, Object.keys(FOGLI).map(n => [n, n]), v => tavImposta({ formato: v })),
      tavMenuScelta('tav-orientamento', 'Orientamento', t.orientamento, [['orizzontale', 'Orizzontale'], ['verticale', 'Verticale']], v => tavImposta({ orientamento: v })),
      tavMenuScelta('tav-disposizione', 'Finestre', t.disposizione || '', [...(t.disposizione ? [] : [['', 'A mano']]), ...Object.entries(TAV_DISPOSIZIONI).map(([k, d]) => [k, d.titolo])], v => v && tavImposta({ disposizione: v })),
      tavMenuScelta('tav-cartiglio', 'Cartiglio', t.cartiglio || 'nessuno', [['nessuno', 'Nessuno'], ...cartigli.map(c => [c.nome, c.titolo])], v => tavImposta({ cartiglio: v }))),
    !W.finestra && el('div.tav-tasti', {}, el('button.bo', { type: 'button', id: 'tav-dati', testo: 'Dati del cartiglio', onclick: () => tavDatiFinestra(t.id) }), el('button.bo', { type: 'button', id: 'tav-modifica-cartiglio', testo: 'Modifica cartiglio', disabled: !t.cartiglio, onclick: () => { location.hash = '#cartiglio/' + t.id; } })),
    ...(f ? tavPannelloFinestra(t, f) : [el('p.pannello-nota', { testo: t.finestre.length ? 'Scegli una finestra con un clic. Doppio clic per disegnarci dentro.' : 'Nessuna finestra.' })]),
    !W.finestra && el('div.tav-tasti', {}, t.finestre.length > 1 && t.finestre.map((v, i) => el('button.bo', { type: 'button', id: 'tav-scegli-' + v.id, testo: String(i + 1), title: tavNomeFinestra(t, v), 'aria-label': 'Scegli ' + tavNomeFinestra(t, v), 'aria-pressed': String(v.id === W.scelta), onclick: () => tavScegli(W, v.id) })),
      el('button.bo', { type: 'button', id: 'tav-nuova-finestra', testo: 'Nuova finestra', onclick: () => { avviaComando('finestratavola', 'pannello'); W.sessione.opzione('Nuova'); } }))];
  }
});

// ---------- dati del cartiglio ----------
// tavDatiFinestra(idTavola): tutti i dati in una finestra. Quelli del progetto valgono per ogni tavola. Ogni campo si scrive quando lo si lascia.
function tavDatiFinestra(id) {
  const t = () => W.doc.tavole.find(v => v.id === id), corpo = el('div.tav-dati', {});
  const f = finestra('Dati del cartiglio', el('div.finestra-testa', {}, el('h2', { testo: 'Dati del cartiglio' }), info('tavola-dati')), corpo, el('div.azioni', {}, el('button.btn.principale', { type: 'button', id: 'tav-dati-fatto', testo: 'Fatto', onclick: () => f.close() })));
  const casella = (campo, valore, segnaposto) => { const def = TAV_CAMPI[campo], c = el('input.casella', { type: 'text', id: 'tav-dato-' + campo, value: valore, placeholder: segnaposto || '', autocomplete: 'off', 'aria-label': def.titolo,
    onchange: () => { if (c.value.trim() !== valore) faiComando('datitavola', { campo, valore: c.value, tavola: id }, 'pannello'); tavDopo(rifai); } }); return el('label.tav-dato', {}, el('span.etichetta', { testo: def.titolo }), c); };
  const rifai = () => {
    const tav = t(), comuni = W.doc.datiTavole || {}, nota = document.getElementById('tav-revisione'), scritta = nota ? nota.value : '', riprendi = campoTieni(corpo);
    corpo.replaceChildren(el('h3', { testo: 'In tutte le tavole' }), ...['committente', 'oggetto', 'indirizzo', 'redatto', 'verificato'].map(k => casella(k, comuni[k] || '')),
      el('div.tav-dato', {}, el('span.etichetta', { testo: 'Logo' }), el('div.tav-logo', {}, comuni.logo ? el('img', { src: comuni.logo, alt: 'Logo' }) : el('span', { testo: 'Nessuno' }),
        el('button.btn', { type: 'button', id: 'tav-logo-scegli', testo: comuni.logo ? 'Cambia' : 'Scegli', onclick: () => tavScegliImmagine().then(src => { if (src && faiComando('datitavola', { campo: 'logo', valore: src }, 'pannello').ok) rifai(); }) }),
        comuni.logo && el('button.btn', { type: 'button', id: 'tav-logo-togli', testo: 'Togli', onclick: () => { faiComando('datitavola', { campo: 'logo', valore: '' }, 'pannello'); rifai(); } }))),
      el('h3', { testo: 'In ' + tav.nome }), ...['titolo', 'numero', 'scala', 'data'].map(k => casella(k, tav.dati[k] || '', TAV_CAMPI[k].daSolo(W.doc, tav))),
      el('h3', { testo: 'Revisioni' }), tav.revisioni.length ? el('ul.tav-revisioni', {}, tav.revisioni.map(r => el('li', {}, el('b', { testo: r.sigla }), el('span', { testo: r.data }), el('span.cresce', { testo: r.testo }),
        el('button.bi', { type: 'button', 'aria-label': 'Togli la revisione ' + r.sigla, onclick: () => { faiComando('revisione', { togli: true, sigla: r.sigla, tavola: id }, 'pannello'); rifai(); } }, icona('cestino'))))) : el('p.pannello-nota', { testo: 'Nessuna revisione' }),
      el('div.tav-logo', {}, el('input.casella', { type: 'text', id: 'tav-revisione', placeholder: 'Che cosa è cambiato', 'aria-label': 'Testo della revisione', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } } }), el('button.btn', { type: 'button', id: 'tav-revisione-aggiungi', testo: 'Aggiungi', onclick: () => aggiungi() })));
    document.getElementById('tav-revisione').value = scritta;   // si aggiunge con il suo pulsante: rifare gli altri campi non la cancella
    riprendi();
  };
  const aggiungi = () => { const c = document.getElementById('tav-revisione'); if (!c.value.trim()) return void c.focus(); faiComando('revisione', { testo: c.value, tavola: id }, 'pannello'); c.value = ''; rifai(); document.getElementById('tav-revisione').focus(); };
  rifai();
  return f;
}
// tavScegliImmagine() -> promessa dell'immagine scelta dal computer, ridotta a 800 punti di lato, come indirizzo data:, oppure null
function tavScegliImmagine() {
  return new Promise(ok => {
    const scelta = el('input', { type: 'file', id: 'scelta-logo', hidden: true, accept: 'image/png,image/jpeg,image/webp,image/svg+xml', onchange: () => { const file = scelta.files[0]; scelta.remove(); ok(file ? tavRiduci(file) : null); }, oncancel: () => { scelta.remove(); ok(null); } });
    document.body.append(scelta); scelta.click();
  });
}
async function tavRiduci(file) {
  const src = URL.createObjectURL(file), im = new Image();
  try {
    im.src = src; await im.decode();
    const L = im.naturalWidth || 800, A = im.naturalHeight || 800, k = Math.min(1, 800 / Math.max(L, A)), tela = el('canvas', { width: Math.max(1, Math.round(L * k)), height: Math.max(1, Math.round(A * k)) });
    tela.getContext('2d').drawImage(im, 0, 0, tela.width, tela.height);
    return tela.toDataURL('image/png');
  } catch (e) { avviso('Questa immagine non si legge'); return null; } finally { URL.revokeObjectURL(src); }
}

// ---------- menu ----------
voceMenu({ menu: 'Inserisci', comando: 'finestratavola', titolo: 'Finestra della tavola', ordine: 80 });
voceMenu({ menu: 'Formato', id: 'dati-cartiglio', titolo: 'Dati del cartiglio', icona: 'datitavola', tasti: 'DT', ordine: 30, attiva: () => !!W.tavola, fai: () => tavDatiFinestra(W.tavola) });
