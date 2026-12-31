// VISTA: quale parte del disegno si vede e a che ingrandimento. Nucleo: solo conti, niente pagina.
//   vista = { cx, cy, zoom, largo, alto }     (cx, cy) è il punto del disegno al centro dell'area; zoom = pixel per metro;
//                                             largo e alto sono le misure dell'area in pixel (le scrive l'area di disegno)
// Nel disegno l'asse Y sale, sullo schermo scende: la conversione sta solo qui.
const ZOOM_MINIMO = 0.01, ZOOM_MASSIMO = 100000;

const vistaNuova = () => ({ cx: 5, cy: 3.5, zoom: 60, largo: 1000, alto: 700 });
// v.giro, in gradi, gira il disegno intorno al centro dell'area: serve dentro una finestra ruotata di una tavola. Di solito manca.
// vistaSchermo(v, [x,y]) -> [sx, sy] in pixel dall'angolo in alto a sinistra dell'area.   vistaMondo fa il contrario.
function vistaSchermo(v, p) {
  let x = p[0] - v.cx, y = p[1] - v.cy;
  if (v.giro) [x, y] = pPolare([0, 0], Math.hypot(x, y), Math.atan2(y, x) * 180 / Math.PI + v.giro);
  return [x * v.zoom + v.largo / 2, v.alto / 2 - y * v.zoom];
}
function vistaMondo(v, s) {
  let x = (s[0] - v.largo / 2) / v.zoom, y = (v.alto / 2 - s[1]) / v.zoom;
  if (v.giro) [x, y] = pPolare([0, 0], Math.hypot(x, y), Math.atan2(y, x) * 180 / Math.PI - v.giro);
  return [x + v.cx, y + v.cy];
}
// vistaRiquadro(v) -> la parte di disegno che si vede (con il giro, il riquadro che la contiene)
const vistaRiquadro = v => rqDaPunti([[0, v.alto], [v.largo, 0], ...(v.giro ? [[0, 0], [v.largo, v.alto]] : [])].map(s => vistaMondo(v, s)));

// vistaZooma(v, 1.25, [sx, sy]): ingrandisce tenendo fermo il punto che sta sotto il cursore
function vistaZooma(v, fattore, schermo = [v.largo / 2, v.alto / 2]) {
  const fermo = vistaMondo(v, schermo);
  v.zoom = Math.max(ZOOM_MINIMO, Math.min(ZOOM_MASSIMO, v.zoom * fattore));
  const dopo = vistaMondo(v, schermo);
  v.cx += fermo[0] - dopo[0]; v.cy += fermo[1] - dopo[1];
  return v;
}
// vistaSposta(v, dx, dy): trascina il disegno di dx, dy pixel
function vistaSposta(v, dx, dy) { const a = vistaMondo(v, [0, 0]), b = vistaMondo(v, [dx, dy]); v.cx -= b[0] - a[0]; v.cy -= b[1] - a[1]; return v; }
// vistaInquadra(v, riquadro): mostra tutto il riquadro, con un margine. Un riquadro vuoto o senza misura lascia la vista com'è.
function vistaInquadra(v, rq, margine = 0.08) {
  if (rqEVuoto(rq)) return v;
  const largo = Math.max(rq.x2 - rq.x1, 1e-6), alto = Math.max(rq.y2 - rq.y1, 1e-6);
  v.zoom = Math.max(ZOOM_MINIMO, Math.min(ZOOM_MASSIMO, Math.min(v.largo / largo, v.alto / alto) * (1 - 2 * margine)));
  [v.cx, v.cy] = rqCentro(rq);
  return v;
}

// FOGLI: misure della carta in millimetri (lato corto, lato lungo). Servono alle tavole.
const FOGLI = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
