// VISTA 3D: lo stesso disegno, con la stessa selezione, guardato intorno. Usa three.js, in lib/three, caricata al primo uso (contratti, H7 e O7).
// Qui si guarda, si sceglie e si cambiano le proprietà; si disegna in pianta. I solidi sono quelli di vstSolidi: gli stessi di sezioni e prospetti.
//   sinistro trascina: gira      destro, centrale o due dita: sposta      rotella o pizzico: ingrandisce      clic: sceglie

const TREDI = { aperta: false, lib: null, tentativi: 0, nodo: null, tela: null, messaggio: null, resa: null, scena: null, occhio: {}, pezzi: [], fino: null, chiave: '', centro: [0, 0, 0], dist: 20, moto: null, daFare: false, giu: null, dita: new Map(), pizzico: null };
const TREDI_CAMPO = 32;   // gradi: l'apertura dell'occhio in prospettiva

Object.assign(ICONE, { tredi: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5l8-4.5M12 12v9',
  sezione: 'M4 20V9l8-5l8 5v11zM7.5 20v-8.5L12 8.7M7.5 15l4.5-4.5M7.5 19.5L12 15M12 2v20', vista: 'M3 20.5h18M5 20.5V10l7-5l7 5v10.5M8.5 12.5h3v3h-3zM14 20.5v-7h2.5v7', esportaifc: 'M12 5H4v15h15v-8M14 10l6.5-6.5M15.5 3.5h5v5M7.5 13l4-2.2l4 2.2v3.5l-4 2l-4-2z' });

function trediLibreria() {
  return TREDI.lib || (TREDI.lib = import('./lib/three/three.module.js' + (TREDI.tentativi ? '?' + TREDI.tentativi : ''))
    .catch(() => { TREDI.lib = null; TREDI.tentativi++; throw erroreUtente('Per la prima vista 3D serve la rete: riprova', 'rete'); }));
}
function trediCostruisci(area) {
  TREDI.tela = el('canvas', { id: 'tredi-tela', tabindex: '0', role: 'img', 'aria-label': 'Edificio in tre dimensioni' });
  TREDI.messaggio = el('p', { id: 'tredi-messaggio', role: 'status' });
  TREDI.nodo = el('div', { id: 'tredi', hidden: true }, TREDI.tela, TREDI.messaggio, el('div.sopra-area', { id: 'tredi-barra' },
    el('button.btn', { type: 'button', id: 'tredi-pianta', onclick: () => trediChiudi(), testo: 'Torna alla pianta' }), el('span', { id: 'tredi-detto' })));
  area.append(TREDI.nodo);
  new ResizeObserver(trediMisura).observe(TREDI.nodo);
  const t = TREDI.tela;
  t.addEventListener('pointerdown', trediGiu); t.addEventListener('pointermove', trediMosso); t.addEventListener('pointerup', trediSu); t.addEventListener('pointercancel', trediSu);
  t.addEventListener('wheel', e => { e.preventDefault(); trediZoom(Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0012)), trediDove(e)); }, { passive: false });
  t.addEventListener('contextmenu', e => e.preventDefault());
  t.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  t.addEventListener('auxclick', e => { if (e.button === 1 && e.detail === 2) trediTutto(); });
  t.addEventListener('keydown', e => {
    const passo = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 15], ArrowDown: [0, -15] }[e.key];
    if (e.ctrlKey || e.altKey || e.metaKey || !(passo || ['+', '-'].includes(e.key))) return;
    e.preventDefault(); e.stopPropagation();
    if (passo) trediGira(...passo); else trediZoom(e.key === '+' ? 0.8 : 1.25);
  });
  const se = fai => () => { if (TREDI.aperta) fai(); };
  for (const nome of ['documento', 'proposta']) alla(nome, se(trediRifai));
  alla('selezione', se(trediTinte)); alla('tema', se(() => { TREDI.chiave = ''; trediRifai(); }));
  alla('aperto', se(() => trediChiudi())); alla('tavola', se(() => { if (W.tavola) trediChiudi(); }));
  // un comando che chiede un punto o degli oggetti si dà in pianta
  alla('comando', se(() => { const a = W.sessione.attiva(); if (a && ['punto', 'distanza', 'angolo', 'oggetto', 'selezione'].includes(a.richiesta.tipo)) { trediChiudi(); avviso(a.comando.titolo + ' si dà in pianta'); } }));
}

// ---------- aprire e chiudere ----------
// trediApri({ ferma }): mostra la vista 3D. ferma: senza portarla in assonometria, perché la sta girando il cubo
async function trediApri({ ferma = false } = {}) {
  if (TREDI.aperta || !W) return;
  if (W.tavola) tavApri(null);
  W.sessione.termina();
  TREDI.aperta = true; TREDI.chiave = ''; TREDI.centro = null;
  TREDI.nodo.hidden = false;
  document.getElementById('area').dataset.tredi = 'si';
  CUBO.dir = 90; CUBO.alz = 90;
  trediDice('Apro la vista 3D');
  cuboAggiorna(); notizia('tredi', true);
  if (!ferma) trediVai(cuboVista([-1, -1, 1]));
  try {
    const T = await trediLibreria();
    if (!TREDI.aperta) return;
    if (!TREDI.resa) trediPrepara(T);
    trediMisura(); trediRifai();
  } catch (e) {
    if (!TREDI.aperta) return;
    trediChiudi();
    avviso(e.utente ? e.message : 'Questo dispositivo non mostra il 3D. Le assonometrie si fanno lo stesso: comando VS', { durata: 6 });
  }
}
function trediChiudi() {
  if (!TREDI.aperta) return;
  cancelAnimationFrame(TREDI.moto); TREDI.moto = null; TREDI.aperta = false; TREDI.giu = TREDI.pizzico = null; TREDI.dita.clear();
  const fuoco = TREDI.nodo.contains(document.activeElement);
  TREDI.nodo.hidden = true;
  delete document.getElementById('area').dataset.tredi;
  if (fuoco) AREA.sopra.focus({ preventScroll: true });
  cuboAggiorna(); ridisegna(); notizia('tredi', false);
}
const trediDice = testo => { TREDI.messaggio.textContent = testo; TREDI.messaggio.hidden = !testo; };
function trediPrepara(T) {
  TREDI.T = T;
  TREDI.resa = new T.WebGLRenderer({ canvas: TREDI.tela, antialias: true, preserveDrawingBuffer: true });
  TREDI.scena = new T.Scene();
  TREDI.occhio = { prospettiva: new T.PerspectiveCamera(TREDI_CAMPO, 1, 0.1, 1000), dritto: new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000) };
  TREDI.cielo = new T.HemisphereLight(0xffffff, 0xffffff, 1.9); TREDI.cielo.position.set(0, 0, 1);
  TREDI.sole = new T.DirectionalLight(0xffffff, 1.5);
  TREDI.scena.add(TREDI.cielo, TREDI.sole, TREDI.sole.target);
}
function trediMisura() {
  const r = TREDI.nodo.getBoundingClientRect();
  if (!TREDI.resa || !r.width || !r.height) return;
  TREDI.largo = r.width; TREDI.alto = r.height;
  TREDI.resa.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); TREDI.resa.setSize(r.width, r.height, false);
  trediDisegna();
}

// ---------- dai solidi alla scena ----------
// quanto inchiostro in ogni pezzo, sul fondo chiaro e sul fondo scuro: un plastico, non un render
const TREDI_TINTE = { muro: [0.05, 0.62], pilastro: [0.3, 0.45], trave: [0.22, 0.5], solaio: [0.16, 0.5], scala: [0.12, 0.56], tetto: [0.34, 0.5, '--ink-marrone'], telaio: [0.02, 0.78], anta: [0.4, 0.6, '--ink-marrone'], vetro: [0.45, 0.5, '--ink-azzurro'],
  // gli arredi, secondo la materia
  ceramica: [0.02, 0.85], laccato: [0.06, 0.75], legno: [0.28, 0.36, '--ink-marrone'], tessuto: [0.22, 0.34, '--ink-acqua'], cuscino: [0.04, 0.8], pietra: [0.3, 0.45], acciaio: [0.22, 0.62], metallo: [0.45, 0.6], zoccolo: [0.5, 0.35], 'vetro-scuro': [0.72, 0.3], fuoco: [0.8, 0.2], nero: [0.85, 0.15],
  foglia: [0.3, 0.4, '--ink-verde'], tronco: [0.5, 0.3, '--ink-marrone'], acqua: [0.3, 0.45, '--ink-azzurro'], sabbia: [0.16, 0.5, '--ink-marrone'], pelle: [0.12, 0.6, '--ink-marrone'] };
function trediTinta(ruolo) {
  const T = TREDI.T, scuro = document.documentElement.dataset.tema === 'scuro', [chiara, scura, ruoloTinta = '--ink-nero'] = TREDI_TINTE[ruolo] || TREDI_TINTE.muro;
  return new T.Color(colore('--tavolo')).lerp(new T.Color(colore(ruoloTinta)), scuro ? scura : chiara);
}
const trediPiani = () => mdlQuadro(W.doc).piani.map(x => x.piano);   // anche quello sottinteso, se nel disegno non ce ne sono
// i corpi che si vedono: con "fino a un piano" niente di ciò che gli sta sopra, e nemmeno la sua copertura
function trediCorpi() {
  const { corpi } = vstSolidi(W.doc), piani = trediPiani(), p = piani.find(x => x.id === TREDI.fino);
  if (!p) return corpi;
  const sotto = new Set(piani.filter(x => x.quota <= p.quota + 1e-6).map(x => x.id));
  return corpi.filter(c => sotto.has(c.piano) && !(c.tipo === 'tetto' && c.piano === p.id));
}
// la parte di un poligono convesso dove n per p è al più d
function trediMeta(P, n, d) {
  const r = [], h = P.map(p => v3Scalare(p, n) - d);
  P.forEach((p, i) => { const j = (i + 1) % P.length; if (h[i] <= 0) r.push(p); if ((h[i] < 0 && h[j] > 0) || (h[i] > 0 && h[j] < 0)) r.push(v3Somma(p, v3Meno(P[j], p), h[i] / (h[i] - h[j]))); });
  return r;
}
const trediArea = (P, n) => P.reduce((t, p, i) => (i < 2 ? t : t + v3Scalare(v3Croce(v3Meno(P[i - 1], P[0]), v3Meno(p, P[0])), n) / 2), 0);
// trediScoperte(corpi) -> faccia -> i pezzi che si vedono: dove due solidi si toccano non c'è niente da disegnare, e sulla facciata affiorerebbe un filo chiaro
function trediScoperte(corpi) {
  const facce = corpi.flatMap(c => c.celle.flatMap(x => x.facce)), cerca = vstScatole(facce, f => vstLimiti(f.punti, 3, 1e-4)), r = new Map();
  for (const f of facce) {
    const d = v3Scalare(f.n, f.punti[0]);
    let pezzi = [f.punti];
    for (const k of cerca(...vstLimiti(f.punti, 3))) {
      const g = facce[k];
      if (v3Scalare(f.n, g.n) > -0.99999 || g.punti.some(p => Math.abs(v3Scalare(f.n, p) - d) > 1e-4)) continue;
      pezzi = pezzi.flatMap(P => {
        const resto = [];
        for (let i = 0; i < g.punti.length && P.length > 2; i++) {
          const a = g.punti[i], l = v3Meno(g.punti[(i + 1) % g.punti.length], a);
          if (v3Lungo(l) < 1e-6) continue;
          const m = v3Uno(v3Croce(l, g.n)), q = v3Scalare(m, a), via = trediMeta(P, v3Per(m, -1), -q);
          if (via.length > 2 && trediArea(via, f.n) > 1e-5) resto.push(via);
          P = trediMeta(P, m, q);
        }
        return resto;
      });
      if (!pezzi.length) break;
    }
    r.set(f, pezzi);
  }
  return r;
}
function trediRifai() {
  const T = TREDI.T;
  if (!TREDI.aperta || !TREDI.resa) return;
  if (TREDI.fino !== null && !trediPiani().some(p => p.id === TREDI.fino)) TREDI.fino = null;
  const chiave = vstChiave(W.doc) + '/' + W.doc.id + '/' + TREDI.fino + '/' + docRevisione(W.doc);
  if (chiave === TREDI.chiave) return trediDisegna();
  TREDI.chiave = chiave;
  for (const o of TREDI.pezzi) { TREDI.scena.remove(o); o.geometry.dispose(); o.material.dispose(); }
  TREDI.pezzi = [];
  const corpi = trediCorpi(), scatola = vstScatola(corpi), presunte = mdlAvvisi(W.doc);
  TREDI.scena.background = new T.Color(colore('--tavolo'));
  document.getElementById('tredi-detto').textContent = ['Edificio in 3D', ...(TREDI.fino !== null ? ['fino a ' + mdlDetto(trediPiani().find(p => p.id === TREDI.fino))] : []), ].join(', ') + (presunte.length ? '. ' + presunte[0] : '');
  TREDI.scatola = scatola;
  trediDice(scatola ? '' : 'Nel disegno non c\'è ancora un edificio: disegna dei muri, in pianta');
  if (!scatola) return trediDisegna();
  // una rete per ciò che è pieno e una per i vetri; di ogni oggetto si sa quali triangoli sono suoi
  for (const vetro of [false, true]) {
    const suoi = corpi.filter(c => (c.ruolo === 'vetro') === vetro), scoperte = trediScoperte(suoi), P = [], N = [], tratti = [];
    // il bordo di un solaio ha la tinta dei muri: su una facciata continua, e non è una fascia
    for (const c of suoi) for (const bordo of c.ruolo === 'solaio' ? [false, true] : [null]) {
      const da = P.length / 3;
      for (const x of c.celle) for (const f of x.facce) if (bordo === null || bordo === (Math.abs(f.n[2]) < 0.5)) for (const Q of scoperte.get(f)) for (let i = 1; i + 1 < Q.length; i++) for (const p of [Q[0], Q[i], Q[i + 1]]) { P.push(...p); N.push(...f.n); }
      tratti.push({ id: c.id, ruolo: bordo ? 'muro' : c.materia || c.ruolo, da, a: P.length / 3 });
    }
    if (!P.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(P.length), 3));
    const rete = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...(vetro ? { transparent: true, opacity: 0.45, depthWrite: false } : {}) }));
    rete.userData.tratti = tratti;
    TREDI.pezzi.push(rete);
  }
  const spigoli = (TREDI.fino !== null ? vstSpigoli(corpi) : vstSpigoliDi(vstSolidi(W.doc))).filter(s => !s.liscio), g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(spigoli.flatMap(s => [...s.a, ...s.b]), 3));
  TREDI.pezzi.push(new T.LineSegments(g, new T.LineBasicMaterial({ color: new T.Color(colore('--ink-nero')), transparent: true, opacity: 0.55 })));
  // il terreno: una maglia di un metro, sotto il piano più basso
  const [a, b] = scatola, M = 2, da = [Math.floor(a[0]) - M, Math.floor(a[1]) - M], al = [Math.ceil(b[0]) + M, Math.ceil(b[1]) + M], passo = Math.max(1, Math.ceil(Math.max(al[0] - da[0], al[1] - da[1]) / 100)), R = [], z = a[2] - 0.005;
  for (let x = da[0]; x <= al[0]; x += passo) R.push(x, da[1], z, x, al[1], z);
  for (let y = da[1]; y <= al[1]; y += passo) R.push(da[0], y, z, al[0], y, z);
  const maglia = new T.BufferGeometry();
  maglia.setAttribute('position', new T.Float32BufferAttribute(R, 3));
  TREDI.pezzi.push(new T.LineSegments(maglia, new T.LineBasicMaterial({ color: new T.Color(colore('--griglia')) })));
  TREDI.scena.add(...TREDI.pezzi);
  if (!TREDI.centro) trediTutto();
  trediTinte();
}
// i colori: ciò che è scelto prende l'accento
function trediTinte() {
  if (!TREDI.T) return;
  const tinte = new Map(), di = r => { if (!tinte.has(r)) tinte.set(r, trediTinta(r)); return tinte.get(r); }, scelta = new TREDI.T.Color(colore('--accento'));
  for (const o of TREDI.pezzi) if (o.userData.tratti) {
    const c = o.geometry.getAttribute('color');
    for (const t of o.userData.tratti) { const x = W.selezione.ha(t.id) ? scelta : di(t.ruolo); for (let i = t.da; i < t.a; i++) c.setXYZ(i, x.r, x.g, x.b); }
    c.needsUpdate = true;
  }
  trediDisegna();
}

// ---------- guardare ----------
function trediDisegna() {
  if (TREDI.daFare) return;
  TREDI.daFare = true;
  requestAnimationFrame(() => { TREDI.daFare = false; if (TREDI.aperta && TREDI.resa && TREDI.largo) { trediOcchio(); TREDI.resa.render(TREDI.scena, TREDI.vede); } });
}
// di fronte a una faccia si guarda senza prospettiva, come in un disegno; altrimenti con la prospettiva
const trediDritta = () => Math.abs(CUBO.alz) > 89.5 || (Math.abs(CUBO.alz) < 0.5 && Math.abs(aNorma(CUBO.dir + 45) % 90 - 45) < 0.5);
function trediOcchio() {
  const { v, su } = cuboAssi(CUBO.dir, CUBO.alz), C = TREDI.centro || [0, 0, 0], dritta = trediDritta(), o = TREDI.vede = dritta ? TREDI.occhio.dritto : TREDI.occhio.prospettiva, grande = TREDI.scatola ? v3Lungo(v3Meno(TREDI.scatola[1], TREDI.scatola[0])) : 20, lontano = dritta ? grande + 50 : TREDI.dist, k = TREDI.largo / TREDI.alto;
  const P = v3Somma(C, v, -lontano), h = TREDI.dist * Math.tan(TREDI_CAMPO * Math.PI / 360);
  if (dritta) { o.left = -h * k; o.right = h * k; o.top = h; o.bottom = -h; } else o.aspect = k;
  const fuori = v3Lungo(v3Meno(C, TREDI.scatola ? v3Per(v3Somma(...TREDI.scatola), 0.5) : C));
  o.near = dritta ? 0.1 : Math.max(0.05, TREDI.dist / 200); o.far = lontano + grande * 2 + fuori + 50;
  o.up.set(...su); o.position.set(...P); o.lookAt(...C); o.updateProjectionMatrix(); o.updateMatrixWorld();
  // la luce viene da sopra la spalla sinistra di chi guarda: ogni faccia ha il suo tono, da qualunque parte
  const { destra } = cuboAssi(CUBO.dir, CUBO.alz), L = v3Somma(v3Somma(v3Per(v, -1), destra, -0.55), su, 0.75);
  TREDI.sole.position.set(...v3Somma(C, L, 10)); TREDI.sole.target.position.set(...C); TREDI.sole.target.updateMatrixWorld();
}
function trediTutto() {
  if (!TREDI.scatola) return;
  const [a, b] = TREDI.scatola, k = Math.min(1, (TREDI.largo || 1) / (TREDI.alto || 1));
  TREDI.centro = v3Per(v3Somma(a, b), 0.5);
  TREDI.dist = Math.max(1, v3Lungo(v3Meno(b, a)) / 2 * 1.08 / Math.sin(TREDI_CAMPO * Math.PI / 360) / k);
  trediDisegna();
}
// trediGira(gradi intorno, gradi in su)
function trediGira(intorno, alto) {
  if (!TREDI.aperta) return;
  cancelAnimationFrame(TREDI.moto); TREDI.moto = null;
  CUBO.dir = aNorma(CUBO.dir + intorno); CUBO.alz = Math.max(-90, Math.min(90, CUBO.alz + alto));
  cuboRidisegna(); trediDisegna();
}
// trediVai({ dir, alz }): ci arriva in un terzo di secondo, o subito se chi usa il dispositivo non vuole movimenti. Dall'alto si torna alla pianta
function trediVai(dove) {
  const allaPianta = dove.alz > 89.9;
  if (allaPianta && !TREDI.aperta) return;
  if (!TREDI.aperta) trediApri({ ferma: true });
  cancelAnimationFrame(TREDI.moto);
  const da = { dir: CUBO.dir, alz: CUBO.alz }, giro = aNorma(dove.dir - da.dir + 180) - 180, inizio = performance.now(), dura = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320;
  const passo = ora => {
    const t = dura ? Math.max(0, Math.min(1, (ora - inizio) / dura)) : 1, k = t * t * (3 - 2 * t);
    CUBO.dir = aNorma(da.dir + giro * k); CUBO.alz = da.alz + (dove.alz - da.alz) * k;
    cuboRidisegna(); trediDisegna();
    TREDI.moto = t < 1 ? requestAnimationFrame(passo) : null;
    if (t === 1 && allaPianta) trediChiudi();
  };
  if (dura) TREDI.moto = requestAnimationFrame(passo); else passo(inizio);
}
function trediFino(id) { TREDI.fino = id; if (TREDI.aperta) trediRifai(); else trediApri(); }
// trediZoom(quanto, punto): il punto sotto il puntatore resta dov'è
function trediZoom(k, p = [0, 0]) {
  const prima = TREDI.dist, dopo = TREDI.dist = Math.max(0.5, Math.min(5000, prima * k)), { destra, su } = cuboAssi(CUBO.dir, CUBO.alz), h = (prima - dopo) * Math.tan(TREDI_CAMPO * Math.PI / 360);
  if (TREDI.centro) TREDI.centro = v3Somma(v3Somma(TREDI.centro, destra, p[0] * h * TREDI.largo / TREDI.alto), su, p[1] * h);
  trediDisegna();
}
function trediSposta(dx, dy) {
  const { destra, su } = cuboAssi(CUBO.dir, CUBO.alz), m = 2 * TREDI.dist * Math.tan(TREDI_CAMPO * Math.PI / 360) / (TREDI.alto || 1);
  if (TREDI.centro) TREDI.centro = v3Somma(v3Somma(TREDI.centro, destra, -dx * m), su, dy * m);
  trediDisegna();
}

// ---------- puntatore ----------
const trediDove = e => { const r = TREDI.tela.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
function trediGiu(e) {
  TREDI.tela.setPointerCapture(e.pointerId);
  TREDI.dita.set(e.pointerId, [e.clientX, e.clientY]);
  TREDI.giu = TREDI.dita.size > 1 ? null : { x: e.clientX, y: e.clientY, mosso: false, sposta: e.button > 0 || e.shiftKey && e.pointerType === 'mouse' && e.button === 1, clic: e.button === 0 };
  TREDI.pizzico = TREDI.dita.size === 2 ? trediDita() : null;
}
function trediDita() { const [a, b] = [...TREDI.dita.values()]; return { c: pMedio(a, b), d: pDist(a, b) || 1 }; }
function trediMosso(e) {
  if (TREDI.dita.has(e.pointerId)) TREDI.dita.set(e.pointerId, [e.clientX, e.clientY]);
  if (TREDI.pizzico && TREDI.dita.size === 2) { const ora = trediDita(), prima = TREDI.pizzico; trediSposta(ora.c[0] - prima.c[0], ora.c[1] - prima.c[1]); trediZoom(prima.d / ora.d); TREDI.pizzico = ora; return; }
  const g = TREDI.giu;
  if (!g) return;
  const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.mosso && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 4 : 9)) return;
  g.mosso = true; g.x = e.clientX; g.y = e.clientY;
  if (g.sposta) trediSposta(dx, dy); else trediGira(-dx * 0.35, dy * 0.35);
}
function trediSu(e) {
  const g = TREDI.giu;
  TREDI.dita.delete(e.pointerId); TREDI.giu = null; TREDI.pizzico = null;
  if (!g || g.mosso || !g.clic || e.type !== 'pointerup') return;
  const id = trediSotto(trediDove(e));
  if (id) { if (e.shiftKey) W.selezione.inverti([id]); else W.selezione.solo([id]); } else if (!e.shiftKey) W.selezione.svuota();
}
// trediSotto([x, y] da -1 a 1) -> l'id dell'oggetto che si vede lì, o null
function trediSotto(p) {
  if (!TREDI.T || !TREDI.vede) return null;
  const raggio = new TREDI.T.Raycaster();
  raggio.setFromCamera(new TREDI.T.Vector2(...p), TREDI.vede);
  const colpo = raggio.intersectObjects(TREDI.pezzi.filter(o => o.userData.tratti), false)[0];
  if (!colpo) return null;
  const v = colpo.faceIndex * 3, t = colpo.object.userData.tratti.find(x => v >= x.da && v < x.a);
  return t ? t.id : null;
}

// ---------- viste che costano ----------
// Se rifare sezioni e prospetti chiede più di un quinto di secondo si aspetta che chi disegna si fermi un momento, poi si rifanno tutte insieme
let vstAttesa = null, vstAdesso = false;
VST_PIGRO.fa = doc => {
  if (!W || doc !== W.doc || vstAdesso || VST_PIGRO.tempo < 200) return false;
  clearTimeout(vstAttesa);
  vstAttesa = setTimeout(() => {
    vstAttesa = null;
    if (!W || doc !== W.doc) return;
    vstAdesso = true;
    try { docStato(doc).volte.sezioni++; for (const o of doc.oggetti) if (o.tipo === 'vista') oggettoIngombro(doc, o); } finally { vstAdesso = false; }
    ridisegna();
  }, 350);
  return true;
};
alla('aperto', () => { VST_PIGRO.ultime.clear(); VST_PIGRO.tempo = 0; });

// ---------- comando e menu ----------
comando({
  nome: 'tredi', sigla: '3D', alias: ['3DVIEW'], titolo: 'Vista 3D', gruppo: 'vista', icona: 'tredi', ordine: 30, solaLettura: true, subito: true, assistente: false,
  parametri: {},
  aiuto: {
    breve: 'Mostra l\'edificio in tre dimensioni, o torna alla pianta.',
    passi: ['Scrivi 3D e Invio, oppure fai clic su una faccia del cubo di navigazione.', 'Trascina per girare intorno; con il tasto destro si sposta, con la rotella si ingrandisce.', 'Scrivi ancora 3D, o scegli Alto sul cubo, per tornare alla pianta.'],
    esempio: '3D Invio',
    attenzione: 'In 3D si guarda, si sceglie e si cambiano le proprietà: si disegna in pianta. La prima volta serve la rete.'
  },
  esegui() { if (TREDI.aperta) { trediChiudi(); return { messaggio: 'Pianta' }; } trediApri(); return { messaggio: 'Vista 3D' }; }
});
voceMenu({ menu: 'Vista', comando: 'tredi', ordine: 12 });
voceMenu({ menu: 'Inserisci', comando: 'sezione', dentro: 'edilizia', ordine: 149.6 });
voceMenu({ menu: 'Inserisci', comando: 'vista', dentro: 'edilizia', ordine: 149.7 });
voceMenu({ menu: 'File', id: 'esporta-ifc', titolo: 'Esporta in IFC', icona: 'esportaifc', ordine: 81, fai: async () => { await scaricaDisegno('ifc'); } });
queueMicrotask(() => { const area = document.getElementById('area'); if (area && !TREDI.nodo) { trediCostruisci(area); cuboCostruisci(area); cuboAggiorna(); } });
