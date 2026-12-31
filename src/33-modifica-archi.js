// MODIFICA, SPEZZATE CON ARCHI: ciò che serve a offset, taglia, estendi, raccorda, cima, unisci, spezza e dividi quando una polilinea ha lati
// curvi. Motore, senza pagina: si prova con node (prove/disegno-archi.test.mjs). La geometria dei lati è in 21-geometria-archi.js.

// modGiro(doc, oggetto) -> { punti, archi }: il giro da percorrere (con il primo punto ripetuto in fondo se è chiuso), o null se l'oggetto non ne ha uno
function modGiro(doc, o) {
  if (o.tipo === 'linea') return { punti: [o.da, o.a], archi: [0] };
  if (o.tipo === 'polilinea') return disGiro(o.punti, o.archi, o.chiusa);
  if (o.tipo === 'ellisse') { const [x] = oggettoPrimitive(doc, o); return disGiro(x.punti, null, true); }
  return null;
}
// modDaGiro(oggetto, giro) -> il pezzo aperto dello stesso tipo che lo percorre, senza id
const modDaGiro = (o, g) => ({ ...modEredita(o), tipo: o.tipo, ...(o.tipo === 'linea' ? { da: g.punti[0], a: g.punti[g.punti.length - 1] } : modCampiGiro(g)) });
// modCampiGiro(giro, chiusa) -> i campi di una polilinea, senza "archi" se i lati sono tutti dritti
function modCampiGiro(g, chiusa = false) { const { punti, archi } = disDaGiro(g, chiusa); return { punti, ...(archi ? { archi } : {}), chiusa }; }

// ---------- offset ----------
// modParte(giro, chiusa, punto) -> 1 se il punto sta a sinistra di chi percorre il giro, -1 se sta a destra
function modParte(g, chiusa, p) {
  if (chiusa) { const area = disAreaGiro(g); if (Math.abs(area) > 1e-12) return disContiene(g, p) === (area > 0) ? 1 : -1; }
  const { s } = disPosto(g, p), n = g.archi.length, i = Math.min(Math.floor(s), n - 1), f = s - i, verso = gradi => [Math.cos(disRad(gradi)), Math.sin(disRad(gradi))];
  const sinistra = (i, f) => disVettore(verso(disDirezione(g, i) + f * disGradi(4 * Math.atan(g.archi[i]))), pMeno(p, disPuntoLato(g, i, f))) > 0;
  // vicino a un vertice contano tutti e due i lati: se si gira a sinistra deve stare a sinistra di entrambi, altrimenti di uno dei due
  const vertice = f > 1e-9 && f < 1 - 1e-9 ? null : Math.round(s);
  if (vertice === null || vertice === 0 || vertice === n) return sinistra(i, f) ? 1 : -1;
  const piega = disVettore(verso(disDirezione(g, vertice - 1, true)), verso(disDirezione(g, vertice))), lati = [sinistra(vertice - 1, 1), sinistra(vertice, 0)];
  return (piega > 0 ? lati[0] && lati[1] : lati[0] || lati[1]) ? 1 : -1;
}
// modOffsetGiro(giro, chiusa, distanza, lato) -> il giro parallelo. I lati dritti si spostano, gli archi cambiano raggio e tengono il centro;
// dove due lati vicini non si toccano più si prolungano fino a incontrarsi e, se non si incontrano, li unisce un arco intorno al vertice.
// Un arco più piccolo della distanza sparisce. Se un lato curvo si consuma tutto è un errore: la figura cambierebbe forma.
function modOffsetGiro(giro, chiusa, distanza, lato) {
  const g = disGiroPulito(giro), quanti = g.archi.length, troppo = () => erroreUtente('Offset: la distanza è troppo grande per i lati curvi della polilinea');
  if (quanti < 1 || (chiusa && quanti < 2)) throw erroreUtente('Offset: la polilinea ha meno di due punti diversi');
  const sposta = distanza * modParte(g, chiusa, lato), lati = [];   // positivo verso sinistra
  for (let i = 0; i < quanti; i++) {
    const a = g.punti[i], b = g.punti[i + 1];
    if (disCurvo(g, i)) {
      const t = disTondo(a, b, g.archi[i]), r = t.r + (t.orario ? sposta : -sposta);
      if (r > MOD_FINE) lati.push({ i, c: t.c, r, verso: t.orario ? -1 : 1, ampia: disAmpiezza(g.archi[i]), a: pSomma(t.c, pPer(pMeno(a, t.c), r / t.r)), b: pSomma(t.c, pPer(pMeno(b, t.c), r / t.r)) });
    } else { const u = disVersore(a, b), d = pPer([-u[1], u[0]], sposta); lati.push({ i, a: pSomma(a, d), b: pSomma(b, d) }); }
  }
  if (!lati.length) throw erroreUtente('Offset: verso il centro la distanza è più grande del raggio');
  const incroci = (x, y) => (!x.c && !y.c ? [segIncrocio(x.a, x.b, y.a, y.b, true)].filter(Boolean) : x.c && y.c ? cerchioCerchio(x.c, x.r, y.c, y.r)
    : x.c ? cerchioSegmento(x.c, x.r, y.a, y.b, true) : cerchioSegmento(y.c, y.r, x.a, x.b, true));
  const cuci = (x, y, vertice) => {   // dove finisce x e comincia y; "tondo" se in mezzo ci va un arco
    if (pUguali(x.b, y.a, MOD_FINE)) return { fine: x.b, inizio: x.b };
    // un punto in cui i due lati spostati si incrociano davvero viene prima di uno che sta sul loro prolungamento
    const sta = (l, p) => (l.c ? aNorma((pAngolo(l.c, p) - pAngolo(l.c, l.a)) * l.verso) <= l.ampia + 1e-6 : segDistanza(p, l.a, l.b) < MOD_FINE), vicino = pMedio(x.b, y.a);
    const tutti = incroci(x, y).sort((p, q) => pDist(p, vicino) - pDist(q, vicino)), scelto = tutti.find(p => sta(x, p) && sta(y, p)) || tutti[0], dritti = !x.c && !y.c, saltato = (x.i + 1) % quanti !== y.i % quanti;
    if (scelto && (dritti || saltato || pDist(scelto, vertice) <= 3 * distanza)) return { fine: scelto, inizio: scelto };
    if (saltato) throw troppo();
    if (dritti) return { fine: x.b, inizio: y.a };   // due lati sulla stessa retta
    const giro = aNorma(pAngolo(vertice, y.a) - pAngolo(vertice, x.b) + 180) - 180;
    return { fine: x.b, inizio: y.a, tondo: disPiega(giro) };
  };
  const cuciture = lati.map((x, k) => (k === lati.length - 1 && !chiusa ? null : lati.length === 1 ? null : cuci(x, lati[(k + 1) % lati.length], g.punti[lati[(k + 1) % lati.length].i])));
  if (chiusa && lati.length === 1) throw troppo();
  const punti = [], archi = [];
  lati.forEach((x, k) => {
    const prima = cuciture[(k - 1 + lati.length) % lati.length], dopo = cuciture[k], da = prima ? prima.inizio : x.a, a = dopo ? dopo.fine : x.b;
    let piega = 0;
    if (x.c) {
      const scarto = (p, q) => aNorma((pAngolo(x.c, q) - pAngolo(x.c, p)) * x.verso + 180) - 180, ampia = x.ampia - scarto(x.a, da) + scarto(x.b, a);
      if (ampia < 1e-6 || ampia > 360 - 1e-6) throw troppo();
      piega = disPiega(ampia) * x.verso;
    } else if (lati.some(y => y.c) && disScalare(pMeno(a, da), pMeno(x.b, x.a)) < 0) throw troppo();
    if (!punti.length) punti.push(da);
    punti.push(a); archi.push(piega);
    if (dopo && dopo.tondo) { punti.push(dopo.inizio); archi.push(dopo.tondo); }
  });
  return disGiroPulito({ punti, archi });
}

// ---------- raccorda e cima sui vertici di una polilinea ----------
// modCoppiaLati(oggetto, clic1, clic2) -> { g, i, j }: i due lati dritti indicati, nell'ordine in cui si percorrono, se sono vicini o se fra
// loro c'è solo un arco (un raccordo già fatto, che si rifà)
function modCoppiaLati(o, clic1, clic2, nome) {
  const no = testo => erroreUtente(nome + ': ' + testo);
  if (!clic1 || !clic2) throw no('per il vertice di una polilinea servono due punti, uno su ogni lato');
  const g = disGiroPulito(modGiro(null, o)), n = g.archi.length, lato = p => Math.min(Math.floor(disPosto(g, p).s), n - 1);
  let i = lato(clic1), j = lato(clic2);
  if (i === j) throw no('i due punti sono sullo stesso lato: servono due lati vicini');
  if (disCurvo(g, i) || disCurvo(g, j)) throw no('vale fra due lati dritti della polilinea');
  const passo = (a, b) => (b > a ? b - a : o.chiusa ? b - a + n : Infinity), vicini = (a, b) => passo(a, b) === 1 || (passo(a, b) === 2 && disCurvo(g, (a + 1) % n));
  if (!vicini(i, j)) [i, j] = [j, i];
  if (!vicini(i, j)) throw no('i due lati non sono vicini');
  return { g, i, j };
}
// modNuovoVertice(giro, chiusa, i, j, p, q, piega) -> il giro con i lati i e j portati in p e in q, e fra i due un lato (nessuno se p e q coincidono)
function modNuovoVertice(g, chiusa, i, j, p, q, piega) {
  const n = g.archi.length, uniti = pUguali(p, q, MOD_FINE), punti = [], archi = [], metti = (punto, arco) => { punti.push(punto); archi.push(arco); };
  // si riparte dal lato i e si fa il giro: così il caso a cavallo dell'inizio non è un caso a parte
  const quanti = chiusa ? n : n - (j - i - 1);
  if (chiusa) {
    metti(p, uniti ? 0 : piega); if (!uniti) metti(q, 0);
    for (let k = (j + 1) % n; ; k = (k + 1) % n) { if (k === (i + 1) % n) break; metti(g.punti[k], g.archi[k]); if (k === i) break; }
    // l'inizio resta dov'era, se c'è ancora
    const inizio = punti.findIndex(x => pUguali(x, g.punti[0], MOD_FINE)), giro = lista => (inizio > 0 ? [...lista.slice(inizio), ...lista.slice(0, inizio)] : lista);
    return disGiro(giro(punti), giro(archi), true);
  }
  for (let k = 0; k <= i; k++) metti(g.punti[k], g.archi[k]);
  metti(p, uniti ? 0 : piega); if (!uniti) metti(q, 0);
  for (let k = j + 1; k <= n; k++) metti(g.punti[k], k < n ? g.archi[k] : 0);
  return { punti, archi: archi.slice(0, quanti + (uniti ? 0 : 1)) };
}
// modRaccordaLati(oggetto, raggio, clic1, clic2) -> i campi della polilinea con il vertice fra i due lati raccordato, o a spigolo con raggio zero
function modRaccordaLati(o, raggio, clic1, clic2) {
  const { g, i, j } = modCoppiaLati(o, clic1, clic2, 'Raccorda'), nuovo = modGiroRaccordato(g, o.chiusa, i, j, raggio);
  return modCampiGiro(disGiroPulito(nuovo), o.chiusa);
}
function modGiroRaccordato(g, chiusa, i, j, raggio) {
  const linea = k => ({ tipo: 'linea', da: g.punti[k], a: g.punti[k + 1] }), r = modRaccorda(linea(i), linea(j), raggio, g.punti[i], g.punti[j + 1]), p = r.primo.a, q = r.secondo.da;
  const sinistra = disVettore(pMeno(g.punti[i + 1], g.punti[i]), pMeno(g.punti[j + 1], g.punti[j])) > 0;
  return modNuovoVertice(g, chiusa, i, j, p, q, r.arco ? disPiega(arcoAmpiezza(r.arco.da, r.arco.a)) * (sinistra ? 1 : -1) : 0);
}
// modRaccordaTutti(oggetto, raggio) -> { campi, fatti, saltati }: tutti i vertici fra due lati dritti. Dove il raggio non ci sta il vertice resta com'è.
function modRaccordaTutti(o, raggio) {
  if (o.tipo !== 'polilinea') throw erroreUtente('Raccorda tutti i vertici vale per una polilinea, non per ' + modTitolo(o));
  if (!(raggio > 0)) throw erroreUtente('Raccorda tutti i vertici: serve un raggio maggiore di zero');
  let g = disGiroPulito(modGiro(null, o)), fatti = 0, saltati = 0;
  for (let i = 0; i < g.archi.length - (o.chiusa ? 0 : 1);) {
    const n = g.archi.length, j = (i + 1) % n;
    if (disCurvo(g, i) || disCurvo(g, j) || Math.abs(disVettore(disVersore(g.punti[i], g.punti[i + 1]), disVersore(g.punti[j], g.punti[j + 1]))) < 1e-9) { i++; continue; }
    try { g = modGiroRaccordato(g, o.chiusa, i, j, raggio); fatti++; i += 2; if (o.chiusa && j === 0) break; } catch (e) { if (!e.utente) throw e; saltati++; i++; }
  }
  if (!fatti) throw erroreUtente('Raccorda: con il raggio di ' + misura(raggio) + ' m nessun vertice della polilinea si può raccordare');
  return { campi: modCampiGiro(disGiroPulito(g), o.chiusa), fatti, saltati };
}
// modCimaLati(oggetto, d1, d2, clic1, clic2) -> lo stesso con un tratto dritto: d1 si toglie dal lato del primo clic
function modCimaLati(o, d1, d2, clic1, clic2) {
  const { g, i, j } = modCoppiaLati(o, clic1, clic2, 'Cima'), primo = Math.min(Math.floor(disPosto(g, clic1).s), g.archi.length - 1) === i;
  const linea = k => ({ tipo: 'linea', da: g.punti[k], a: g.punti[k + 1] }), r = modCima(linea(i), linea(j), primo ? d1 : d2, primo ? d2 : d1, g.punti[i], g.punti[j + 1]);
  return modCampiGiro(disGiroPulito(modNuovoVertice(g, o.chiusa, i, j, r.primo.a, r.secondo.da, 0)), o.chiusa);
}
