// SOTTOFONDI SUL DISEGNO: si scelgono con un clic, e quelli di una proposta in attesa si vedono prima di accettarla.
//   il clic        sul bordo di un sottofondo, o su un tratto di un disegno collegato, lo sceglie e basta. All'interno lo sceglie se è libero, e il
//                  clic fa anche ciò che faceva prima (svuota la selezione, comincia un riquadro). Uno bloccato all'interno non si sente:
//                  chi ci disegna sopra non lo sceglie per sbaglio. Gli oggetti vengono sempre prima.
//   la proposta    sclicDaRendere, che l'area di disegno usa al posto dei sottofondi del documento, e le cornici sulla tela di sopra
// "Scelto" è quello del pannello Sottofondi (lavoro.sottofondoScelto): cornice, comandi, opacità e pagina valgono allo stesso modo.

const SCLIC_PRESA = 6;   // punti sullo schermo entro cui il bordo si sente

// sclicTrova(doc, punto, tolleranza, dentro) -> { s, bordo }: il sottofondo più in alto sotto il punto, o null. Con dentro vale anche l'interno di uno bloccato.
function sclicTrova(doc, p, tolleranza, dentro = false) {
  for (const s of [...doc.sottofondi].reverse()) {
    const l = docLucido(doc, s.lucido), giro = rifContorno(s);
    if (!s.visibile || !l || !l.visibile || giro.length < 3) continue;
    if (primDistanza({ p: 'linea', punti: giro, chiusa: true }, p) <= tolleranza) return { s, bordo: true };
    if (!poligonoContiene(giro, p)) continue;
    const c = s.genere === 'disegno' && rifContenuto(s), presa = { x1: p[0] - tolleranza, y1: p[1] - tolleranza, x2: p[0] + tolleranza, y2: p[1] + tolleranza };
    if (c && c.stato === 'pronto' && rifPrimitive(doc, s).some(v => rqSiToccano(v.rq, presa) && primDistanza(v.prim, p) <= tolleranza)) return { s, bordo: true };
    if (dentro || !s.bloccato) return { s, bordo: false };
  }
  return null;
}
function sclicScegli(id) { if ((W.sottofondoScelto || null) !== id) rifScegliSottofondo(id, true); }

// prima dei riquadri di selezione (50) e del nucleo (100), dopo le maniglie
puntatore(e => {
  if (e.tipo !== 'clic' || e.tasto !== 0 || e.maiusc || AREA.spazio || W.lettura || W.tavola || RIQ.primo || RIQ.mangia || W.sessione.attiva()) return false;
  if (!W.doc.sottofondi.length) return false;
  const trovato = e.sotto() ? null : sclicTrova(W.doc, e.mondo, SCLIC_PRESA / W.vista.zoom);
  sclicScegli(trovato ? trovato.s.id : null);
  if (!trovato || !trovato.bordo) return false;
  W.selezione.svuota();
  return true;
}, 45);
// Esc a riposo lascia il sottofondo scelto, come fa con gli oggetti
alla('selezione', () => { if (W && W.sottofondoScelto && W.selezione.quanti()) sclicScegli(null); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !W || !W.sottofondoScelto || document.body.dataset.vista !== 'lavoro' || document.querySelector('dialog[open], .menu') || infoAperta) return;
  if (W.sessione.attiva() || W.registro.proposta || RIQ.primo || (e.target instanceof Element && e.target.matches('input, textarea, select') && (e.target.id !== 'comando' || e.target.value))) return;
  sclicScegli(null);
}, true);

// clic destro nel vuoto sopra un sottofondo, anche bloccato: le azioni dei tre puntini del pannello
const sclicSotto = d => !W.tavola && sclicTrova(W.doc, d.punto, SCLIC_PRESA / W.vista.zoom, true);
voceContesto({ dove: 'vuoto', id: 'sottofondo', titolo: d => 'Sottofondo ' + sclicSotto(d).s.nome, icona: 'sottofondi', ordine: 5, quando: d => !!sclicSotto(d), sotto: d => rifVociDi(sclicSotto(d).s) });

// ---------- in una proposta ----------
// sclicDiverso(proposta, doc) -> { nuovi, tolti, cambiati: [{ prima, dopo }] }: che cosa la proposta fa ai sottofondi
function sclicDiverso(proposta, doc) {
  const prima = new Map(doc.sottofondi.map(s => [s.id, s])), dopo = new Map(proposta.doc.sottofondi.map(s => [s.id, s]));
  return { nuovi: [...dopo.values()].filter(s => !prima.has(s.id)), tolti: [...prima.values()].filter(s => !dopo.has(s.id)),
    cambiati: [...dopo.values()].filter(s => prima.has(s.id) && prima.get(s.id) !== s && JSON.stringify(prima.get(s.id)) !== JSON.stringify(s)).map(s => ({ prima: prima.get(s.id), dopo: s })) };
}
// sclicDaRendere(lavoro) -> [{ s, di }]: i sottofondi da disegnare e il lavoro o la proposta da cui vengono. Quelli che la proposta toglie si vedono ancora, sotto.
function sclicDaRendere(lavoro) {
  const p = lavoro.registro.proposta;
  if (!p) return lavoro.doc.sottofondi.map(s => ({ s, di: lavoro }));
  return [...sclicDiverso(p, lavoro.doc).tolti.map(s => ({ s, di: lavoro })), ...p.doc.sottofondi.map(s => ({ s, di: p }))];
}
sovrapposizione((c, { schermo, colore: ruolo, lavoro }) => {
  const p = lavoro.registro.proposta;
  if (!p || lavoro.tavola) return;
  const d = sclicDiverso(p, lavoro.doc), cornice = (s, tono, tratto) => {
    if (!s.visibile) return;
    c.strokeStyle = ruolo(tono); c.lineWidth = 2; c.setLineDash(tratto); c.globalAlpha = 1;
    c.beginPath(); rifContorno(s).forEach((q, i) => { const [x, y] = schermo(q); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.stroke();
  };
  for (const s of [...d.tolti, ...d.cambiati.map(x => x.prima)]) cornice(s, '--rimozione', []);
  for (const s of [...d.nuovi, ...d.cambiati.map(x => x.dopo)]) cornice(s, '--proposta', [5, 3]);
}, 35);
