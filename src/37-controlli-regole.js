// CONTROLLI, SECONDA PARTE: le regole, una per una. Motore, senza pagina (prove/controlli.test.mjs). Le funzioni stanno in 37-controlli-base.js.
// Una prova chiede a "di" un esito, oppure a ctlMinimo di confrontare una misura con i valori della regola. Chi aggiunge un controllo non scrive numeri suoi.

const ctlNomi = (...p) => p.map(x => x.titolo.replace(/ \d.*$/, ''));   // "Vasca 1,70 x 0,70" -> "Vasca"
const ctlDetto = x => (x.muro ? 'parete' : ctlNomi(x.pezzo)[0].toLowerCase()), ctlFronte = x => (!x || x.muro ? 'la parete' : 'ciò che ha di fronte (' + ctlDetto(x) + ')');
const ctlIds = (...x) => x.map(p => p && p.id);

// ---------- ciò che non può stare ----------
ctlControllo({ id: 'sovrapposti', senzaMuri: true, prova(s, di) {
  s.pezzi.forEach((a, i) => s.pezzi.slice(i + 1).forEach(b => {
    if ([a, b].some(p => CTL_SEDUTE.includes(p.famiglia) || p.nome === 'SGABELLO')) return;   // una sedia va sotto il tavolo
    const entra = Math.max(0, ...a.parti.flatMap(x => b.parti.map(y => ctlEntra(x, y))));
    if (entra > CTL_TOCCA) di('errore', null, { testo: ctlNomi(a, b).join(' e ') + ' stanno uno sull\'altro per ' + ctlM(entra), ids: ctlIds(a, b), punto: a.centro });
  }));
} });
ctlControllo({ id: 'nel-muro', prova(s, di) {
  for (const p of s.pezzi) {
    const fuori = Math.max(0, ...p.parti.flat().filter(q => !poligonoContiene(s.contorno, q)).map(q => primDistanza({ p: 'linea', chiusa: true, punti: s.contorno }, q)));
    if (fuori > CTL_TOCCA) di('errore', null, { testo: ctlNomi(p)[0] + ' entra nel muro per ' + ctlM(fuori), ids: ctlIds(p), punto: p.centro });
  }
} });
ctlControllo({ id: 'porta-bloccata', regole: ['PORTE-17'], prova(s, di) {
  const [minimo] = ctlValori('PORTE-17');
  for (const p of s.porte) {
    const { luce, angolo, chi } = ctlPassa(s, p), punto = pMedio(p.da, p.a);
    if (!chi || luce >= p.larghezza - CTL_TOLLERA) continue;
    const perche = angolo < 90 ? 'l\'anta si ferma contro ' + ctlNomi(chi)[0].toLowerCase() + ' a ' + gradi(angolo) : 'davanti c\'è ' + ctlNomi(chi)[0].toLowerCase();
    if (luce < minimo - CTL_TOLLERA) di('errore', 'PORTE-17', { testo: 'Porta bloccata: ' + perche + ', restano ' + ctlM(luce) + ' e ne servono ' + ctlM(minimo), misura: luce, serve: minimo, ids: ctlIds(p, chi), punto });
    else di('consiglio', 'PORTE-17', { testo: 'La porta passa solo in parte: ' + perche + ', restano ' + ctlM(luce) + ' su ' + ctlM(p.larghezza), ids: ctlIds(p, chi), punto });
  }
} });

// ---------- porte ----------
ctlControllo({ id: 'porta-larga', su: 'oggetto', tipo: 'porta', regole: ['PORTE-01', 'PORTE-02', 'PORTE-03', 'PORTE-05', 'PORTE-06', 'PORTE-07'], prova(o, di, { doc, piano, stanze }) {
  const sue = stanze.filter(s => s.porte.some(p => p.id === o.id)), altro = { ids: [o.id], punto: pMedio(...edilEstremi(o)), stanza: sue.length ? sue[0].nome : null }, piccola = sue.some(s => s.usi.some(u => ['bagno', 'ripostiglio', 'lavanderia'].includes(u)));
  if (!sue.length) return;
  const fuori = sue.length === 1 && stanze.length > 1 && !piccola && !o.vetrata, due = o.anta === 'doppia', regola = fuori ? (due ? 'PORTE-06' : 'PORTE-03') : due ? 'PORTE-05' : piccola ? 'PORTE-02' : 'PORTE-01';
  ctlMinimo(di, regola, o.larghezza, (fuori ? 'Porta d\'ingresso' : sue.length > 1 ? 'Porta verso ' + sue[1].nome : 'Porta') + ', luce', altro);
  const alzato = mdlAlzato(doc, o, piano);
  if (!alzato.presunte.length && o.anta !== 'nessuna') { const [minimo] = ctlValori('PORTE-07'), h = alzato.a - alzato.da; if (h < minimo - CTL_TOLLERA) di('avviso', 'PORTE-07', { testo: 'Porta alta ' + ctlM(h) + ', ne servono ' + ctlM(minimo), misura: h, serve: minimo, ...altro }); }
} });

// ---------- corridoi ----------
// la regola dipende da quante porte ci sono, da che parte e verso dove aprono
ctlControllo({ id: 'corridoio', regole: ['CORRIDOI-01', 'CORRIDOI-02', 'CORRIDOI-03', 'CORRIDOI-04', 'CORRIDOI-05', 'CORRIDOI-06'], usi: ['corridoio'], prova(s, di) {
  const [largo, lungo] = s.dimensioni.slice().sort((a, b) => a - b), altro = { ids: ctlIds(s), punto: s.centro };
  if (!s.rettangolare || lungo < 2 * largo) return;
  const lunghe = s.porte.filter(p => Math.abs(edilScalare(p.n, s.dimensioni[0] > s.dimensioni[1] ? [0, 1] : [1, 0])) > 0.9), due = lunghe.some(p => edilScalare(p.n, lunghe[0].n) < 0), qui = lunghe.some(p => p.apre === 'qui');
  const opposte = lunghe.some(p => lunghe.some(x => x !== p && edilScalare(x.n, p.n) < 0 && Math.abs(edilScalare(pMeno(pMedio(x.da, x.a), pMedio(p.da, p.a)), p.lungo)) < 0.3));
  if (ctlMinimo(di, 'CORRIDOI-01', largo, 'Corridoio, larghezza', altro)) return;
  if (lunghe.length && (qui || due)) {
    const regola = qui ? (due ? (opposte ? 'CORRIDOI-05' : 'CORRIDOI-04') : 'CORRIDOI-03') : 'CORRIDOI-02';
    if (ctlMinimo(di, regola, largo, 'Corridoio con porte ' + (due ? 'dai due lati' : 'da un lato') + (qui ? ' che aprono nel corridoio' : ''), { ...altro, sotto: 'consiglio' })) return;
  }
  ctlMinimo(di, 'CORRIDOI-06', largo, 'Corridoio in cui due persone si incrociano', { ...altro, sotto: 'consiglio' });
} });

// ---------- bagno ----------
ctlControllo({ id: 'vaso-asse', regole: ['BAGNO-09'], usi: ['bagno'], prova(s, di) {
  for (const p of s.pezzi.filter(x => x.famiglia === 'vaso')) {
    const mezzo = (p.x2 - p.x1) / 2, lato = ctlLati(s, p, { tranne: () => true }).sort((a, b) => a.libero - b.libero)[0];
    ctlMinimo(di, 'BAGNO-09', lato.libero + mezzo, 'Asse del vaso dalla parete', { ids: ctlIds(p), punto: p.centro });
  }
} });
ctlControllo({ id: 'sanitari-vicini', regole: ['BAGNO-12'], usi: ['bagno'], prova(s, di) {
  const visti = new Set();
  for (const p of s.pezzi.filter(ctlSanitario)) for (const { libero, chi } of ctlLati(s, p)) {
    if (!chi || (chi.pezzo && chi.pezzo.categoria !== 'sanitari')) continue;
    const chiave = chi.pezzo ? [s.pezzi.indexOf(p), s.pezzi.indexOf(chi.pezzo)].sort().join('-') : '';
    if (chiave && visti.has(chiave)) continue;
    visti.add(chiave);
    ctlMinimo(di, 'BAGNO-12', libero, 'Fra ' + ctlNomi(p)[0].toLowerCase() + ' e ' + ctlDetto(chi), { ids: ctlIds(p, chi.pezzo), punto: p.centro, sotto: 'consiglio' });
  }
} });
ctlControllo({ id: 'lavabi', regole: ['BAGNO-10'], usi: ['bagno'], prova(s, di) {
  const fila = s.pezzi.filter(p => p.famiglia === 'lavabo' && p.nome !== 'LAVABO-DOPPIO');
  fila.forEach((a, i) => fila.slice(i + 1).forEach(b => {
    const [u, v] = ctlLocale(a, b.o);
    if (edilScalare(a.v, b.v) > 0.99 && Math.abs(v) < 0.1 && Math.abs(u) < 0.9) ctlMinimo(di, 'BAGNO-10', Math.abs(u), 'Fra due lavabi, da asse ad asse', { ids: ctlIds(a, b), punto: a.centro });
  }));
} });
ctlControllo({ id: 'davanti-vasca', regole: ['BAGNO-13'], usi: ['bagno'], prova(s, di) {
  for (const p of s.pezzi.filter(x => x.famiglia === 'vasca')) ctlMinimo(di, 'BAGNO-13', ctlVarco(s, p, 0.6).libero, 'Davanti alla vasca', { ids: ctlIds(p), punto: p.centro });
} });
ctlControllo({ id: 'davanti-vaso', regole: ['BAGNO-14'], usi: ['bagno'], prova(s, di) {
  for (const p of s.pezzi.filter(x => x.famiglia === 'vaso')) { const { libero, chi } = ctlDavanti(s, p); ctlMinimo(di, 'BAGNO-14', libero, 'Fra il vaso e ' + ctlFronte(chi), { ids: ctlIds(p, chi && chi.pezzo), punto: p.centro }); }
} });

// ---------- cucina ----------
const ctlBase = p => p.categoria === 'cucina' && p.nome !== 'ARMADIO-A-MURO';
ctlControllo({ id: 'cucina-passaggio', regole: ['CUCINA-01'], usi: ['cucina'], prova(s, di) {
  const stretti = s.pezzi.filter(ctlBase).map(p => ({ p, ...ctlDavanti(s, p) })).filter(x => x.chi && x.chi.pezzo && ctlBase(x.chi.pezzo) && edilScalare(x.p.v, x.chi.pezzo.v) < -0.9).sort((a, b) => a.libero - b.libero)[0];
  if (stretti) ctlMinimo(di, 'CUCINA-01', stretti.libero, 'Passaggio fra le due file della cucina', { ids: ctlIds(stretti.p, stretti.chi.pezzo), punto: stretti.p.centro });
} });
ctlControllo({ id: 'cucina-piano', regole: ['CUCINA-10'], usi: ['cucina'], prova(s, di) {
  const fuochi = s.pezzi.filter(p => p.famiglia === 'piano-cottura'), lavelli = s.pezzi.filter(p => p.famiglia === 'lavello');
  for (const a of fuochi) for (const b of lavelli) {
    const [u, v] = ctlLocale(a, b.o);
    if (edilScalare(a.v, b.v) < 0.99 || Math.abs(v) > 0.1) continue;
    ctlMinimo(di, 'CUCINA-10', Math.max(0, Math.abs(u) - a.x2 - b.x2), 'Piano fra fuochi e lavello', { ids: ctlIds(a, b), punto: a.centro, sotto: 'consiglio' });
  }
} });
ctlControllo({ id: 'cucina-grande', regole: ['CUCINA-12', 'CUCINA-13'], usi: ['cucina'], prova(s, di) {
  if (s.usi.length > 1) return;   // una cucina nel soggiorno si misura con lui
  const regola = s.pezzi.some(p => p.famiglia === 'tavolo') ? 'CUCINA-13' : 'CUCINA-12', [minimo] = ctlValori(regola);
  if (s.area < minimo - 0.01) di('consiglio', regola, { testo: 'Cucina' + (regola === 'CUCINA-13' ? ' con tavolo' : '') + ': ' + misura(s.area) + ' m², meglio ' + misura(minimo) + ' m²', misura: s.area, serve: minimo, ids: ctlIds(s), punto: s.centro });
} });
ctlControllo({ id: 'cucina-alta', regole: ['CUCINA-16'], usi: ['cucina'], prova(s, di) { if (s.alta) ctlMinimo(di, 'CUCINA-16', s.alta, 'Cucina, altezza libera', { ids: ctlIds(s), punto: s.centro }); } });
ctlControllo({ id: 'cucina-finestra', regole: ['CUCINA-17'], usi: ['cucina'], prova(s, di) {
  if (!s.finestre || s.finestre.some(f => f.alta === null)) return;   // un'altezza presunta non si conta
  const [sopra, sotto] = ctlValori('CUCINA-17'), ha = s.finestre.reduce((t, f) => t + f.larghezza * f.alta, 0), serve = s.area * sopra / sotto;
  if (ha < serve - 0.01) di('avviso', 'CUCINA-17', { testo: 'Finestre della cucina: ' + misura(ha) + ' m², ne servono ' + misura(serve) + ' m², un ottavo del pavimento', misura: ha, serve: edilTondo(serve), ids: [...ctlIds(s), ...s.finestre.map(f => f.id)], punto: s.centro });
} });

// ---------- pranzo, camere, studio ----------
ctlControllo({ id: 'tavolo-parete', regole: ['PRANZO-05'], prova(s, di) {
  for (const p of s.pezzi.filter(x => x.famiglia === 'tavolo')) {
    const [su, sv] = p.sedie, [x1, y1, x2, y2] = p.piano, solo = { tranne: () => true }, q = t => ctlLocale(p, t), lati = [];   // solo i lati dove ci si siede, e solo la parete
    if (sv) lati.push(ctlLibero(s, q, { da: x1, a: x2, oltre: y2, ...solo }), ctlLibero(s, t => { const [u, v] = q(t); return [u, -v]; }, { da: x1, a: x2, oltre: -y1, ...solo }));
    if (su) lati.push(ctlLibero(s, t => { const [u, v] = q(t); return [v, u]; }, { da: y1, a: y2, oltre: x2, ...solo }), ctlLibero(s, t => { const [u, v] = q(t); return [v, -u]; }, { da: y1, a: y2, oltre: -x1, ...solo }));
    const stretto = lati.reduce((a, b) => (b.libero < a.libero ? b : a), { libero: Infinity });
    ctlMinimo(di, 'PRANZO-05', stretto.libero, 'Fra il tavolo e la parete, dove ci si siede', { ids: ctlIds(p), punto: p.centro });
  }
} });
ctlControllo({ id: 'camera-grande', regole: ['STANZE-01', 'STANZE-02', 'STANZE-03', 'STANZE-04', 'STANZE-07'], usi: ['camera'], prova(s, di) {
  const letti = s.pezzi.filter(p => p.famiglia === 'letto'), grande = letti.some(p => p.x2 - p.x1 > 1.3);
  if (!letti.length || !s.rettangolare || s.usi.length > 1) return;
  const quale = grande ? ['matrimoniale', 'STANZE-01', 'STANZE-02'] : letti.length > 1 ? ['a due letti', 'STANZE-07'] : ['singola', 'STANZE-03', 'STANZE-04'], regole = quale.slice(1).flatMap(r => ctlValori(r).map(v => [r, v])).sort((x, y) => x[1] - y[1]), lati = s.dimensioni.slice().sort((x, y) => x - y);
  regole.forEach(([r, serve], i) => { if (lati[i] < serve - CTL_TOLLERA) di('consiglio', r, { testo: 'Camera ' + quale[0] + ', lato ' + (i ? 'lungo' : 'corto') + ' ' + ctlM(lati[i]) + ', meglio ' + ctlM(serve), misura: lati[i], serve, ids: ctlIds(s), punto: s.centro }); });
} });
ctlControllo({ id: 'scrivania', regole: ['UFFICIO-05'], prova(s, di) {
  for (const p of s.pezzi.filter(x => x.famiglia === 'scrivania')) { const { libero, chi } = ctlDavanti(s, p); ctlMinimo(di, 'UFFICIO-05', libero, 'Fra la scrivania e ' + ctlFronte(chi), { ids: ctlIds(p, chi && chi.pezzo), punto: p.centro, sotto: s.usi.includes('ufficio') ? 'avviso' : 'consiglio' }); }
} });

// ---------- garage, ripostiglio ----------
ctlControllo({ id: 'garage', regole: ['GARAGE-01', 'GARAGE-02', 'GARAGE-03', 'GARAGE-04'], usi: ['garage'], prova(s, di) {
  const auto = s.pezzi.filter(p => p.famiglia === 'automobile'), altro = { ids: ctlIds(s), punto: s.centro };
  if (!s.rettangolare || /tettoia/i.test(s.nome)) return;
  const quante = auto.length || (Math.min(...s.dimensioni) >= ctlValori('GARAGE-03')[0] ? 2 : 1), su = auto.length ? Math.abs(auto[0].v[0]) > 0.7 : s.dimensioni[0] > s.dimensioni[1] && quante < 2, [largo, lungo] = su ? [s.dimensioni[1], s.dimensioni[0]] : s.dimensioni;
  if (quante <= 2) ctlMinimo(di, quante === 2 ? 'GARAGE-03' : 'GARAGE-01', largo, 'Garage per ' + (quante === 2 ? 'due auto' : 'un\'auto') + ', larghezza', altro);
  ctlMinimo(di, 'GARAGE-02', lungo, 'Garage, lunghezza', altro);
  if (s.alta) ctlMinimo(di, 'GARAGE-04', s.alta, 'Garage, altezza libera', altro);
} });
ctlControllo({ id: 'ripostiglio', regole: ['STANZE-06'], usi: ['ripostiglio'], prova(s, di) {
  const [minimo] = ctlValori('STANZE-06');
  if (s.area < minimo - 0.01) di('consiglio', 'STANZE-06', { testo: 'Ripostiglio: ' + misura(s.area) + ' m², meglio ' + misura(minimo) + ' m²', misura: s.area, serve: minimo, ids: ctlIds(s), punto: s.centro });
} });

// ---------- luce e aria ----------
ctlControllo({ id: 'finestra-larga', regole: ['LUCE-03'], usi: CTL_ABITATI, prova(s, di) {
  if (!s.finestre || !s.finestre.length) return;
  const pareti = new Map();
  for (const f of s.finestre) pareti.set(f.parete, (pareti.get(f.parete) || 0) + f.larghezza);
  const [parete, largo] = [...pareti].sort((a, b) => b[1] - a[1])[0], serve = ctlValori('LUCE-03')[0] / 100 * parete.lunghezza;
  if (largo < serve - CTL_TOLLERA) di('consiglio', 'LUCE-03', { testo: 'Per vedere fuori, finestre larghe ' + ctlM(largo) + ' su una parete di ' + ctlM(parete.lunghezza) + ', meglio ' + ctlM(serve), misura: largo, serve: edilTondo(serve), ids: [...ctlIds(s), ...s.finestre.map(f => f.id)], punto: s.centro });
} });
ctlControllo({ id: 'aria', regole: ['ARIA-01', 'ARIA-02'], usi: CTL_ABITATI, prova(s, di) {
  if (!s.finestre || !s.finestre.length || !s.alta || !s.rettangolare) return;
  const n = s.finestre[0].n, due = s.finestre.some(f => edilScalare(f.n, n) < -0.9), regola = due ? 'ARIA-02' : 'ARIA-01', max = ctlValori(regola)[0] * s.alta;
  const fondo = Math.min(...[...new Set(s.finestre.map(f => Math.abs(f.n[0]) > 0.7 ? 0 : 1))].map(i => s.dimensioni[i]));   // con finestre su due pareti vicine conta la profondità minore
  if (fondo > max + CTL_TOLLERA) di('consiglio', regola, { testo: 'Stanza profonda ' + ctlM(fondo) + ' dalla finestra, per l\'aria meglio non oltre ' + ctlM(max), misura: fondo, serve: edilTondo(max), ids: ctlIds(s), punto: s.centro });
} });

// ---------- scale ----------
ctlControllo({ id: 'scala', su: 'oggetto', tipo: 'scala', regole: ['SCALE-01', 'SCALE-02', 'SCALE-03', 'SCALE-04', 'SCALE-05', 'SCALE-06', 'SCALE-09', 'SCALE-18', 'SCALE-19', 'SCALE-30'], prova(o, di, { casa = true }) {
  if (o.piano === 'arrivo') return;   // è la stessa scala, vista dal piano di sopra
  const m = scaMisure(o), altro = { ids: [o.id], punto: o.pos }, [rL, rA, rP] = casa ? ['SCALE-01', 'SCALE-02', 'SCALE-03'] : ['SCALE-04', 'SCALE-05', 'SCALE-06'], [alta] = ctlValori(rA), [da, a] = ctlValori('SCALE-30');
  ctlMinimo(di, rL, o.larghezza, 'Scala, larghezza', altro);
  if (m.alzata > alta + 0.0005) di('avviso', rA, { testo: 'Alzata di ' + misura(m.alzata * 100) + ' cm, al massimo ' + misura(alta * 100) + ' cm', misura: m.alzata, serve: alta, ...altro });
  const [pedata] = ctlValori(rP);
  if (o.pedata < pedata - 0.0005) di('avviso', rP, { testo: 'Pedata di ' + misura(o.pedata * 100) + ' cm, almeno ' + misura(pedata * 100) + ' cm', misura: o.pedata, serve: pedata, ...altro });
  if (m.somma < da - 0.0005 || m.somma > a + 0.0005) di('avviso', 'SCALE-30', { testo: 'Due alzate più una pedata fanno ' + misura(m.somma * 100) + ' cm, vanno da ' + misura(da * 100) + ' a ' + misura(a * 100) + ' cm', misura: m.somma, serve: m.somma < da ? da : a, ...altro });
  const prima = Math.max(1, Math.min(m.alzate - 1, Math.round(o.prima || Math.ceil(m.alzate / 2)))), rampe = m.ripiano ? [prima, m.alzate - prima] : [m.alzate], [max] = ctlValori('SCALE-09'), [min] = ctlValori('SCALE-18');
  for (const n of rampe) { if (n > max) di('avviso', 'SCALE-09', { testo: 'Una rampa di ' + n + ' gradini, al massimo ' + max, misura: n, serve: max, ...altro }); if (n < min) di('avviso', 'SCALE-18', { testo: 'Una rampa di ' + n + ' gradini, almeno ' + min, misura: n, serve: min, ...altro }); }
  if (m.ripiano) ctlMinimo(di, 'SCALE-19', o.larghezza, 'Pianerottolo, lunghezza', { ...altro, sotto: 'consiglio' });
} });

// ---------- accessibilità, solo a richiesta ----------
ctlControllo({ id: 'acc-giro', accessibile: true, regole: ['ACCESSIBILITA-01'], usi: ['bagno', ...CTL_ABITATI, 'ingresso'], prova(s, di) {
  const [d] = ctlValori('ACCESSIBILITA-01');
  if (!ctlCerchio(s, d, p => p.famiglia === 'lavabo')) di('avviso', 'ACCESSIBILITA-01', { testo: 'Non c\'è posto per girare con la carrozzina: serve un cerchio libero di ' + ctlM(d), ids: ctlIds(s), punto: s.centro });
} });
ctlControllo({ id: 'acc-vaso', accessibile: true, regole: ['ACCESSIBILITA-19', 'ACCESSIBILITA-20', 'ACCESSIBILITA-21'], usi: ['bagno'], prova(s, di) {
  const [profondo] = ctlValori('ACCESSIBILITA-20'), vasi = s.pezzi.filter(p => p.famiglia === 'vaso').map(p => ({ p, lati: ctlLati(s, p, { da: 0, a: profondo }).map(x => x.libero).sort((a, b) => a - b) }));
  const buono = vasi.sort((a, b) => b.lati[1] - a.lati[1])[0];   // ne basta uno
  if (!buono) return;
  const altro = { ids: ctlIds(buono.p), punto: buono.p.centro };
  ctlMinimo(di, 'ACCESSIBILITA-19', buono.lati[1], 'Accostamento al vaso, di lato', altro);
  ctlMinimo(di, 'ACCESSIBILITA-21', buono.lati[0], 'Vaso, dal lato della parete', altro);
} });
ctlControllo({ id: 'acc-porte', accessibile: true, regole: ['ACCESSIBILITA-05', 'ACCESSIBILITA-06', 'PORTE-12', 'PORTE-13'], prova(s, di) {
  if (s.usi.includes('ripostiglio')) return;
  for (const p of s.porte) {
    const altro = { ids: ctlIds(p), punto: pMedio(p.da, p.a) }, q = t => { const d = pMeno(t, p.da); return [edilScalare(d, p.lungo), edilScalare(d, p.n)]; };
    ctlMinimo(di, 'ACCESSIBILITA-05', p.larghezza, 'Porta accessibile, luce', altro);
    const regola = p.apre === 'qui' ? 'ACCESSIBILITA-06' : 'PORTE-13';
    ctlMinimo(di, regola, ctlLibero(s, q, { da: 0, a: p.larghezza }).libero, 'Davanti alla porta, ' + (p.apre === 'qui' ? 'dal lato in cui si apre' : 'dal lato opposto all\'apertura'), altro);
    ctlMinimo(di, 'PORTE-12', ctlLibero(s, t => { const [u, n] = q(t); return [n, u]; }, { da: 0, a: 1, oltre: p.larghezza }).libero, 'Accanto alla porta, dalla parte della maniglia', altro);
  }
} });
ctlControllo({ id: 'acc-corridoio', accessibile: true, regole: ['ACCESSIBILITA-07', 'ACCESSIBILITA-08'], usi: ['corridoio'], prova(s, di) {
  const largo = Math.min(...s.dimensioni), [minimo] = ctlValori('ACCESSIBILITA-08');
  ctlMinimo(di, largo < minimo - CTL_TOLLERA ? 'ACCESSIBILITA-08' : 'ACCESSIBILITA-07', largo, 'Corridoio accessibile, larghezza', { ids: ctlIds(s), punto: s.centro });
} });
ctlControllo({ id: 'acc-rampa', accessibile: true, su: 'oggetto', tipo: 'rampa', regole: ['ACCESSIBILITA-10', 'ACCESSIBILITA-11', 'ACCESSIBILITA-12', 'ACCESSIBILITA-13'], prova(o, di) {
  const g = scaRampa(o), altro = { ids: [o.id], punto: o.pos }, [pendenza] = ctlValori('ACCESSIBILITA-10'), [lungo] = ctlValori('ACCESSIBILITA-11');
  if (o.pendenza > pendenza + 0.005) di('avviso', 'ACCESSIBILITA-10', { testo: 'Rampa al ' + misura(o.pendenza) + ' %, al massimo ' + misura(pendenza) + ' %', misura: o.pendenza, serve: pendenza, ...altro });
  if (g.tratto > lungo + CTL_TOLLERA) di('avviso', 'ACCESSIBILITA-11', { testo: 'Un tratto di rampa lungo ' + ctlM(g.tratto) + ': oltre ' + ctlM(lungo) + ' serve un ripiano', misura: g.tratto, serve: lungo, ...altro });
  if (g.ripiani) ctlMinimo(di, 'ACCESSIBILITA-12', o.ripiano || 1.5, 'Ripiano della rampa', altro);
  ctlMinimo(di, 'ACCESSIBILITA-13', o.larghezza, 'Rampa, larghezza', altro);
} });
