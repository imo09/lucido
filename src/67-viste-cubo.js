// CUBO DI NAVIGAZIONE: in alto a destra sul Modello, sulla pianta e sulla vista 3D. Dice da che parte si guarda; un clic su una faccia, uno spigolo
// o un vertice porta a quella vista, trascinandolo si gira intorno all'edificio. È disegnato su una tela sua: la libreria del 3D non serve finché si resta in pianta.
//   CUBO.dir, CUBO.alz   da che parte si guarda, come in vstVerso: 90 verso nord; 90 gradi di alzata è la pianta

const CUBO = { nodo: null, tela: null, dir: 90, alz: 90, sopra: null, giu: null, daFare: false, moto: 0 };
// nome, normale, e i due assi della scritta (verso destra e verso l'alto)
const CUBO_FACCE = [['Alto', [0, 0, 1], [1, 0, 0], [0, 1, 0]], ['Basso', [0, 0, -1], [1, 0, 0], [0, -1, 0]], ['Fronte', [0, -1, 0], [1, 0, 0], [0, 0, 1]], ['Retro', [0, 1, 0], [-1, 0, 0], [0, 0, 1]], ['Sinistra', [-1, 0, 0], [0, -1, 0], [0, 0, 1]], ['Destra', [1, 0, 0], [0, 1, 0], [0, 0, 1]]];
const CUBO_BORDO = 0.62, CUBO_RAGGIO = 0.27;   // da dove comincia lo spigolo, su una faccia; quanto è mezzo lato rispetto alla tela
// cuboAssi(dir, alz) -> { v, destra, su }, anche guardando dritto in giù, dove "l'alto" da solo non basta
function cuboAssi(dir, alz) { const v = vstVerso(dir, alz), a = dir * Math.PI / 180, destra = [Math.sin(a), -Math.cos(a), 0]; return { v, destra, su: v3Croce(destra, v) }; }
// cuboVista(direzione) -> { dir, alz } per guardare il cubo da quella parte; dalla pianta e da sotto il nord sta in alto
function cuboVista([x, y, z]) { return { dir: x || y ? aNorma(Math.atan2(-y, -x) * 180 / Math.PI) : 90, alz: Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI }; }

function cuboCostruisci(area) {
  CUBO.tela = el('canvas', { id: 'cubo-tela', role: 'img', 'aria-label': 'Cubo di navigazione' });
  const altre = el('button.bq', { type: 'button', id: 'cubo-viste', 'aria-label': 'Viste e piani', title: 'Viste e piani', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => menuApri(altre, cuboVoci) }, icona('tredi'));
  CUBO.nodo = el('div.sopra-area', { id: 'cubo', hidden: true }, CUBO.tela, altre);
  area.append(CUBO.nodo);
  const t = CUBO.tela, dove = e => { const r = t.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  t.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); t.setPointerCapture(e.pointerId); CUBO.giu = { x: e.clientX, y: e.clientY, mosso: false }; });
  t.addEventListener('pointermove', e => {
    const g = CUBO.giu;
    if (!g) { CUBO.sopra = cuboSotto(dove(e)); return cuboRidisegna(); }
    if (!g.mosso && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4) return;
    if (!g.mosso) { g.mosso = true; CUBO.sopra = null; trediApri({ ferma: true }); }
    trediGira((g.x - e.clientX) * 0.8, (e.clientY - g.y) * 0.8);
    g.x = e.clientX; g.y = e.clientY;
  });
  const su = e => { const g = CUBO.giu; CUBO.giu = null; if (g && !g.mosso && e.type === 'pointerup') { const z = cuboSotto(dove(e)); if (z) trediVai(cuboVista(z.n)); } };
  t.addEventListener('pointerup', su); t.addEventListener('pointercancel', su);
  t.addEventListener('pointerleave', () => { if (!CUBO.giu) { CUBO.sopra = null; cuboRidisegna(); } });
  t.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  for (const nome of ['documento', 'aperto', 'tavola', 'vista', 'modo']) alla(nome, cuboAggiorna);
  alla('tema', cuboRidisegna);
}
// il cubo c'è solo sul Modello, e solo se c'è un edificio da guardare
function cuboAggiorna() {
  if (!W || !CUBO.nodo) return;
  const serve = !W.tavola && (TREDI.aperta || W.doc.oggetti.some(o => o.tipo === 'muro' || o.tipo === 'solaio' || o.tipo === 'tetto'));
  if (!TREDI.aperta) { CUBO.dir = aNorma(90 - (W.vista.giro || 0)); CUBO.alz = 90; }
  CUBO.nodo.hidden = !serve;
  if (serve) cuboRidisegna();
}
function cuboRidisegna() { if (CUBO.daFare) return; CUBO.daFare = true; requestAnimationFrame(() => { CUBO.daFare = false; if (CUBO.nodo && !CUBO.nodo.hidden) cuboDisegna(); }); }
// cuboSotto([x, y] da -1 a 1) -> { n, faccia, a, b }: la faccia, lo spigolo o il vertice sotto il puntatore
function cuboSotto(p) {
  const { v, destra, su } = cuboAssi(CUBO.dir, CUBO.alz), q = p.map(x => x / (2 * CUBO_RAGGIO)), piano = d => [v3Scalare(d, destra), v3Scalare(d, su)];
  for (const [faccia, n, u, w] of CUBO_FACCE) {
    if (v3Scalare(n, v) > -0.02) continue;
    const c = piano(n), U = piano(u), V = piano(w), det = edilVettore(U, V), d = pMeno(q, c), a = edilVettore(d, V) / det, b = edilVettore(U, d) / det;
    if (Math.abs(a) > 1 || Math.abs(b) > 1) continue;
    const i = Math.abs(a) > CUBO_BORDO ? Math.sign(a) : 0, j = Math.abs(b) > CUBO_BORDO ? Math.sign(b) : 0;
    return { faccia, n: v3Somma(v3Somma(n, u, i), w, j), i, j };
  }
  return null;
}
function cuboDisegna() {
  const t = CUBO.tela, L = t.clientWidth, k = devicePixelRatio || 1;
  if (!L) return;
  if (t.width !== Math.round(L * k)) t.width = t.height = Math.round(L * k);
  const c = t.getContext('2d'), { v, destra, su } = cuboAssi(CUBO.dir, CUBO.alz), R = L * CUBO_RAGGIO, piano = d => [L / 2 + v3Scalare(d, destra) * R, L / 2 - v3Scalare(d, su) * R], giro = P => { c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); };
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, L, L);
  // la bussola, sotto il cubo: il nord è quello del disegno, in alto sulla pianta
  const bussola = () => {
    c.strokeStyle = colore('--contorno'); c.lineWidth = 1; c.globalAlpha = 0.8;
    giro(Array.from({ length: 48 }, (_, i) => { const q = pPolare([0, 0], 1.45, i * 7.5); return piano([q[0], q[1], -1]); })); c.stroke(); c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [s, x, y] of [['N', 0, 1], ['E', 1, 0], ['S', 0, -1], ['O', -1, 0]]) { c.font = `${s === 'N' ? 600 : 400} ${Math.round(L * 0.095)}px "Space Grotesk", system-ui, sans-serif`; c.fillStyle = colore(s === 'N' ? '--accento-testo' : '--testo-2'); const q = piano([x * 1.45, y * 1.45, -1]); if (Math.abs(CUBO.alz) < 14 && Math.abs(q[0] - L / 2) < R * 1.3) continue; c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(...q, L * 0.06, 0, 7); c.fill(); c.restore(); c.fillText(s, ...q); }
  };
  const daSotto = CUBO.alz < 0;
  if (!daSotto) bussola();
  const z = CUBO.sopra;
  for (const [nome, n, u, w] of CUBO_FACCE) {
    const verso = v3Scalare(n, v);
    if (verso > -0.02) continue;
    const punto = (a, b) => piano(v3Somma(v3Somma(n, u, a), w, b)), rett = (a0, a1, b0, b1) => giro([punto(a0, b0), punto(a1, b0), punto(a1, b1), punto(a0, b1)]);
    rett(-1, 1, -1, 1);
    c.fillStyle = colore('--rialzo'); c.fill();
    c.globalAlpha = (1 + verso) * 0.8; c.fillStyle = colore('--piano'); c.fill(); c.globalAlpha = 1;   // più una faccia è di taglio, più è scura
    if (z) {   // ciò che un clic sceglierebbe, su tutte le facce che lo toccano
      const [i, j] = [v3Scalare(z.n, u), v3Scalare(z.n, w)], k = CUBO_BORDO, fra = x => (x > 0.5 ? [k, 1] : x < -0.5 ? [-1, -k] : [-k, k]);
      if (v3Scalare(z.n, n) > 0.5) { rett(...fra(i), ...fra(j)); c.fillStyle = colore('--accento'); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1; }
    }
    rett(-1, 1, -1, 1); c.strokeStyle = colore('--contorno'); c.lineWidth = 1; c.lineJoin = 'round'; c.stroke();
    if (verso < -0.25) {
      const [ux, uy] = pMeno(piano(u), piano([0, 0, 0])), [wx, wy] = pMeno(piano(w), piano([0, 0, 0])), o = punto(0, 0), alto = 0.46;
      c.save(); c.transform(ux, uy, -wx, -wy, o[0], o[1]); c.fillStyle = colore('--testo'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 20px "Space Grotesk", system-ui, sans-serif'; c.scale(alto / 20, alto / 20); c.fillText(nome, 0, 1); c.restore();
    }
  }
  if (daSotto) bussola();
}
// il menu accanto al cubo: le stesse viste, per chi usa la tastiera, e quali piani si vedono
function cuboVoci() {
  const qui = TREDI.aperta, pari = d => { const x = cuboVista(d); return qui && Math.abs(x.alz - CUBO.alz) < 0.5 && Math.abs(aNorma(x.dir - CUBO.dir + 180) - 180) < 0.5; }, piani = trediPiani();
  return [{ titolo: 'Pianta', segno: !qui, fai: () => trediChiudi() }, { titolo: 'Assonometria', segno: pari([-1, -1, 1]), fai: () => trediVai(cuboVista([-1, -1, 1])) }, { separatore: true },
    ...CUBO_FACCE.filter(([nome]) => nome !== 'Alto').map(([nome, n]) => ({ titolo: nome, segno: pari(n), fai: () => trediVai(cuboVista(n)) })),
    ...(piani.length ? [{ separatore: true }, { titolo: 'Tutto l\'edificio', segno: qui && TREDI.fino === null, fai: () => trediFino(null) }, ...[...piani].reverse().map(p => ({ titolo: 'Fino a ' + mdlDetto(p) + ', senza copertura', segno: qui && TREDI.fino === p.id, fai: () => trediFino(p.id) }))] : []),
    ...(qui ? [{ separatore: true }, { titolo: 'Inquadra tutto', fai: trediTutto }] : [])];
}
