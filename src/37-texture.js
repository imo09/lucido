// TEXTURE: le campiture fatte di un modulo che si ripete (piastrelle, parquet, isolanti, tegole, ...). Motore, senza pagina: si prova con node
// (prove/texture.test.mjs). La forma dei dati è in docs/contratti.md, C1 punto 8 e C2; l'uso in docs/moduli/texture.md.
//   definizione   sta in doc.texture; le pronte in 37-texture-pronte.js, le proprie in 37-texture-personale.js
//   reticolo      il modulo si ripete in orizzontale ogni "largo", in verticale ogni "alto", e ogni fila è spostata di "sfalso"
//   famiglie      i segmenti dritti diventano rette tratteggiate, come in un DXF: si tagliano esatte sul contorno e si scrivono in un HATCH
//   sciolti       curve, e segmenti la cui direzione non si ripete nel reticolo: si disegnano modulo per modulo, tagliati anche loro
// Una texture "vera" ha il modulo in metri, una "carta" in millimetri. A 1:100 le due misure coincidono: 1 m vale 10 mm.

const TEX_CATEGORIE = [['materiali', 'Materiali in sezione'], ['pavimenti', 'Pavimenti'], ['rivestimenti', 'Rivestimenti'], ['coperture', 'Coperture'], ['esterni', 'Esterni e verde'], ['tratteggi', 'Tratteggi semplici']];
const TEX_MISURE = ['vera', 'carta'], TEX_TIPI = ['linea', 'polilinea', 'cerchio', 'arco', 'punto'];
const TEX_FITTO = 0.2;       // millimetri di carta: con i tratti in media più vicini di così la texture non si leggerebbe
const TEX_TANTI = 30000;     // tratti in un'area sola: oltre, si vede la tinta al posto dei tratti
const TEX_PUNTO = 0.3;       // quanto è lungo un punto, in millimetri di carta
const TEX_OGGETTI = 3000;    // oggetti in un modulo, al massimo
const TEX_FONDI = ['tenue', ...INCHIOSTRI];
const texChiave = testo => libChiave(testo).slice(0, 40).replace(/-$/, '');

// ---------- la definizione ----------
// texControlla(definizione) -> pronta all'uso; lancia un errore se non va. I campi che non conosce restano.
function texControlla(d) {
  const no = cosa => new Error('texture ' + ((d && d.nome) || 'senza nome') + ': ' + cosa);
  if (!d || typeof d !== 'object' || typeof d.nome !== 'string' || !d.nome || d.nome !== texChiave(d.nome)) throw no('il nome non va');
  const pronta = { ...d, titolo: typeof d.titolo === 'string' && d.titolo.trim() ? d.titolo.trim() : d.nome, categoria: TEX_CATEGORIE.some(c => c[0] === d.categoria) ? d.categoria : 'tratteggi', sfalso: d.sfalso === undefined ? 0 : d.sfalso };
  if (!TEX_MISURE.includes(d.misura)) throw no('la misura è vera o carta');
  for (const k of ['largo', 'alto']) if (!(d[k] > 1e-6 && d[k] <= 1e6)) throw no('larghezza e altezza del modulo sono più grandi di zero');
  if (!Number.isFinite(pronta.sfalso)) throw no('lo sfalsamento non va');
  if (d.righe !== undefined) {
    if (!Array.isArray(d.righe) || !d.righe.length || d.righe.length > TEX_OGGETTI || !d.righe.every(texRigaBuona)) throw no('le righe non vanno');
    return pronta;
  }
  if (!Array.isArray(d.oggetti) || !d.oggetti.length || d.oggetti.length > TEX_OGGETTI) throw no('il modulo è vuoto, o ha troppi segni');
  pronta.oggetti = d.oggetti.map(o => {
    if (!o || !TEX_TIPI.includes(o.tipo)) throw no('nel modulo vanno linee, spezzate, cerchi, archi e punti');
    const { id, lucido, colore, penna, tipoLinea, segno, segue, ...resto } = oggettoControlla(o);
    return resto;
  });
  return pronta;
}
// una famiglia: [angolo, x, y, dx, dy, tratti], con le rette a una distanza vera una dall'altra
const texRigaBuona = r => Array.isArray(r) && r.length === 6 && r.slice(0, 5).every(Number.isFinite) && Array.isArray(r[5]) && r[5].length % 2 === 0 && r[5].every(t => Number.isFinite(t) && t >= 0) && (!r[5].length || r[5].reduce((a, b) => a + b, 0) > 1e-9)
  && Math.abs(r[4] * Math.cos(disRad(r[0])) - r[3] * Math.sin(disRad(r[0]))) > 1e-9;
function texDocControlla(doc) {
  if (!doc.texture || typeof doc.texture !== 'object' || Array.isArray(doc.texture)) throw new Error('texture del disegno non valide');
  doc.texture = Object.fromEntries(Object.entries(doc.texture).map(([nome, d]) => [nome, texControlla({ ...d, nome })]));
}
const texDi = (doc, nome) => (nome && doc && doc.texture && Object.hasOwn(doc.texture, nome) ? doc.texture[nome] : null);
// texScrivi(ctx, dizionario): l'unico modo di cambiare le definizioni del disegno; senza texture il campo non c'è
const texScrivi = (ctx, texture) => ctx.t.op({ su: 'doc', fa: 'cambia', campi: { texture: Object.keys(texture).length ? texture : undefined } });

// ---------- dal modulo alle famiglie ----------
const TEX_FATTE = new WeakMap();   // definizione -> il suo conto
// texFamiglie(definizione) -> { rette, sciolti, tratti, lungo }: nell'unità del modulo.
//   rette     [{ angolo, base, salto, tratti }]   tratti di lunghezza zero sono punti
//   sciolti   primitive da ripetere modulo per modulo: linee di due punti, archi, cerchi
//   tratti    quanti segni per unità di area;   lungo   quanto tratto per unità di area
function texFamiglie(def) {
  let f = TEX_FATTE.get(def);
  if (!f) TEX_FATTE.set(def, f = texConta(def));
  return f;
}
function texConta(def) {
  const W = def.largo, H = def.alto, s = def.sfalso || 0, area = W * H, toll = 1e-4 * Math.min(W, H), gruppi = new Map(), sciolti = [];
  let rette = [];
  if (def.righe) rette = def.righe.map(([angolo, x, y, dx, dy, tratti]) => ({ angolo: aNorma(angolo), base: [x, y], salto: [dx, dy], tratti }));
  else {
    const metti = (a, b) => {
      const L = pDist(a, b), v = L > toll / 10 ? texVerso([(b[0] - a[0]) / L, (b[1] - a[1]) / L], L, W, H, s, toll) : [1, 0, 1];
      if (!v) return void sciolti.push({ p: 'linea', punti: [a, b] });
      const chiave = v[0] + ' ' + v[1];
      if (!gruppi.has(chiave)) gruppi.set(chiave, { i: v[0], j: v[1], segni: [] });
      gruppi.get(chiave).segni.push({ a: v[2] > 0 ? a : b, L: L > toll / 10 ? L : 0 });
    };
    for (const o of def.oggetti) {
      if (o.tipo === 'punto') metti(o.pos, o.pos);
      else if (o.tipo === 'linea') metti(o.da, o.a);
      else if (o.tipo === 'cerchio') sciolti.push({ p: 'cerchio', c: o.centro, r: o.raggio });
      else if (o.tipo === 'arco') sciolti.push({ p: 'arco', c: o.centro, r: o.raggio, da: o.da, a: o.a });
      else for (const x of disLati(disGiro(o.punti, disArchi(o.punti, o.archi), o.chiusa && o.punti.length > 1))) if (x.p === 'linea') { if (!pUguali(...x.punti, 1e-9)) metti(...x.punti); } else sciolti.push({ p: 'arco', c: x.c, r: x.r, da: x.da, a: x.a });
    }
    for (const g of gruppi.values()) rette.push(...texGruppo(g, W, H, s, toll));
  }
  let tratti = 0, lungo = 0;
  for (const r of rette) {
    const u = pPolare([0, 0], 1, r.angolo), h = Math.abs(pVettore(u, r.salto)), P = r.tratti.reduce((x, y) => x + y, 0), pieno = r.tratti.reduce((x, y, i) => (i % 2 ? x : x + y), 0);
    tratti += P ? r.tratti.length / 2 / P / h : 0.05 / h / Math.max(W, H); lungo += P ? pieno / P / h : 1 / h;
  }
  for (const x of sciolti) { tratti += (x.p === 'linea' ? 1 : 1.5) / area; lungo += (x.p === 'linea' ? pDist(...x.punti) : x.r * disRad(x.p === 'arco' ? arcoAmpiezza(x.da, x.a) : 360)) / area; }
  return { rette, sciolti, tratti, lungo };
}
// texVerso(versore, lunghezza, largo, alto, sfalso, tolleranza) -> [i, j, verso]: il vettore del reticolo con la stessa direzione, il più corto; null se
// non c'è. La tolleranza dice di quanto può spostarsi l'estremo del segmento seguendo quella direzione.
function texVerso(d, L, W, H, s, toll) {
  const verso = d[1] > 1e-12 || (Math.abs(d[1]) <= 1e-12 && d[0] > 0) ? 1 : -1, [dx, dy] = [d[0] * verso, d[1] * verso];
  if (Math.abs(dy) * L <= toll) return [1, 0, d[0] > 0 ? 1 : -1];
  for (let j = 1; j <= 60; j++) {
    const i = Math.round((j * H * dx / dy - j * s) / W), v = [i * W + j * s, j * H];
    if (Math.abs(i) > 400) return null;
    if (Math.abs(v[0] * dy - v[1] * dx) / Math.hypot(...v) * L <= toll) return [i, j, verso];
  }
  return null;
}
// i segni che corrono lungo lo stesso vettore del reticolo, raccolti retta per retta
function texGruppo({ i, j, segni }, W, H, s, toll) {
  const P = [i * W + j * s, j * H], lungo = Math.hypot(...P), u = [P[0] / lungo, P[1] / lungo];
  // il vettore che porta alla retta accanto: i * q - j * p = 1
  let [a, b, x, y, x1, y1] = [i, j, 1, 0, 0, 1];
  while (b) { const q = Math.floor(a / b); [a, b] = [b, a - q * b]; [x, x1] = [x1, x - q * x1]; [y, y1] = [y1, y - q * y1]; }
  const p = -y * Math.sign(a), q = x * Math.sign(a), grezzo = [p * W + q * s, q * H], giri = Math.floor(pScalare(grezzo, u) / lungo + 1e-9), salto = pMeno(grezzo, pPer(P, giri)), h = pVettore(u, salto), righe = [];
  for (const { a: da, L } of segni) {
    const trovata = righe.map(r => { const rel = pMeno(da, r.base), n = Math.round(pVettore(u, rel) / h); return Math.abs(pVettore(u, rel) - n * h) <= toll && r.punti === !L ? [r, pScalare(rel, u) - n * pScalare(salto, u)] : null; }).find(Boolean);
    if (trovata) trovata[0].pezzi.push([trovata[1], L]); else righe.push({ base: da, punti: !L, pezzi: [[0, L]] });
  }
  const angolo = pAngolo([0, 0], u);
  return righe.map(r => {
    const { inizio, tratti } = r.punti ? texGiroPunti(r.pezzi.map(x => x[0]), lungo, toll) : texGiroTratti(r.pezzi, lungo, toll);
    return { angolo, base: pSomma(r.base, pPer(u, inizio)), salto, tratti };
  });
}
const texModulo = (v, P) => { const m = v % P; return m < 0 ? m + P : m; };
function texGiroPunti(posti, P, toll) {
  const p = posti.map(v => { const m = texModulo(v, P); return P - m < toll ? 0 : m; }).sort((a, b) => a - b).filter((v, i, t) => !i || v - t[i - 1] > toll);
  return { inizio: p[0], tratti: p.flatMap((v, i) => [0, (i + 1 < p.length ? p[i + 1] : p[0] + P) - v]) };
}
// i tratti di una retta che si ripete ogni P: uniti dove si toccano; nessun tratto vuol dire una retta continua
function texGiroTratti(pezzi, P, toll) {
  if (pezzi.some(x => x[1] >= P - toll)) return { inizio: 0, tratti: [] };
  const inFila = pezzi.map(([v, L]) => [texModulo(v, P), L]).sort((a, b) => a[0] - b[0]), uniti = [];
  for (const [v, L] of inFila) { const u = uniti[uniti.length - 1]; if (u && v <= u[1] + toll) u[1] = Math.max(u[1], v + L); else uniti.push([v, v + L]); }
  while (uniti.length > 1 && uniti[uniti.length - 1][1] >= uniti[0][0] + P - toll) { const primo = uniti.shift(), u = uniti[uniti.length - 1]; u[1] = Math.max(u[1], primo[1] + P); }
  if (uniti.length === 1 && uniti[0][1] - uniti[0][0] >= P - toll) return { inizio: 0, tratti: [] };
  return { inizio: uniti[0][0], tratti: uniti.flatMap(([a, b], i) => [b - a, (i + 1 < uniti.length ? uniti[i + 1][0] : uniti[0][0] + P) - b]) };
}

// ---------- dal modulo al disegno ----------
const texCarta = (def, o) => (typeof o.carta === 'boolean' ? o.carta : def.misura === 'carta');
// texScala(definizione, tratteggio, scala) -> quanto vale nel disegno, in metri, un'unità del modulo
const texScala = (def, o, scala) => (o.fattore > 0 ? o.fattore : 1) * (def.misura === 'carta' ? 0.1 : 1) * (texCarta(def, o) ? scala / 100 : 1);
const texMatrice = (o, k) => matComponi([k, 0, 0, o.specchiata ? -k : k, 0, 0], matRuota(o.angolo || 0), matTrasla(...(o.partenza || [0, 0])));
// texRette(definizione, tratteggio, scala, punto) -> le famiglie nel disegno, come le vuole libRetteTratti e come si scrivono in un HATCH. punto: quanto
// è lungo un punto; 0 lo lascia lungo zero, come nei file
function texRette(def, o, scala, punto = TEX_PUNTO * scala / 1000) {
  const k = texScala(def, o, scala), m = texMatrice(o, k), giro = [m[0], m[1], m[2], m[3], 0, 0];
  return texFamiglie(def).rette.map(r => {
    const angolo = matAngolo(m, r.angolo), base = matPunto(m, r.base), salto = matPunto(giro, r.salto), tratti = r.tratti.map(t => t * k);
    if (!punto || !tratti.some((t, i) => i % 2 === 0 && t < punto)) return { angolo, base, salto, tratti };
    const corto = Math.min(punto, ...tratti.filter((t, i) => i % 2).map(t => t * 0.6)), alza = tratti.map((t, i) => (i % 2 ? 0 : Math.max(0, corto - t)));
    return { angolo, base: pPolare(base, -alza[0] / 2, angolo), salto, tratti: tratti.map((t, i) => (i % 2 ? t - alza[i - 1] / 2 - alza[(i + 1) % tratti.length] / 2 : t + alza[i])) };
  });
}
// texFitta(definizione, tratteggio, scala) -> '' se si disegna com'è; altrimenti perché si vede solo la tinta: 'fitta' (sulla carta non si leggerebbe)
// o 'tanti' (un modulo piccolo su un'area grande)
function texFitta(def, o, scala) {
  const k = texScala(def, o, scala), f = texFamiglie(def), carta = k * 1000 / scala;
  if (carta / f.lungo < TEX_FITTO || carta / Math.sqrt(f.tratti) < TEX_FITTO) return 'fitta';
  return f.tratti / (k * k) * disAreaNetta(o) > TEX_TANTI ? 'tanti' : '';
}
// texDetta(doc, tratteggio) -> la stessa cosa a parole, '' se non c'è nulla da dire
function texDetta(doc, o) {
  const def = texDi(doc, o.texture), perche = def ? texFitta(def, o, doc.scala) : '';
  return !def ? (o.texture ? 'La texture ' + o.texture + ' non è nel disegno: si vede un tratteggio semplice' : '') : perche === 'fitta' ? 'Troppo fitta a 1:' + doc.scala + ': si vede solo la tinta'
    : perche ? 'Troppi tratti per un\'area così grande: si vede solo la tinta' : '';
}
const texTinta = o => disTratteggioBordo(o, { riempi: 'campitura', tipoLinea: 'nessuna' });
const texFondo = o => (o.fondo === 'tenue' ? texTinta(o) : INCHIOSTRI.includes(o.fondo) ? disTratteggioBordo(o, { riempi: 'pieno', tipoLinea: 'nessuna', colore: o.fondo }) : []);
function texPrimitive(o, def, scala) {
  if (o.contorno.length < (disArchi(o.contorno, o.archi) ? 2 : 3)) return [];
  if (texFitta(def, o, scala)) return texTinta(o);
  const k = texScala(def, o, scala), rette = libRetteTratti(texRette(def, o, scala), { contorno: o.contorno, archi: o.archi, isole: o.isole || [] }, k * Math.min(def.largo, def.alto) * 1e-4);
  const prim = [...rette.map(punti => ({ p: 'linea', punti })), ...texSciolti(o, def, k)];
  return prim.length ? prim : disTratteggioBordo(o);
}
// i segni sciolti: il contorno si porta nel modulo, lì si ripetono e si tagliano, e ciò che resta torna nel disegno
function texSciolti(o, def, k) {
  const { sciolti } = texFamiglie(def), fuori = [];
  if (!sciolti.length) return fuori;
  const q = o.partenza || [0, 0], dentro = matComponi(matTrasla(-q[0], -q[1]), matRuota(-(o.angolo || 0)), [1 / k, 0, 0, (o.specchiata ? -1 : 1) / k, 0, 0]), torna = texMatrice(o, k), giro = o.specchiata ? -1 : 1;
  const giri = [{ punti: o.contorno, archi: o.archi }, ...(o.isole || [])].map(x => { const a = disArchi(x.punti, x.archi); return disGiroPulito(disGiro(x.punti.map(p => matPunto(dentro, p)), a && a.map(b => b * giro), true)); });
  const lati = giri.flatMap(disLati), pezzi = giri.flatMap(disMonotoni), presso = indPresso(lati, primIngombro), rq = lati.reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto()), sta = p => disTagliaRiga(pezzi, p[1]).filter(x => x > p[0]).length % 2 === 1;
  const W = def.largo, H = def.alto, s = def.sfalso || 0;
  for (const x of sciolti) {
    const b = primIngombro(x);
    for (let j = Math.ceil((rq.y1 - b.y2) / H); j <= (rq.y2 - b.y1) / H; j++) for (let i = Math.ceil((rq.x1 - b.x2 - j * s) / W); i <= (rq.x2 - b.x1 - j * s) / W; i++) {
      const d = [i * W + j * s, j * H], qui = x.p === 'linea' ? { p: 'linea', punti: x.punti.map(p => pSomma(p, d)) } : { ...x, c: pSomma(x.c, d) };
      for (const y of texTaglia(qui, presso({ x1: b.x1 + d[0], y1: b.y1 + d[1], x2: b.x2 + d[0], y2: b.y2 + d[1] }), sta)) fuori.push(texPorta(y, torna, k, giro));
    }
  }
  return fuori;
}
const texPorta = (x, m, k, giro) => (x.p === 'linea' ? { p: 'linea', punti: x.punti.map(p => matPunto(m, p)) } : x.p === 'cerchio' ? { p: 'cerchio', c: matPunto(m, x.c), r: x.r * k }
  : { p: 'arco', c: matPunto(m, x.c), r: x.r * k, da: matAngolo(m, giro > 0 ? x.da : x.a), a: matAngolo(m, giro > 0 ? x.a : x.da) });
// texTaglia(primitiva, lati vicini, dentro) -> i suoi pezzi dentro il contorno
function texTaglia(x, vicini, sta) {
  const linea = x.p === 'linea', L = linea ? pDist(...x.punti) : 0, da = x.p === 'arco' ? x.da : 0, ampia = linea ? L : x.p === 'arco' ? arcoAmpiezza(x.da, x.a) : 360;
  const posto = p => (linea ? pDist(x.punti[0], p) : aNorma(pAngolo(x.c, p) - da)), punto = v => (linea ? pSomma(x.punti[0], pPer(pMeno(x.punti[1], x.punti[0]), v / L)) : pPolare(x.c, x.r, da + v)), fine = ampia * 1e-7;
  const tagli = vicini.flatMap(l => primIncroci(x, l)).map(posto).filter(v => v > fine && v < ampia - fine).sort((a, b) => a - b).filter((v, i, t) => !i || v - t[i - 1] > fine);
  if (!tagli.length) return sta(punto(ampia * 0.4137)) ? [x] : [];
  const nodi = [0, ...tagli, ampia], pezzi = [];
  for (let i = 0; i + 1 < nodi.length; i++) {
    if (!sta(punto((nodi[i] + nodi[i + 1]) / 2))) continue;
    const ultimo = pezzi[pezzi.length - 1];
    if (ultimo && ultimo[1] === nodi[i]) ultimo[1] = nodi[i + 1]; else pezzi.push([nodi[i], nodi[i + 1]]);
  }
  if (x.p === 'cerchio' && pezzi.length > 1 && pezzi[0][0] === 0 && pezzi[pezzi.length - 1][1] === ampia) pezzi[pezzi.length - 1][1] += pezzi.shift()[1];
  if (pezzi.length === 1 && pezzi[0][1] - pezzi[0][0] >= ampia - fine) return [x];
  return pezzi.map(([a, b]) => (linea ? { p: 'linea', punti: [punto(a), punto(b)] } : { p: 'arco', c: x.c, r: x.r, da: aNorma(da + a), a: aNorma(da + b) }));
}

// ---------- il tratteggio ----------
// Il tipo del modulo 1, già rifatto dalla libreria, con i campi delle texture. Un tratteggio che non li usa si disegna come prima.
const TEX_TRATTEGGIO = TIPI.tratteggio;
// un motivo che parte da un punto suo: si disegna come se quel punto fosse l'origine, e poi si riporta al suo posto
function texDaPartenza(o, doc) {
  const via = pPer(o.partenza, -1), sposta = p => pSomma(p, via), qui = { ...o, contorno: o.contorno.map(sposta), ...(o.isole ? { isole: o.isole.map(x => ({ ...x, punti: x.punti.map(sposta) })) } : {}) };
  return TEX_TRATTEGGIO.primitive(qui, doc).map(x => (x.chiusa ? { ...x, punti: o.contorno, ...(x.isole ? { isole: o.isole } : {}) } : { ...x, punti: x.punti.map(p => pSomma(p, o.partenza)) }));
}
// ciò che si legge in Proprietà di una texture: quanto misura il modulo, e se si vede solo la tinta
function texMisure(o, doc) {
  const def = texDi(doc, o.texture), detto = doc && texDetta(doc, o);
  return [...(def ? [{ titolo: 'Modulo', valore: texModuloTesto(def, o), unita: 'testo' }] : []), ...(detto ? [{ titolo: 'Avviso', valore: detto, unita: 'testo' }] : [])];
}
// texModuloTesto(definizione, tratteggio) -> "0,60 x 0,60 m" oppure "12,00 x 12,00 mm sulla carta"
function texModuloTesto(def, o = {}) {
  const carta = texCarta(def, o), k = (o.fattore > 0 ? o.fattore : 1) * (def.misura === 'carta' ? (carta ? 1 : 0.1) : carta ? 10 : 1);
  return misura(def.largo * k) + ' x ' + misura(def.alto * k) + (carta ? ' mm sulla carta' : ' m');
}
if (TEX_TRATTEGGIO) tipoOggetto({
  ...TEX_TRATTEGGIO,
  campi: { ...TEX_TRATTEGGIO.campi, motivo: { ...TEX_TRATTEGGIO.campi.motivo, se: o => !o.texture }, passo: { ...TEX_TRATTEGGIO.campi.passo, se: o => !o.texture && !o.passoCarta }, superficie: { ...TEX_TRATTEGGIO.campi.superficie, se: o => !!o.superficie },
    texture: { tipo: 'testo', titolo: 'Texture', facoltativo: true, se: o => !o.superficie }, fattore: { tipo: 'numero', titolo: 'Scala texture', facoltativo: true, predefinito: 1, se: o => !!(o.texture || o.superficie) }, carta: { tipo: 'booleano', titolo: 'Sulla carta', facoltativo: true, se: o => !!o.texture },
    partenza: { tipo: 'punto', titolo: 'Partenza', facoltativo: true, se: o => !!o.partenza }, specchiata: { tipo: 'booleano', titolo: 'Specchiata', facoltativo: true, nascosto: true }, passoCarta: { tipo: 'numero', titolo: 'Passo (mm carta)', facoltativo: true, se: o => !!o.passoCarta },
    fondo: { tipo: 'scelta', titolo: 'Fondo', valori: TEX_FONDI, facoltativo: true } },
  misure: (o, doc) => [...TEX_TRATTEGGIO.misure(o, doc), ...texMisure(o, doc)],
  dipende: o => (o.texture ? ['scala', 'texture'] : ['scala']),
  primitive: (o, doc) => {
    const def = o.prova || texDi(doc, o.texture), prim = def ? texPrimitive(o, def, doc.scala) : o.partenza ? texDaPartenza(o, doc) : TEX_TRATTEGGIO.primitive(o, doc);
    return o.fondo ? [...texFondo(o), ...prim.filter(x => x.riempi !== 'campitura')] : prim;
  },
  dopoSpecchio: o => (o.texture ? { specchiata: !o.specchiata } : {})
});

// ---------- da un disegno all'altro ----------
// texUguali(a, b) -> lo stesso disegno, comunque si chiamino e da dovunque vengano
const texUguali = (a, b) => libContenuto({ ...a, nome: '', titolo: '' }) === libContenuto({ ...b, nome: '', titolo: '' });
const texDentro = oggetti => oggetti.filter(o => o && o.tipo === 'tratteggio' && o.texture).map(o => o.texture);
// texUsate(oggetti, blocchi) -> i nomi delle texture che usano, anche dentro i blocchi dati
const texUsate = (oggetti, blocchi = []) => [...new Set([...texDentro(oggetti), ...blocchi.flatMap(b => texDentro([...b.oggetti, ...Object.values(b.dettagli || {}).flat()]))])];
const texScelte = (texture, nomi) => { const t = Object.fromEntries(nomi.filter(n => texture && Object.hasOwn(texture, n)).map(n => [n, texture[n]])); return Object.keys(t).length ? { texture: t } : {}; };
// texAccogli({ doc, t }, dizionario) -> (oggetto => oggetto): le definizioni entrano nel disegno. Una uguale si riusa; una con lo stesso nome ma
// disegnata in un altro modo entra con un nome nuovo, e la funzione che torna lo scrive negli oggetti.
function texAccogli(ctx, dizionario) {
  const mie = { ...(ctx.doc.texture || {}) }, nomi = new Map();
  let nuove = 0;
  for (const [nome, d] of Object.entries(dizionario || {})) {
    let scelto = nome;
    for (let n = 2; Object.hasOwn(mie, scelto) && !texUguali(mie[scelto], d); n++) scelto = nome.slice(0, 36).replace(/-$/, '') + '-' + n;
    if (!Object.hasOwn(mie, scelto)) { mie[scelto] = { ...d, nome: scelto }; nuove++; }
    nomi.set(nome, scelto);
  }
  if (nuove) texScrivi(ctx, mie);
  return o => (o.texture && nomi.has(o.texture) && nomi.get(o.texture) !== o.texture ? { ...o, texture: nomi.get(o.texture) } : o);
}
// Un blocco della libreria personale porta con sé le texture che usa, nel campo texture: entrando in un disegno le lascia al disegno.
const texConBlocco = (doc, b) => { const usate = texUsate([], [b]); return usate.length ? { ...b, ...texScelte(doc.texture, usate) } : b; };
function texDaBlocco(ctx, b) {
  if (!b.texture) return b;
  const { texture, ...resto } = b, vesti = texAccogli(ctx, texture);
  return { ...resto, oggetti: b.oggetti.map(vesti), ...(b.dettagli ? { dettagli: Object.fromEntries(Object.entries(b.dettagli).map(([k, v]) => [k, v.map(vesti)])) } : {}) };
}

// ---------- campioni ----------
// texCampione(definizione, tratteggio) -> (casella, doc) => primitive: un pezzo della texture nella casella, com'è alla scala di doc. Un modulo che non
// ci starebbe si rimpicciolisce, uno troppo fitto si ingrandisce quanto basta a riconoscerlo. Serve alle legende e al menu.
const texCampione = (def, o) => (q, doc) => {
  const contorno = rqAngoli(q), bordo = [{ p: 'linea', chiusa: true, punti: contorno }], qui = { tipo: 'tratteggio', contorno, angolo: o.angolo || 0, fondo: o.fondo, partenza: [q.x1, q.y1] };
  if (!def) {
    const v = libTratteggioPerScala({ ...o, contorno, isole: undefined, archi: undefined }, doc.scala), alto = q.y2 - q.y1;
    return v ? [...bordo, ...texFondo(qui), ...TEX_TRATTEGGIO.primitive({ ...qui, fondo: undefined, motivo: v.motivo, passo: Math.min(alto / 3, Math.max(alto / 40, v.passo)) }, doc).filter(x => !o.fondo || x.riempi !== 'campitura')] : [];
  }
  const f = texFamiglie(def), alto = q.y2 - q.y1, vista = { ...qui, texture: def.nome, fattore: o.fattore || 1, carta: texCarta(def, o), specchiata: o.specchiata };
  const lungo = Math.min(Math.max(def.largo, def.alto), 2 * Math.min(def.largo, def.alto)) * texScala(def, vista, doc.scala) / vista.fattore;
  vista.fattore = Math.min(vista.fattore, alto / lungo * 0.85);
  for (let i = 0; i < 40 && texFitta(def, vista, doc.scala); i++) vista.fattore *= 1.25;
  // fra due segni almeno mezzo millimetro di carta, se il modulo ci sta
  const minimo = 0.0006 * doc.scala / Math.min(f.lungo, Math.sqrt(1 / f.tratti)), k = texScala(def, vista, doc.scala);
  if (k < minimo) vista.fattore *= Math.min(minimo, Math.max(k, alto / Math.max(def.largo, def.alto) * 0.9)) / k;
  return [...bordo, ...texFondo(vista), ...texPrimitive(vista, def, doc.scala).filter(x => !o.fondo || x.riempi !== 'campitura')];
};
