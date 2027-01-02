// CONTROLLI, PRIMA PARTE: che cosa si misura. Motore, senza pagina: si prova con node (prove/controlli.test.mjs). Contratti, P.
// Una "stanza" è un locale nella forma che serve ai controlli, letta dal modello (ctlStanze) o da un ambiente tipo della libreria (ctlAmbiente):
//   { nome, usi, piano, contorno, dimensioni, area, alta, pezzi, porte, finestre, pareti }
//   pezzo   { id, nome, titolo, categoria, famiglia, o, u, v, x1, x2, h, parti }   o: il punto d'inserimento sul retro; u lungo la larghezza, v dal retro
//           verso chi lo usa; l'ingombro va da x1 a x2 e da 0 ad h. parti: i poligoni convessi che non si possono attraversare
//   porta   { id, da, a, n, larghezza, apre, foglia, alta }   da: il cardine; a: l'altro stipite; n guarda dentro la stanza; apre: qui, fuori o scorre
// Le misure non stanno qui: vengono dal testo delle regole (37-libreria-regole.js), con ctlValori.

const CTL_TOLLERA = 0.005, CTL_TOCCA = 0.03;   // mezzo centimetro non è un difetto; due pezzi che si coprono per meno di tre centimetri sono accostati male, non uno sull'altro
const CTL_ESITI = ['errore', 'avviso', 'consiglio'];
const CTL_CONTROLLI = [];
const ctlControllo = c => { CTL_CONTROLLI.push({ su: 'stanza', regole: [], ...c }); return c; };

// ctlRegola('BAGNO-09') -> la regola;   ctlValori('BAGNO-09') -> [0.4, 0.45]: i numeri del suo testo, in metri se sono lunghezze. Il primo è il minimo, il secondo la misura consigliata
function ctlRegola(id) { const r = LIB_REGOLE.find(x => x[0] === id); if (!r) throw new Error('regola sconosciuta: ' + id); return r; }
const ctlValori = id => { const t = ctlRegola(id)[3], k = / mm\b/.test(t) ? 0.001 : / cm\b/.test(t) ? 0.01 : 1; return t.match(/\d+(?:,\d+)?/g).map(n => edilTondo(parseFloat(n.replace(',', '.')) * k)); };

// ---------- a che cosa serve il locale ----------
const CTL_USI = [['bagno', /bagn|\bwc\b|toilet|servizi|docci/], ['cucina', /cucin|cottura/], ['camera', /camer|letto|matrimonial|\bospiti\b/], ['soggiorno', /soggiorn|pranzo|living|salott|sala da/], ['corridoio', /corridoi|disimpegn/], ['ingresso', /ingress|atrio/],
  ['garage', /garage|\bbox\b/], ['autorimessa', /autorimess|stallo/], ['ripostiglio', /ripostigl|dispens|cantin|guardarob|cabina arm/], ['lavanderia', /lavander/], ['ufficio', /uffici|studio/], ['scala', /\bscal[ae]\b/]];
const CTL_ABITATI = ['cucina', 'camera', 'soggiorno', 'ufficio'];
// ctlUsi('Soggiorno con angolo cottura', pezzi) -> ['cucina', 'soggiorno']: dal nome; se il nome non dice nulla, dai pezzi che ci stanno dentro
function ctlUsi(nome, pezzi) {
  const t = String(nome).toLowerCase(), usi = CTL_USI.filter(([, parole]) => parole.test(t)).map(u => u[0]), ha = (...f) => pezzi.some(p => f.includes(p.famiglia));
  if (usi.length) return usi;
  return [ha('vaso', 'vasca', 'doccia') && 'bagno', ha('piano-cottura', 'lavello') && 'cucina', ha('letto', 'letto-salvaspazio') && 'camera', ha('divano') && 'soggiorno', ha('automobile') && 'garage'].filter(Boolean);
}

// ---------- i pezzi ----------
const CTL_PIENI = ['sanitari', 'cucina', 'arredi', 'mezzi', 'personali', 'disegno'], CTL_APPESI = /^(PENSILE|CAPPA|FORNO-|STALLO)/, CTL_SEDUTE = ['sedia', 'sgabello'];
// i pezzi che non sono un rettangolo pieno: [x, y, larghezza, profondità] di ogni parte, dal punto d'inserimento. Un tavolo è il piano, non le sue sedie
const CTL_PARTI = { 'BASE-ANGOLO': [[-0.45, 0, 0.9, 0.6], [-0.45, 0.6, 0.6, 0.3]], 'DIVANO-ANGOLARE': [[-1.3, 0, 2.6, 0.9], [0.35, 0.9, 0.95, 1.1]], SCRIVANIA: [[-0.7, 0, 1.4, 0.7]], 'SCRIVANIA-160': [[-0.8, 0, 1.6, 0.8]], 'WC-ACCESSIBILE': [[0.045, 0, 0.38, 0.8]] };
const CTL_SEDIE = { tavolo: p => (p.nome.includes('TONDO') ? [0.42, 0.42] : p.h > 1.7 ? [0.42, 0.42] : [0, 0.42]), 'tavolo-da-ristorante': p => (/-(2|4-LUNGO|6|8)$/.test(p.nome) && !p.nome.includes('TONDO') ? [0, 0.75] : [0.75, 0.75]) };
// ctlPezzo(blocco, { pos, angolo, scala, id }) -> il pezzo; null se non è un oggetto che occupa il pavimento
function ctlPezzo(b, { pos, angolo = 0, scala = 1, id = null }) {
  if (!b || b.simbolo || b.dettaglio || (b.vista && b.vista !== 'pianta') || !b.misure || CTL_APPESI.test(b.nome) || !CTL_PIENI.includes(b.categoria || 'disegno')) return null;
  const k = Math.abs(scala) || 1, [w, h] = b.misure.map(x => x * k), u = pPolare([0, 0], 1, angolo), v = [-u[1], u[0]], giu = b.muro ? 0 : -h / 2, o = pSomma(pos, pPer(v, giu)), q = (x, y) => [o[0] + u[0] * x + v[0] * y, o[1] + u[1] * x + v[1] * y];
  const p = { id, nome: b.nome, titolo: b.titolo || b.nome, categoria: b.categoria || 'disegno', famiglia: b.famiglia || '', o, u, v, x1: -w / 2, x2: w / 2, h, q }, sedie = CTL_SEDIE[p.famiglia], m = sedie ? sedie(p).map(x => x * k) : [0, 0];
  p.sedie = m;
  p.piano = [p.x1 + m[0], m[1], p.x2 - m[0], h - m[1]];   // ciò che resta tolte le sedie
  const parti = CTL_PARTI[b.nome] ? CTL_PARTI[b.nome].map(([x, y, a, c]) => [x * k, y * k - (b.muro ? 0 : giu), (x + a) * k, (y + c) * k - (b.muro ? 0 : giu)]) : [p.piano];
  p.fondo = Math.max(...parti.map(r => r[3]));   // dove finisce la parte piena: il bordo della scrivania, non la sedia
  p.parti = parti.map(([x1, y1, x2, y2]) => [q(x1, y1), q(x2, y1), q(x2, y2), q(x1, y2)]);
  if (/TONDO/.test(b.nome) && sedie) { const c = q(0, h / 2), r = (p.piano[2] - p.piano[0]) / 2; p.parti = [Array.from({ length: 12 }, (_, i) => pPolare(c, r, 30 * i))]; }
  p.centro = q(0, h / 2);
  return p;
}
const ctlLocale = (p, q) => { const d = pMeno(q, p.o); return [edilScalare(d, p.u), edilScalare(d, p.v)]; };   // un punto nelle misure del pezzo
const ctlSanitario = p => ['vaso', 'bidet', 'lavabo'].includes(p.famiglia);

// ---------- le porte ----------
// ctlPorta({ da, a, n, apre, ... }): aggiunge la foglia, cioè i punti che l'anta percorre, se apre in questa stanza
function ctlPorta(p) {
  const lungo = pPer(pMeno(p.a, p.da), 1 / p.larghezza), foglia = p.apre === 'qui' ? g => pSomma(p.da, pSomma(pPer(lungo, p.larghezza * Math.cos(g * Math.PI / 180)), pPer(p.n, p.larghezza * Math.sin(g * Math.PI / 180)))) : null;
  return { ...p, lungo, foglia };
}

// ---------- dal modello ----------
// ctlStanze(doc) -> i locali chiusi dai muri che stanno in un piano, con arredi, porte e finestre
function ctlStanze(doc) {
  const quadro = mdlQuadro(doc), pezzi = new Map(), vani = edilVani(doc);
  const stanze = vani.map(v => ({ v, piano: quadro.provvisorio ? MDL_PROVVISORIO : mdlPianoA(doc, v.centro) })).filter(x => x.piano);
  for (const { piano, oggetti } of quadro.piani) for (const o of oggetti) {
    if (o.tipo !== 'inserimento') continue;
    const p = ctlPezzo(libDi(doc, o.blocco), o), s = p && stanze.find(x => x.piano.id === piano.id && poligonoContiene(x.v.contorno, p.centro));
    if (s) { if (!pezzi.has(s)) pezzi.set(s, []); pezzi.get(s).push(p); }
  }
  return stanze.map(s => {
    const { v, piano } = s, suoi = pezzi.get(s) || [], etichetta = v.vano && docOggetto(doc, v.vano), porte = [], finestre = [];
    for (const parete of v.pareti) for (const id of parete.aperture) {
      const o = docOggetto(doc, id), d = pPer(pMeno(parete.a, parete.da), 1 / parete.lunghezza), n = [-d[1], d[0]], piede = p => pSomma(parete.da, pPer(d, edilScalare(pMeno(p, parete.da), d)));   // la stanza sta a sinistra di chi percorre il contorno
      const [da, a] = edilEstremi(o).map(piede), alzato = mdlAlzato(doc, o, piano), alta = alzato.presunte.includes('altezza') ? null : alzato.a - alzato.da;
      if (o.tipo === 'finestra' || (o.vetrata && !v.pareti.some(x => x !== parete && x.aperture.includes(id)))) finestre.push({ id, da, a, n, larghezza: o.larghezza, alta, parete });
      if (o.tipo === 'finestra') continue;
      const u = pPolare([0, 0], 1, o.angolo), verso = pPer([-u[1], u[0]], o.verso < 0 ? -1 : 1);
      porte.push(ctlPorta({ id, da, a, n, larghezza: o.larghezza, alta, anta: o.anta, apre: o.anta === 'battente' ? (edilScalare(verso, n) > 0 ? 'qui' : 'fuori') : o.anta === 'doppia' ? 'doppia' : 'scorre', parete }));
    }
    return { id: v.vano || null, nome: v.nome, usi: ctlUsi((etichetta && etichetta.uso) || v.nome, suoi), piano, contorno: v.contorno, dimensioni: v.dimensioni, rettangolare: v.rettangolare, area: v.area, alta: piano.provvisorio ? null : piano.altezza, pezzi: suoi, porte, finestre, pareti: v.pareti, centro: v.centro };
  });
}

// ---------- da un ambiente tipo ----------
// ctlAmbiente('BAGNO-DOCCIA') -> la stessa forma. Una stanza è quella disegnata con il solo contorno tratteggiato: di un alloggio, che ha i suoi muri, restano i pezzi
function ctlAmbiente(nome) {
  const b = libBlocco(nome), segni = b.dettagli[50] || b.oggetti, bordo = segni.find(o => o.tipo === 'polilinea' && o.chiusa && o.tipoLinea === 'tratteggiata' && o.punti.length === 4), contorno = bordo && segni[0] === bordo ? bordo.punti : null;
  const pezzi = segni.filter(o => o.tipo === 'inserimento').map(o => ctlPezzo(libBlocco(o.blocco), o)).filter(Boolean), porte = [];
  segni.forEach((o, i) => {   // una porta è: la linea del vano, la linea dell'anta aperta, l'arco
    if (!contorno || o.tipo !== 'arco' || i < 2 || segni[i - 1].tipo !== 'linea' || segni[i - 2].tipo !== 'linea' || !pUguali(segni[i - 2].da, o.centro, 0.001) || Math.abs(pDist(segni[i - 2].da, segni[i - 2].a) - o.raggio) > 0.001) return;
    const da = segni[i - 2].da, a = segni[i - 2].a, L = pDist(da, a), d = pPer(pMeno(a, da), 1 / L), m = pMedio(da, a);
    let n = [-d[1], d[0]];
    if (edilScalare(pMeno(rqCentro(rqDaPunti(contorno)), m), n) < 0) n = pPer(n, -1);
    porte.push(ctlPorta({ id: null, da, a, n, larghezza: L, alta: null, anta: 'battente', apre: edilScalare(pMeno(segni[i - 1].a, da), n) > 0 ? 'qui' : 'fuori' }));
  });
  const rq = contorno && rqDaPunti(contorno), dimensioni = rq ? [rq.x2 - rq.x1, rq.y2 - rq.y1].map(edilTondo) : b.misure;
  return { id: null, nome: b.titolo, usi: ctlUsi((b.famiglia || '').replace('ambiente-', '') + ' ' + b.titolo, pezzi), piano: MDL_PROVVISORIO, contorno, dimensioni, rettangolare: !!contorno, area: dimensioni[0] * dimensioni[1], alta: null, pezzi, porte, finestre: null, pareti: null, centro: [0, 0] };
}

// ---------- misurare ----------
// ctlEntra(A, B) -> quanto due poligoni convessi si coprono, in metri; 0 se non si toccano
function ctlEntra(A, B) {
  let minimo = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = pDist(a, b);
    if (L < 1e-9) continue;
    const n = [(b[1] - a[1]) / L, (a[0] - b[0]) / L], sa = A.map(p => edilScalare(p, n)), sb = B.map(p => edilScalare(p, n)), entra = Math.min(Math.max(...sa) - Math.min(...sb), Math.max(...sb) - Math.min(...sa));
    if (entra <= 0) return 0;
    minimo = Math.min(minimo, entra);
  }
  return minimo;
}
// ctlOstacoli(stanza, tranne) -> ciò che ferma chi passa: { punti, pezzo } per ogni parte dei pezzi, { punti, muro: true } per ogni lato del contorno
const ctlOstacoli = (s, tranne = () => false) => [...s.pezzi.filter(p => !tranne(p)).flatMap(p => p.parti.map(punti => ({ punti, pezzo: p }))), ...(s.contorno || []).map((a, i, c) => ({ punti: [a, c[(i + 1) % c.length]], muro: true }))];
// ctlLibero(stanza, q, { da, a, oltre, tranne }) -> { libero, chi }: partendo dalla riga v = oltre, quanto si va avanti fra u = da e u = a prima di un ostacolo.
//   q(punto) -> [u, v]: le misure di chi guarda. ctlLato gira il pezzo per guardare di lato
function ctlLibero(s, q, { da, a, oltre = 0, tranne }) {
  let libero = Infinity, chi = null;
  for (const x of ctlOstacoli(s, tranne)) {
    let p = x.punti.map(q);
    p = mdlTaglia(mdlTaglia(p, t => t[0] - da - 0.02), t => a - 0.02 - t[0]);   // due centimetri per parte: ciò che sta accanto non sta davanti
    const davanti = p.filter(t => t[1] > oltre - CTL_TOCCA);
    if (!davanti.length || (x.muro && Math.max(...p.map(t => t[1])) < oltre + 1e-6)) continue;
    const d = Math.max(0, Math.min(...davanti.map(t => t[1])) - oltre);
    if (d < libero) { libero = d; chi = x; }
  }
  return { libero, chi };
}
const ctlDavanti = (s, p, altro = {}) => ctlLibero(s, t => ctlLocale(p, t), { da: p.x1, a: p.x2, oltre: p.fondo, tranne: x => x === p, ...altro });
// ctlLati(stanza, pezzo, { da, a, tranne }) -> [a sinistra, a destra]: lo spazio ai lati, guardando la fascia che va da "da" ad "a" dal muro
const ctlLati = (s, p, { da = 0.05, a = p.h, tranne = x => x === p } = {}) => [-1, 1].map(k => ctlLibero(s, t => { const [u, v] = ctlLocale(p, t); return [v, k * u]; }, { da, a, oltre: k > 0 ? p.x2 : -p.x1, tranne }));
// ctlVarco(stanza, pezzo, largo) -> la profondità libera davanti al pezzo, nel posto migliore largo così
function ctlVarco(s, p, largo) {
  const passi = Math.max(0, Math.ceil((p.x2 - p.x1 - largo) / 0.05)), prova = Array.from({ length: passi + 1 }, (_, i) => ctlDavanti(s, p, { da: p.x1 + (p.x2 - p.x1 - largo) * (passi ? i / passi : 0), a: p.x1 + (p.x2 - p.x1 - largo) * (passi ? i / passi : 0) + largo }));
  return prova.reduce((x, y) => (y.libero > x.libero ? y : x));
}
// ctlCerchio(stanza, diametro, tranne) -> un punto in cui il cerchio ci sta tutto, o null
function ctlCerchio(s, diametro, tranne) {
  const r = diametro / 2 - CTL_TOLLERA, rq = rqDaPunti(s.contorno), ostacoli = ctlOstacoli(s, tranne).map(x => ({ p: 'linea', chiusa: !x.muro, punti: x.punti }));
  for (let y = rq.y1 + r; y <= rq.y2 - r + 1e-6; y += 0.05) for (let x = rq.x1 + r; x <= rq.x2 - r + 1e-6; x += 0.05) {
    const c = [x, y];
    if (poligonoContiene(s.contorno, c) && ostacoli.every(o => primDistanza(o, c) >= r && !(o.chiusa && poligonoContiene(o.punti, c)))) return c;
  }
  return null;
}
// ctlPassa(stanza, porta) -> { luce, angolo, chi }: quanto resta da passare, tolto ciò che sta davanti al vano e ciò che ferma l'anta
function ctlPassa(s, p) {
  const fondo = 0.6, q = t => { const d = pMeno(t, p.da); return [edilScalare(d, p.lungo), edilScalare(d, p.n)]; }, L = p.larghezza, chiusi = [];
  let chi = null;
  for (const x of s.pezzi) for (const parte of x.parti) {
    const t = [[1, 0.02], [-1, -fondo]].reduce((z, [k, c]) => mdlTaglia(z, y => k * y[1] - c), parte.map(q));
    if (t.length < 3) continue;
    const u = t.map(y => y[0]), a = Math.max(0, Math.min(...u)), b = Math.min(L, Math.max(...u));
    if (b - a > CTL_TOLLERA) { chiusi.push([a, b]); chi = x; }
  }
  let libera = 0, fin = 0;
  for (const [a, b] of [...chiusi.sort((x, y) => x[0] - y[0]), [L, L]]) { libera = Math.max(libera, a - fin); fin = Math.max(fin, b); }
  let angolo = 90;
  if (p.foglia) for (let g = 5; g <= 90; g += 5) {   // l'anta come una striscia sottile: si ferma al primo pezzo che tocca
    const punta = p.foglia(g), w = pPer([p.da[1] - punta[1], punta[0] - p.da[0]], 0.02 / L), anta = [pSomma(p.da, w), pSomma(punta, w), pMeno(punta, w), pMeno(p.da, w)], fermo = s.pezzi.find(x => x.parti.some(y => ctlEntra(anta, y) > 0.015));
    if (fermo) { angolo = g - 5; chi = fermo; break; }
  }
  return { luce: Math.min(libera, angolo < 90 ? L * (1 - Math.cos(angolo * Math.PI / 180)) : L), angolo, chi };
}

// ---------- provare ----------
const ctlM = m => misura(m) + ' m';
// ctlDi(fuori, dove) -> di(esito, regola, { testo, misura, serve, ids, punto }): mette un esito nell'elenco
const ctlDi = (fuori, dove) => (esito, regola, { testo, misura: quanto, serve, ids = [], punto, stanza }) => {
  const r = regola && ctlRegola(regola);
  fuori.push({ esito, regola: regola || null, titolo: r ? r[2] : 'Geometria', testo, ...(quanto !== undefined ? { misura: edilTondo(quanto) } : {}), ...(serve !== undefined ? { serve, manca: edilTondo(Math.abs(serve - quanto)) } : {}), ...(r ? { fonte: libFonteTesto(r[4].fonte), ...(r[4].stato ? { daVerificare: true } : {}) } : {}), ...dove, ...(stanza ? { stanza } : {}), ids: ids.filter(Boolean), punto });
};
// ctlMinimo(di, regola, misura, testo, altro) -> confronta con il minimo e con la misura consigliata. altro: { ids, punto, sotto: l'esito se manca il minimo }
function ctlMinimo(di, regola, quanto, testo, { sotto = 'avviso', ...altro } = {}) {
  const [minimo, meglio] = ctlValori(regola), serve = quanto < minimo - CTL_TOLLERA ? minimo : meglio && quanto < meglio - CTL_TOLLERA ? meglio : null;
  if (serve === null) return false;
  const esito = serve === minimo ? sotto : 'consiglio';
  di(esito, regola, { testo: testo + ': ' + ctlM(quanto) + ', ' + (esito === 'consiglio' ? 'meglio ' : 'ne servono ') + ctlM(serve), misura: quanto, serve, ...altro });
  return true;
}
const ctlVale = (c, usi, o) => (!c.usi || c.usi.some(u => usi.includes(u))) && (!c.accessibile || o.accessibile);
// ctlUnisci(esiti): lo stesso difetto ripetuto (sei cabine uguali) è una riga sola, con tutti i suoi oggetti
function ctlUnisci(esiti) {
  const visti = new Map();
  for (const e of esiti) { const k = [e.regola, e.stanza, e.testo].join('|'), gia = visti.get(k); if (gia) { gia.ids = [...new Set([...gia.ids, ...e.ids])]; gia.volte = (gia.volte || 1) + 1; } else visti.set(k, e); }
  return [...visti.values()];
}
// ctlProvaStanza(stanza, opzioni) -> gli esiti di una stanza sola
function ctlProvaStanza(s, o = {}) {
  const fuori = [], di = ctlDi(fuori, { piano: s.piano.codice, stanza: s.nome });
  for (const c of CTL_CONTROLLI) if (c.su === 'stanza' && ctlVale(c, s.usi, o) && (s.contorno || c.senzaMuri)) c.prova(s, di, o);
  return ctlUnisci(fuori);
}
const ctlOrdina = esiti => esiti.slice().sort((a, b) => CTL_ESITI.indexOf(a.esito) - CTL_ESITI.indexOf(b.esito));
// ctlProva(doc, { vano, accessibile, casa }) -> { esiti, conta, controllate, avvisi }
function ctlProva(doc, o = {}) {
  const stanze = ctlStanze(doc), cerca = o.vano && String(o.vano).trim().toLowerCase(), scelte = cerca ? stanze.filter(s => s.nome.toLowerCase() === cerca) : stanze, esiti = scelte.flatMap(s => ctlProvaStanza(s, o));
  if (cerca && !scelte.length) throw erroreUtente(stanze.length ? 'Il vano ' + o.vano + ' non c\'è. Ci sono: ' + stanze.map(s => s.nome).join(', ') : 'Nel disegno non ci sono vani chiusi da muri', 'argomento');
  if (!cerca) for (const { piano, oggetti } of mdlQuadro(doc).piani) for (const c of CTL_CONTROLLI) if (c.su === 'oggetto' && ctlVale(c, [], o)) for (const x of oggetti) if (x.tipo === c.tipo) c.prova(x, ctlDi(esiti, { piano: piano.codice, stanza: null }), { ...o, doc, piano, stanze });
  const presunte = mdlPresunte(doc), senzaUso = scelte.filter(s => !s.usi.length).map(s => s.nome);
  return { esiti: ctlOrdina(esiti), conta: Object.fromEntries(CTL_ESITI.map(e => [e, esiti.filter(x => x.esito === e).length])), controllate: scelte.length,
    avvisi: [...(presunte.ids.length ? [mdlPresunteTesto(presunte) + ' senza altezza: le regole sulle altezze non le guardano'] : []), ...(senzaUso.length ? ['Di ' + senzaUso.join(', ') + ' non si capisce l\'uso dal nome: valgono solo i controlli comuni'] : [])] };
}
