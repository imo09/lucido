// MANIGLIE CON IL MOUSE, sull'area di disegno. I quadratini degli oggetti scelti li disegna già l'area (56-area.js); qui si prendono:
//   trascinare un quadratino        il comando MANIGLIA parte da solo, e il rilascio dà il punto di arrivo
//   un clic su un quadratino        il quadratino resta preso: poi un clic, o una misura scritta, dice dove va
//   Ctrl e trascinare un medio      aggiunge un vertice alla spezzata;   Ctrl e clic su un vertice: lo toglie
//   il tondino accanto a un blocco  ruota (anche testi, ellissi e rette di costruzione)
// Durante il gesto il comando in corso è MANIGLIA: agganci, ORTO, POLARE, anteprima, Esc e misure scritte sono quelli di sempre.
// Su tablet e telefono, in sola lettura e oltre 200 oggetti scelti (quando i quadratini non si disegnano) le maniglie non ci sono.
// #lavoro porta data-maniglia con il nome di quella sotto il cursore o in mano.

const MAN = { sotto: null, giu: null, tira: false };
const MAN_SI_AGGIUNGE = m => !!(m && m.aggiungi && m.nome.startsWith('lato'));

// manAttive() -> gli id di cui si possono prendere le maniglie adesso
function manAttive() {
  if (!W || W.lettura || AREA.spazio || document.body.dataset.modo !== 'desktop' || W.sessione.attiva() || W.registro.proposta) return [];
  return W.selezione.quanti() <= 200 ? W.selezione.elenco().filter(id => { const o = docOggetto(W.doc, id), l = o && docLucido(W.doc, o.lucido); return l && l.visibile && !l.bloccato; }) : [];
}
const manQui = mondo => { const ids = manAttive(); return ids.length ? manVicina(W.doc, ids, mondo, manMetri(W.vista, MAN_PRESA), manMetri(W.vista, MAN_BRACCIO)) : null; };
const manInCorso = () => { const attiva = W.sessione.attiva(); return !!attiva && attiva.comando.nome === 'maniglia'; };
function manSegna(presa) {
  const radice = document.getElementById('lavoro');
  MAN.sotto = presa;
  if (radice) radice.dataset.maniglia = presa ? presa.m.nome : '';
}
// manPrendi(presa, ctrl, conClic): fa partire MANIGLIA e le dice quale quadratino è stato preso
function manPrendi(presa, ctrl, conClic) {
  if (!W.sessione.avvia('maniglia', { fonte: 'mouse' })) return false;
  W.sessione.punto(presa.m.p);
  if (ctrl && conClic && presa.m.togli) W.sessione.opzione('Togli');
  else if (ctrl && MAN_SI_AGGIUNGE(presa.m)) W.sessione.opzione('Aggiungi');
  return true;
}

puntatore(e => {
  if (e.tipo === 'giu') {
    MAN.giu = null; MAN.tira = false;
    const presa = e.tasto === 0 && !e.tocco && !e.maiusc ? manQui(e.mondo) : null;   // con Maiusc il clic resta della selezione
    if (!presa) return false;
    MAN.giu = { presa, ctrl: e.ctrl };
    return true;
  }
  if (e.tipo === 'muovi') {
    if (MAN.giu && !MAN.tira && AREA.giu && AREA.giu.mosso) {
      MAN.tira = manPrendi(MAN.giu.presa, MAN.giu.ctrl, false);
      if (!MAN.tira) MAN.giu = null;
    } else if (!MAN.giu) {
      const presa = AREA.trascina || AREA.giu ? null : manQui(e.mondo);
      if (!!presa !== !!MAN.sotto || (presa && presa.m.nome !== MAN.sotto.m.nome)) manSegna(presa); else MAN.sotto = presa;
    }
    return !!MAN.giu;
  }
  if (e.tipo === 'su') {
    if (!MAN.giu || !MAN.tira) return !!MAN.giu;   // senza trascinamento decide il clic che segue
    MAN.giu = null; MAN.tira = false; manSegna(null);
    if (manInCorso()) W.sessione.punto(e.punto);   // con Esc il comando non c'è più: il rilascio non fa nulla
    return true;
  }
  if (e.tipo === 'clic' && MAN.giu) {
    const { presa, ctrl } = MAN.giu;
    MAN.giu = null;
    manPrendi(presa, ctrl, true);
    return true;
  }
  if (e.tipo === 'fuori') manSegna(null);
  return false;
}, 30);
alla('selezione', () => { if (MAN.sotto) manSegna(null); });

// I segni sulla tela di sopra: il tondino della rotazione, il quadratino sotto il cursore, quello preso.
sovrapposizione((c, { schermo, colore: tono, vista }) => {
  const ids = manAttive(), quadro = (p, r) => { const [x, y] = schermo(p); c.fillRect(x - r, y - r, r * 2, r * 2); c.strokeRect(x - r, y - r, r * 2, r * 2); };
  c.setLineDash([]); c.globalAlpha = 1; c.lineWidth = 1.5;
  if (ids.length && ids.length <= 50) for (const id of ids) for (const m of manDi(W.doc, docOggetto(W.doc, id), manMetri(vista, MAN_BRACCIO))) {
    if (!m.perno) continue;
    const [x, y] = schermo(m.p), [px, py] = schermo(m.perno), sotto = MAN.sotto && MAN.sotto.id === id && MAN.sotto.m.perno, d = Math.hypot(x - px, y - py) || 1;
    c.strokeStyle = tono('--evidenza'); c.fillStyle = tono(sotto ? '--evidenza' : '--tavolo');
    c.beginPath(); c.moveTo(px + (x - px) / d * 5, py + (y - py) / d * 5); c.lineTo(x - (x - px) / d * 5, y - (y - py) / d * 5); c.stroke();
    c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  const presa = MAN.sotto && !MAN.sotto.m.perno && ids.length ? MAN.sotto : null;
  if (presa) { c.fillStyle = tono('--evidenza'); c.strokeStyle = tono('--testo'); quadro(presa.m.p, 5); }
}, 40);

// ---------- icone dei comandi del modulo ----------
Object.assign(ICONE, {
  maniglia: 'M8.5 15.5l7-7M3.5 15.5h5v5h-5zM15.5 3.5h5v5h-5z',
  vertice: 'M4 20L10.5 8.5M13.5 8.5L20 20M9.5 3.5h5v5h-5z',
});

// ---------- menu, guida ----------
voceMenu({ menu: 'Modifica', comando: 'vertice', ordine: 262 });
if (typeof gdVoce === 'function') gdVoce('maniglie', 'selezione', 120);
if (typeof scorcGesto === 'function') {
  scorcGesto({ tasti: 'Trascina un quadratino', titolo: 'Sposta quel punto dell\'oggetto scelto', gruppo: 'mouse', guida: 'maniglie' });
  scorcGesto({ tasti: 'Ctrl e trascina un punto medio', titolo: 'Aggiunge un vertice alla polilinea', gruppo: 'mouse', guida: 'maniglie' });
  scorcGesto({ tasti: 'Ctrl e clic su un vertice', titolo: 'Toglie il vertice', gruppo: 'mouse', guida: 'maniglie' });
}
