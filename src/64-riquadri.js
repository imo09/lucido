// RIQUADRI DI SELEZIONE, con il mouse sull'area di disegno. Quando nessun comando chiede un punto (cioè senza comandi in corso,
// oppure mentre un comando chiede di selezionare) trascinando da un punto vuoto, o con un clic nel vuoto e un secondo clic, si apre un riquadro:
//   da sinistra a destra   finestra: solo gli oggetti tutti dentro. Tratto continuo.
//   da destra a sinistra   interseca: tutti gli oggetti toccati. Tratteggiato, in un altro tono.
// Maiusc aggiunge i pescati e toglie quelli già scelti; Esc lascia il riquadro a metà. I test geometrici stanno in 34-filtro.js.
// Lo stato si legge a schermo: #lavoro porta data-riquadro con "finestra" o "interseca" finché il riquadro è aperto.

const RIQ = { giu: null, primo: null, a: null, trascina: false, mangia: false };

// riqAmmesso(evento): il riquadro si apre solo a mano con il mouse, su computer, e solo se il clic non serve a un comando
function riqAmmesso(e) {
  if (!W || W.lettura || AREA.spazio || (e && (e.tocco || e.tasto !== 0))) return false;
  const attiva = W.sessione.attiva();
  return !attiva || attiva.richiesta.tipo === 'selezione';
}
function riqSegna() { const radice = document.getElementById('lavoro'); if (radice) radice.dataset.riquadro = RIQ.primo && RIQ.a ? riqModo(RIQ.primo, RIQ.a) : ''; }
function riqLascia() {
  const cera = !!RIQ.primo;
  RIQ.giu = RIQ.primo = RIQ.a = null; RIQ.trascina = false;
  riqSegna();
  if (cera) ridisegnaSopra();
  return cera;
}
// riqChiudi(angolo, maiusc): il secondo angolo è dato. Un riquadro più piccolo di tre pixel non pesca nulla.
function riqChiudi(a, maiusc) {
  const da = RIQ.primo, inComando = !!W.sessione.attiva();
  riqLascia();
  if (pDist(vistaSchermo(W.vista, da), vistaSchermo(W.vista, a)) < 3) return;
  const pesca = riqPesca(W.doc, da, a);
  riqApplica(W.selezione, pesca.ids, { maiusc, inComando });
  W.sessione.scrivi('nota', (pesca.modo === 'finestra' ? 'Finestra: ' : 'Interseca: ') + (pesca.ids.length ? filtroConteggio(W.doc, pesca.ids).testo : 'nessun oggetto'));
}

puntatore(e => {
  if (RIQ.primo && !riqAmmesso()) riqLascia();   // nel frattempo è partito un comando che vuole i clic per sé
  if (e.tipo === 'giu') {
    RIQ.mangia = false;
    if (RIQ.primo) { if (riqAmmesso(e)) RIQ.trascina = true; }   // il secondo angolo di un riquadro a due clic: si chiude al rilascio
    else RIQ.giu = riqAmmesso(e) && !e.sotto() ? e.mondo : null;
    return false;
  }
  if (e.tipo === 'muovi') {
    if (RIQ.giu && !RIQ.primo && AREA.giu && AREA.giu.mosso) { RIQ.primo = RIQ.giu; RIQ.trascina = true; }
    if (!RIQ.primo) return false;
    RIQ.a = e.mondo; riqSegna();
    return RIQ.trascina;
  }
  if (e.tipo === 'su') {
    RIQ.giu = null;
    if (!RIQ.trascina) return false;
    riqChiudi(e.mondo, e.maiusc);
    RIQ.mangia = true;   // il clic che può seguire questo rilascio è già stato usato
    return true;
  }
  if (e.tipo === 'destro' && RIQ.primo) return riqLascia();
  if (e.tipo !== 'clic') return false;
  if (RIQ.mangia) { RIQ.mangia = false; return true; }
  if (!riqAmmesso(e) || e.sotto()) return false;   // un clic su un oggetto resta del nucleo: lo seleziona
  // un clic nel vuoto: come sempre svuota la selezione (non con Maiusc, non dentro un comando), e in più apre il riquadro a due clic
  if (!e.maiusc && !W.sessione.attiva()) W.selezione.svuota();
  RIQ.primo = RIQ.a = e.mondo; RIQ.trascina = false; riqSegna();
  return true;
}, 50);

// il riquadro sulla tela di sopra: un velo del suo tono e il contorno, continuo per la finestra e tratteggiato per interseca
sovrapposizione((c, { schermo, colore: tono }) => {
  if (!RIQ.primo || !RIQ.a) return;
  const [x1, y1] = schermo(RIQ.primo), [x2, y2] = schermo(RIQ.a), finestra = riqModo(RIQ.primo, RIQ.a) === 'finestra';
  const x = Math.round(Math.min(x1, x2)) + 0.5, y = Math.round(Math.min(y1, y2)) + 0.5, largo = Math.round(Math.abs(x2 - x1)), alto = Math.round(Math.abs(y2 - y1));
  c.fillStyle = c.strokeStyle = tono(finestra ? '--ink-azzurro' : '--ok');
  c.globalAlpha = 0.14; c.fillRect(x, y, largo, alto);
  c.globalAlpha = 1; c.lineWidth = 1.2; c.setLineDash(finestra ? [] : [7, 4]); c.strokeRect(x, y, largo, alto);
}, 40);

// Esc con un riquadro aperto lo lascia soltanto, prima di ogni altra cosa; aprire un altro disegno anche
addEventListener('keydown', e => { if (e.key === 'Escape' && RIQ.primo && riqLascia()) e.stopImmediatePropagation(); }, true);
alla('aperto', riqLascia);
alla('comando', () => { if (RIQ.primo && !riqAmmesso()) riqLascia(); });
