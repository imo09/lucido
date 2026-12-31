// RESA DEI DISEGNI GRANDI: come si disegnano tanti oggetti senza far aspettare. Lo usano l'area di disegno (56-area.js) e il foglio (65-tavole-schermo.js).
//   resaOggetti(c, doc, oggetti, vista, { via, stileVia, stile, resa })    gli oggetti dati, in ordine
//       via          insieme di id da disegnare con stileVia (ciò che una proposta toglie o cambia)
//       stile        uno stile solo per tutti (la selezione);   resa   come in tracciaOggetto: dallo stile dell'oggetto a { colore, largo, tratto }
//   resaRapida(c, vista)    durante uno zoom o un trascinamento di un disegno pesante: l'ultima immagine spostata e ingrandita, al posto di un ridisegno
// Il risultato è lo stesso di tracciaOggetto uno per uno, con tre sole economie: una texture troppo fitta per lo schermo si vede come tinta; i tratti di fila con lo stesso stile si tracciano insieme; ciò
// che sullo schermo è più piccolo di un punto, o un blocco più piccolo di RESA_BLOCCO punti, si riduce al suo ingombro.

const RESA_INSIEME = 60;     // quanti tratti al massimo in un colpo: di più, il browser rallenta
const RESA_BLOCCO = 4;       // punti sullo schermo sotto cui un oggetto fatto di molti segni si vede come un riquadro
const RESA_FITTA = 1500;    // da quanti tratti in su una texture si guarda se sullo schermo si leggerebbe ancora
const RESA_NORMALE = v => doc => s => ({ colore: inchiostro(s.colore), tratto: TRATTI[s.tipoLinea], largo: statoAcceso('penne') ? Math.max(1, s.penna / 1000 * doc.scala * v.zoom) : 1 });

function resaOggetti(c, doc, oggetti, v, { via = null, stileVia = null, stile = null, resa = RESA_NORMALE(v)(doc), insieme = RESA_INSIEME } = {}) {
  const pronti = new Map(), giro = v.giro || 0, k = v.zoom, girato = giro !== 0, ox = v.largo / 2 - v.cx * k, oy = v.alto / 2 + v.cy * k;
  // lo stile di un oggetto senza stile suo è quello del lucido: si traduce una volta
  const stileDi = o => {
    const chiave = o.colore || o.tipoLinea || o.penna ? o.lucido + '|' + o.colore + '|' + o.tipoLinea + '|' + o.penna : o.lucido;
    let s = pronti.get(chiave);
    if (!s) { const suo = oggettoStile(doc, o); pronti.set(chiave, s = { suo, reso: resa(suo) }); }
    return s;
  };
  let attuale = null, quanti = 0;
  const chiudi = () => { if (quanti) { c.stroke(); quanti = 0; } };
  const prepara = s => {
    if (quanti >= insieme) chiudi();
    if (attuale !== s) { chiudi(); attuale = s; c.strokeStyle = c.fillStyle = s.colore; c.lineWidth = s.largo; c.setLineDash(s.tratto || TRATTI.continua); c.globalAlpha = 1; }
    if (!quanti) c.beginPath();
    quanti++;
  };
  const punto = p => girato ? vistaSchermo(v, p) : [p[0] * k + ox, oy - p[1] * k];
  for (const o of oggetti) {
    const { prim, rq } = oggettoConto(doc, o), marcato = via && via.has(o.id), s = marcato ? stileVia : stile, base = s ? null : stileDi(o), suo = s || base.reso;
    const largo = (rq.x2 - rq.x1) * k, alto = (rq.y2 - rq.y1) * k;
    if (largo < 1 && alto < 1) { const [x, y] = punto([rq.x1, rq.y1]); prepara(suo); c.moveTo(x - 0.5, y); c.lineTo(x + 0.5, y); continue; }
    if (prim.length > 4 && largo < RESA_BLOCCO && alto < RESA_BLOCCO) { const [x, y] = punto([rq.x1, rq.y2]); prepara(suo); c.rect(x, y, largo, alto); continue; }
    // una texture così lontana che i tratti cadrebbero uno sull'altro: la sua tinta, come quando è troppo fitta sulla carta
    const segni = o.texture && prim.length > RESA_FITTA && largo * alto < prim.length * 3 ? texTinta(o) : prim;
    for (const p of segni) {
      const qui = !s && (p.tipoLinea || p.colore || p.penna) ? resa(primStile(p, base.suo)) : suo;
      if (p.p === 'testo' || p.riempi || p.tenue || (p.tipoLinea && qui === suo)) { chiudi(); attuale = null; traccia(c, p, v, qui); continue; }
      prepara(qui);
      if (p.p === 'linea') {
        const punti = p.punti;
        for (let i = 0; i < punti.length; i++) { const [x, y] = punto(punti[i]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        if (p.chiusa) c.closePath();
      } else {
        const [x, y] = punto(p.c), r = p.r * k, cerchio = p.p === 'cerchio', da = cerchio ? 0 : -(p.da + giro) * Math.PI / 180;
        c.moveTo(x + r * Math.cos(da), y + r * Math.sin(da));
        c.arc(x, y, r, da, cerchio ? Math.PI * 2 : -(p.a + giro) * Math.PI / 180, !cerchio);
      }
    }
  }
  chiudi();
}
// resaScelti(c, doc, scelti, vista, visibile): gli oggetti selezionati, nel colore dell'evidenza. Oltre qualche migliaio il tratteggio non si leggerebbe e costa.
function resaScelti(c, doc, scelti, v, visibile) {
  resaOggetti(c, doc, scelti.filter(o => rqSiToccano(oggettoIngombro(doc, o), visibile)), v, { stile: { colore: colore('--evidenza'), largo: 2, tratto: scelti.length > 3000 ? [] : [6, 4] } });
}

// ---------- zoom e trascinamento di un disegno pesante ----------
// Quando un ridisegno intero è costato più di RESA_LENTO millisecondi se ne tiene l'immagine. Finché cambia solo la vista si mostra quella,
// spostata e ingrandita; il disegno vero si rifà appena ci si ferma. Qualunque altra notizia butta l'immagine.
const RESA_LENTO = 60, RESA_MOLTI = 4000, RESA_PAUSA = 130;
const RESA = { immagine: null, vista: null, mossa: false, orologio: 0 };
const resaScorda = () => { RESA.immagine = null; RESA.mossa = false; clearTimeout(RESA.orologio); };
for (const nome of ['documento', 'selezione', 'proposta', 'aperto', 'stato', 'modo', 'tavola', 'tema']) alla(nome, resaScorda);

// resaTela(): rende il disegno sulla tela di sotto. La chiama l'area di disegno a ogni fotogramma in cui qualcosa è cambiato.
function resaTela() {
  const v = W.vista;
  if (RESA.immagine && !W.finestra && resaRapida(AREA.c, v)) { clearTimeout(RESA.orologio); RESA.orologio = setTimeout(() => { resaScorda(); ridisegna(); }, RESA_PAUSA); return; }
  const da = performance.now();
  if (W.tavola) tavTela(); else disegnaTela();   // il foglio di una tavola lo rende 65-tavole-schermo.js
  resaScorda();
  if (W.doc.oggetti.length >= RESA_MOLTI) resaPrepara(W.doc);
  if (W.finestra || W.doc.oggetti.length < RESA_MOLTI || performance.now() - da < RESA_LENTO) return;
  const copia = el('canvas', { width: AREA.tela.width, height: AREA.tela.height });
  copia.getContext('2d').drawImage(AREA.tela, 0, 0);
  RESA.immagine = copia; RESA.mossa = false; RESA.vista = { cx: v.cx, cy: v.cy, zoom: v.zoom, largo: v.largo, alto: v.alto, giro: v.giro || 0 };
}
// resaPrepara(doc): l'indice delle posizioni si costruisce appena la pagina è libera, così non lo paga il primo movimento del mouse
let resaAttesa = 0;
function resaPrepara(doc) {
  if (resaAttesa) return;
  const fai = () => { resaAttesa = 0; if (W && W.doc === doc) indPrepara(doc); };
  resaAttesa = typeof requestIdleCallback === 'function' ? requestIdleCallback(fai, { timeout: 1000 }) : setTimeout(fai, 200);
}
// resaRapida(c, vista) -> true se ha potuto mostrare l'immagine di prima; false se la vista è la stessa, o troppo diversa
function resaRapida(c, v) {
  const p = RESA.vista, k = v.zoom / p.zoom;
  if (p.largo !== v.largo || p.alto !== v.alto || p.giro !== (v.giro || 0) || k > 6 || k < 1 / 6 || (!RESA.mossa && k === 1 && p.cx === v.cx && p.cy === v.cy)) return false;
  RESA.mossa = true;
  const [x, y] = vistaSchermo(v, vistaMondo(p, [0, 0]));
  c.setTransform(AREA.dpr, 0, 0, AREA.dpr, 0, 0);
  c.globalAlpha = 1; c.setLineDash([]);
  c.fillStyle = colore(W.tavola ? '--piano' : '--tavolo'); c.fillRect(0, 0, v.largo, v.alto);
  c.drawImage(RESA.immagine, x, y, p.largo * k, p.alto * k);
  return true;
}
