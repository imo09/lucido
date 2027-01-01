// COMANDI DEL MODELLO DELL'EDIFICIO: edificio (sola lettura), piano, solaio, tetto, trave. Non toccano la pagina: si provano con node (prove/modello.test.mjs).
// I piani stanno in 37-modello-base.js, gli oggetti in 37-modello-elementi.js.

// ---------- EDIFICIO: che cosa c'è nel modello ----------
// mdlRiassunto(doc) -> { piani: [{ piano, codice, titolo, quota, altezza, vani, superficie, elementi }], superficie, avvisi }
function mdlRiassunto(doc) {
  const q = mdlQuadro(doc), vani = edilVani(doc), suoi = vani.map(v => (q.provvisorio ? '' : (mdlPianoA(doc, v.centro) || {}).id));
  const piani = q.piani.map(({ piano, oggetti }) => {
    const qui = vani.filter((v, i) => suoi[i] === piano.id), elementi = {};
    for (const o of oggetti) if (MDL_ELEMENTI.includes(o.tipo)) elementi[o.tipo] = (elementi[o.tipo] || 0) + 1;
    return { piano: piano.id, codice: piano.codice, titolo: piano.titolo, quota: piano.quota, altezza: piano.altezza, vani: qui.map(v => ({ nome: v.nome, area: arrotonda(v.area), altezza: piano.altezza })), superficie: arrotonda(qui.reduce((s, v) => s + v.area, 0)), elementi };
  });
  return { piani, superficie: arrotonda(piani.reduce((s, p) => s + p.superficie, 0)), avvisi: mdlAvvisi(doc) };
}
const mdlQuota = q => (q > 0 ? '+' : q < 0 ? '-' : '') + misura(Math.abs(q));
comando({
  nome: 'edificio', sigla: 'ED', alias: ['BUILDING'], titolo: 'Edificio', gruppo: 'interroga', icona: 'edificio', ordine: 45, solaLettura: true, subito: true,
  parametri: {},
  aiuto: {
    breve: 'Dice com\'è fatto l\'edificio: i piani con quota, altezza e superficie netta, quanti elementi ha ognuno, e che cosa manca.',
    passi: ['Scrivi ED e Invio.'],
    esempio: 'ED Invio',
    attenzione: 'Le altezze che nessuno ha scritto sono misure comuni, da confermare: il comando dice quante sono.'
  },
  esegui(ctx) {
    const r = mdlRiassunto(ctx.doc);
    return { ...r, messaggio: r.piani.map(p => mdlDetto(p) + ', quota ' + mdlQuota(p.quota) + ', alto ' + misura(p.altezza) + ' m' + (p.vani.length ? ', ' + conta(p.vani.length, 'vano', 'vani') + ', ' + misura(p.superficie) + ' m²' : '')).join('; ') + (r.avvisi.length ? '. ' + r.avvisi.join('. ') : '') };
  }
});

// ---------- PIANO ----------
// mdlZonaDa(doc, oggetti) -> il riquadro che li contiene, con un margine; null se non ce ne sono
function mdlZonaDa(doc, oggetti, margine = MDL_MARGINE) {
  const r = oggetti.reduce((x, o) => rqUnisci(x, oggettoIngombro(doc, o)), rqVuoto());
  return rqEVuoto(r) ? null : [r.x1 - margine, r.y1 - margine, r.x2 + margine, r.y2 + margine].map(edilTondo);
}
const mdlDueAngoli = punti => { const r = rqDaPunti(punti); return [r.x1, r.y1, r.x2, r.y2].map(edilTondo); };
// mdlConZone(doc, piani, nuova) -> gli stessi piani: il solo che non aveva una zona la riceve, intorno ai suoi oggetti e fuori da quella nuova
function mdlConZone(doc, piani, nuova) {
  return piani.map(p => {
    if (p.zona) return p;
    const n = { x1: nuova[0], y1: nuova[1], x2: nuova[2], y2: nuova[3] }, suoi = doc.oggetti.filter(o => MDL_ELEMENTI.includes(o.tipo) && mdlPunto(o) && !rqContienePunto(n, mdlPunto(o)));
    for (const margine of [MDL_MARGINE, 1, 0.5, 0]) { const zona = mdlZonaDa(doc, suoi, margine); if (!zona) break; if (!mdlSopra(mdlRq({ zona }), n)) return { ...p, zona }; }
    throw erroreUtente('La zona nuova tocca ' + mdlDetto(p) + ', che finora prendeva tutto il disegno: spostala, oppure dai prima una zona a quel piano', 'argomento');
  });
}
comando({
  nome: 'piano', sigla: 'PI', alias: ['LEVEL', 'STOREY'], titolo: 'Piano', gruppo: 'edilizia', icona: 'piano', ordine: 62,
  parametri: {
    azione: { tipo: 'scelta', valori: ['nuovo', 'copia', 'modifica', 'elimina'], predefinito: 'nuovo', descrizione: 'copia: un piano nuovo sopra quello indicato, con gli stessi muri; elimina: toglie il piano, non gli oggetti' },
    piano: { tipo: 'testo', facoltativo: true, descrizione: 'Quale piano, per copia, modifica ed elimina: codice o titolo' },
    codice: { tipo: 'testo', facoltativo: true, descrizione: 'PT, P1, S1. Se manca, il primo libero' },
    titolo: { tipo: 'testo', facoltativo: true, descrizione: 'Piano terra, Piano primo' },
    quota: { tipo: 'numero', facoltativo: true, descrizione: 'Del pavimento finito, in metri dallo zero dell\'edificio. Se manca, sopra l\'ultimo piano con un solaio di 0.30' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'Netta, da pavimento a soffitto; se manca 2.70, o quella del piano copiato' },
    zona: { tipo: 'punti', min: 2, facoltativo: true, descrizione: 'Due angoli opposti del riquadro che raccoglie gli oggetti del piano. Serve dal secondo piano in poi' },
    origine: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto del disegno che sta sopra lo 0;0 degli altri piani, per esempio lo stesso spigolo in ogni pianta' },
    tutto: { tipo: 'booleano', predefinito: false, descrizione: 'Con copia: anche arredi, scritte e quote, non solo muri, aperture e solai' }
  },
  aiuto: {
    breve: 'Crea, copia o cambia un piano dell\'edificio: quota, altezza e la zona del disegno in cui sta la sua pianta.',
    passi: ['Disegna le piante una accanto all\'altra.', 'Per ogni pianta scrivi PI, dai quota e altezza, e indica due angoli del riquadro che la contiene.', 'Indica lo stesso spigolo in ogni pianta: è il punto che mette i piani uno sopra l\'altro.'],
    opzioni: 'Copia: rifà a destra la pianta di un piano, un livello più su. Modifica: cambia quota, altezza, nome o zona. Elimina: toglie il piano e lascia i suoi oggetti.',
    esempio: 'PI Copia PT Invio',
    attenzione: 'Un oggetto è del piano nella cui zona cade: ciò che sta fuori da ogni zona, come sezioni e legende, non entra nel modello. Un piano solo può non avere una zona: prende tutto.'
  },
  esegui(ctx, { azione, piano, codice, titolo, quota, altezza, zona, origine, tutto }) {
    const { doc } = ctx, tutti = mdlPiani(doc), pulito = v => (typeof v === 'string' && v.trim() ? v.trim() : undefined), detto = p => mdlDetto(p) + ', quota ' + mdlQuota(p.quota) + ', alto ' + misura(p.altezza) + ' m';
    codice = pulito(codice); titolo = pulito(titolo);
    if (azione === 'elimina' || azione === 'modifica') {
      if (!piano && tutti.length !== 1) throw erroreUtente(tutti.length ? 'Serve il piano: ' + tutti.map(mdlDetto).join(', ') : 'Il disegno non ha ancora piani', 'argomento');
      const p = piano ? mdlCerca(doc, piano) : tutti[0];
      if (azione === 'elimina') { mdlScrivi(ctx, tutti.filter(x => x !== p)); return { piano: p.id, messaggio: 'Tolto il piano ' + mdlDetto(p) + ': i suoi oggetti restano' }; }
      if ([codice, titolo, quota, altezza, zona, origine].every(v => v === undefined)) throw erroreUtente('Che cosa cambia? Servono quota, altezza, titolo, codice, zona o origine', 'argomento');
      const nuovo = { ...p, ...(codice ? { codice } : {}), ...(titolo ? { titolo } : {}), ...(quota !== undefined ? { quota } : {}), ...(altezza ? { altezza } : {}), ...(zona ? { zona: mdlDueAngoli(zona) } : {}), ...(origine ? { origine } : {}) };
      mdlScrivi(ctx, tutti.map(x => (x === p ? nuovo : x)));
      return { piano: p.id, messaggio: detto(nuovo) };
    }
    const da = azione === 'copia' ? (piano ? mdlCerca(doc, piano) : tutti[tutti.length - 1]) : null, sotto = da || tutti[tutti.length - 1];
    if (azione === 'copia' && !da) throw erroreUtente('Il disegno non ha ancora un piano da copiare', 'argomento');
    if (quota === undefined) quota = sotto ? edilTondo(sotto.quota + sotto.altezza + MDL_SOLAIO) : 0;
    codice = codice || mdlCodice(tutti, quota);
    const nuovo = { id: docIdNuovo(doc, 'p'), codice, titolo: titolo || mdlTitolo(codice), quota, altezza: altezza || (da ? da.altezza : MDL_ALTEZZA), origine: origine || [0, 0], ...(zona ? { zona: mdlDueAngoli(zona) } : {}) };
    if (!da) {
      if (tutti.length && !nuovo.zona) throw erroreUtente('Dal secondo piano in poi serve la zona: due angoli opposti del riquadro che contiene la sua pianta', 'argomento');
      mdlScrivi(ctx, [...(nuovo.zona ? mdlConZone(doc, tutti, nuovo.zona) : tutti), nuovo]);
      return { piano: nuovo.id, messaggio: detto(nuovo) };
    }
    // la copia va a destra di tutte le zone; se il piano di partenza non ne ha una, la riceve adesso
    const suoi = mdlQuadro(doc).piani.find(x => x.piano === da).oggetti, prima = da.zona || mdlZonaDa(doc, suoi.filter(o => MDL_ELEMENTI.includes(o.tipo)));
    if (!prima) throw erroreUtente('In ' + mdlDetto(da) + ' non c\'è nulla da copiare');
    const altri = tutti.map(x => (x === da ? { ...da, zona: prima } : x)), passo = [edilTondo(Math.max(...altri.map(x => x.zona[2])) - prima[0] + 1), 0];
    Object.assign(nuovo, { origine: origine || pSomma(da.origine, passo), zona: [prima[0] + passo[0], prima[1], prima[2] + passo[0], prima[3]].map(edilTondo) });
    const scelti = suoi.filter(o => (tutto || ['muro', 'porta', 'finestra', 'pilastro', 'solaio', 'trave', 'vano'].includes(o.tipo)) && lucidoUsabile(doc, o)), m = matTrasla(...passo);
    const creati = modAggiungiTutti(ctx, scelti.map(o => oggettoTrasformato(doc, o, m)));
    mdlScrivi(ctx, [...altri, nuovo]);
    return { piano: nuovo.id, creati, messaggio: detto(nuovo) + ', da ' + da.codice + ' con ' + conta(creati.length, 'oggetto', 'oggetti') };
  },
  *guida(ctx) {
    const tutti = mdlPiani(ctx.doc), cheCosa = tutti.length ? yield chiedi.opzione('Piano', ['Nuovo', 'Copia', 'Modifica', 'Elimina'], { predefinito: 'Nuovo' }) : 'Nuovo', azione = cheCosa.toLowerCase();
    const piano = azione === 'nuovo' ? undefined : yield chiedi.testo('Quale piano (' + tutti.map(p => p.codice).join(', ') + ')', { predefinito: tutti[tutti.length - 1].codice });
    if (azione === 'copia' || azione === 'elimina') return void ctx.esegui({ azione, piano });
    const p = piano ? mdlCerca(ctx.doc, piano) : null, ultimo = tutti[tutti.length - 1];
    const quota = yield chiedi.numero('Quota del pavimento', { predefinito: p ? p.quota : ultimo ? edilTondo(ultimo.quota + ultimo.altezza + MDL_SOLAIO) : 0 }), altezza = yield chiedi.distanza('Altezza da pavimento a soffitto', { predefinito: p ? p.altezza : ultimo ? ultimo.altezza : MDL_ALTEZZA });
    const dati = { azione, ...(piano ? { piano } : {}), quota, altezza };
    const primo = yield chiedi.punto('Un angolo della zona' + (p ? ', o Invio per lasciarla com\'è' : tutti.length ? '' : ', o Invio per tutto il disegno'), { facoltativo: !!p || !tutti.length });
    if (primo === null) return void ctx.esegui(dati);
    const opposto = yield chiedi.punto('L\'angolo opposto', { da: primo, anteprima: q => [{ tipo: 'polilinea', chiusa: true, punti: rqAngoli(rqDaPunti([primo, q])) }] });
    const origine = yield chiedi.punto('Lo spigolo che sta sopra quello degli altri piani, o Invio per 0;0', { facoltativo: true });
    ctx.esegui({ ...dati, zona: [primo, opposto], ...(origine ? { origine } : {}) });
  }
});

// ---------- SOLAIO E TETTO ----------
// mdlGiroDi(doc, punto) -> il contorno esterno della costruzione che contiene il punto, dalle facce esterne dei muri
function mdlGiroDi(doc, punto) {
  const giri = edilMaglie(doc, undefined, true).map(v => v.contorno.slice().reverse()).filter(c => poligonoContiene(c, punto)).sort((a, b) => mdlArea(a) - mdlArea(b));
  if (!giri.length) throw erroreUtente('Nessun giro di muri chiuso intorno a quel punto: indica i punti del contorno', 'argomento');
  return giri[0];
}
function mdlContorno(doc, punti, punto) {
  if (!punti && !punto) throw erroreUtente('Servono i punti del contorno, oppure un punto dentro la pianta', 'argomento');
  const c = mdlDritto(punti || mdlGiroDi(doc, punto));
  if (c.length < 3 || mdlArea(c) < 0.01) throw erroreUtente('Il contorno non racchiude una superficie', 'argomento');
  return c;
}
// mdlStrati(ctx, nome, generi) -> { tipologia, spessore } da dare all'oggetto, o {}
function mdlStrati(ctx, nome, generi) {
  if (!nome) return {};
  const t = tplMetti(ctx, nome);
  if (!t.strati || !generi.includes(t.di)) throw erroreUtente('La tipologia ' + t.codice + ' ' + t.titolo + ' non è di ' + generi.map(g => TPL_DI[g][0].toLowerCase()).join(', '), 'argomento');
  return { tipologia: t.id, spessore: tplSpessore(t) };
}
// mdlForoScala(doc, scala, piano) -> il contorno della scala, portato sul piano del solaio
function mdlForoScala(doc, o, solaio) {
  const q = mdlQuadro(doc), a = q.di.get(o.id), b = q.di.get(solaio.id), passo = a && b ? pMeno(b.origine, a.origine) : [0, 0];
  return mdlScalaGiro(o).map(p => pSomma(p, passo).map(edilTondo));
}
// mdlScalaGiro(scala o rampa) -> il contorno in pianta, pozzo compreso
function mdlScalaGiro(o) {
  const u = pPolare([0, 0], 1, o.angolo), q0 = edilLocale(o.pos, u, [-u[1], u[0]]);
  if (o.tipo === 'rampa') return [[0, -1], [1, -1], [1, 1], [0, 1]].map(([x, y]) => q0(x * o.lunghezza, y * o.larghezza / 2));
  const g = scaGeo(o), q = ([x, y]) => q0(x, o.svolta === 'dx' ? -y : y);
  if (g.tonda) return Array.from({ length: 24 }, (_, i) => pPolare(o.pos, g.ri + o.larghezza, i * 15));
  const sx = g.giro === 180 ? [g.sx[0], g.sx[g.sx.length - 1]] : g.sx;
  return mdlDritto([...g.dx, ...sx.slice().reverse()].map(q));
}
comando({
  nome: 'solaio', sigla: 'SOL', alias: ['SLAB'], titolo: 'Solaio', gruppo: 'edilizia', icona: 'solaio', ordine: 64,
  parametri: {
    azione: { tipo: 'scelta', valori: ['nuovo', 'foro'], predefinito: 'nuovo', descrizione: 'foro: apre un vuoto in un solaio' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto dentro la pianta: il contorno è quello esterno dei muri' },
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'Il contorno del solaio, o del foro' },
    spessore: { tipo: 'distanza', predefinito: MDL_SOLAIO, descrizione: 'Tutto compreso, pavimento e intonaco' },
    quota: { tipo: 'numero', facoltativo: true, descrizione: 'La faccia di sopra rispetto al pavimento del piano; se manca 0, cioè il solaio su cui si cammina' },
    tipologia: { tipo: 'testo', facoltativo: true, descrizione: 'Una stratigrafia di solaio o contro terra: lo spessore è il suo' },
    solaio: { tipo: 'oggetto', facoltativo: true, descrizione: 'Con foro: quale solaio' },
    scala: { tipo: 'oggetto', facoltativo: true, descrizione: 'Con foro, al posto dei punti: la scala o la rampa che ci passa, anche se sta nella pianta di sotto' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, SOLAI' }
  },
  aiuto: {
    breve: 'Mette un solaio sotto una pianta, con i suoi fori. Nel modello è il pavimento del piano.',
    passi: ['Fai clic dentro la pianta: il contorno è quello esterno dei muri.', 'Oppure scegli Punti e indica il contorno.'],
    opzioni: 'Punti: il contorno a mano. Foro: un vuoto in un solaio, dai punti o da una scala. Spessore: tutto compreso.',
    esempio: 'SOL 4;3 Invio',
    attenzione: 'Il contorno non segue i muri: se la pianta cambia, rifai il solaio o sposta i suoi punti. L\'ultimo piano è chiuso dal tetto, non da un solaio.'
  },
  esegui(ctx, { azione, punto, punti, spessore, quota, tipologia, solaio, scala, lucido }) {
    if (azione === 'foro') {
      const o = solaio && docOggetto(ctx.doc, solaio), s = scala && docOggetto(ctx.doc, scala);
      if (!o || o.tipo !== 'solaio') throw erroreUtente('Serve il solaio da forare', 'argomento');
      if (s && !['scala', 'rampa'].includes(s.tipo)) throw erroreUtente('L\'oggetto ' + scala + ' non è una scala', 'argomento');
      if (!s && !punti) throw erroreUtente('Servono i punti del foro, oppure la scala che ci passa', 'argomento');
      const giro = s ? mdlForoScala(ctx.doc, s, o) : punti;
      if (!giro.every(p => poligonoContiene(o.contorno, p) || o.contorno.some((a, i) => segDistanza(p, a, o.contorno[(i + 1) % o.contorno.length]) < 0.005))) throw erroreUtente('Il foro esce dal solaio' + (s ? ': la scala non sta tutta sotto di lui' : ''), 'argomento');
      ctx.t.cambia(o.id, { fori: [...(o.fori || []), { punti: giro }] });
      return { cambiati: [o.id], messaggio: 'Foro di ' + misura(mdlArea(giro)) + ' m² nel solaio, ora di ' + misura(mdlAreaSolaio(docOggetto(ctx.doc, o.id))) + ' m²' };
    }
    const o = { tipo: 'solaio', contorno: mdlContorno(ctx.doc, punti, punto), spessore, ...mdlStrati(ctx, tipologia, ['solaio', 'terra', 'controsoffitto']), ...(quota ? { quota } : {}), ...mdlSulLucido(ctx, lucido, 'SOLAI') };
    return { creati: [mdlInFondo(ctx, ctx.t.aggiungi(o))], messaggio: 'Solaio di ' + misura(mdlAreaSolaio(o)) + ' m², spesso ' + misura(o.spessore) + ' m' };
  },
  *guida(ctx) {
    let spessore = MDL_SOLAIO;
    for (;;) {
      const r = yield chiedi.punto('Un punto dentro la pianta (spessore ' + misura(spessore) + ')', { opzioni: ['Punti', 'Foro', 'Spessore'] });
      if (r.opzione === 'Spessore') { spessore = yield chiedi.distanza('Spessore del solaio', { predefinito: spessore }); continue; }
      if (r.opzione === 'Punti') return void ctx.esegui({ punti: yield* mdlChiediGiro('Primo punto del contorno'), spessore });
      if (r.opzione !== 'Foro') return void ctx.esegui({ punto: r, spessore });
      const solaio = (yield chiedi.oggetto('Solaio da forare')).id, s = yield chiedi.oggetto('La scala che ci passa', { opzioni: ['Punti'] });
      return void ctx.esegui({ azione: 'foro', solaio, ...(s.opzione ? { punti: yield* mdlChiediGiro('Primo punto del foro') } : { scala: s.id }) });
    }
  }
});
function* mdlChiediGiro(invito) {
  const punti = [yield chiedi.punto(invito)];
  for (;;) {
    const p = yield chiedi.punto(punti.length < 3 ? 'Punto successivo' : 'Punto successivo, Invio per chiudere', { da: punti[punti.length - 1], facoltativo: punti.length >= 3, anteprima: q => [{ tipo: 'polilinea', chiusa: punti.length > 1, punti: [...punti, q] }] });
    if (p === null) return punti;
    punti.push(p);
  }
}
// mdlTimpani(contorno, 'corti') -> i numeri dei lati senza falda, da 0. Vale: nessuno, corti, lunghi, nord, est, sud, ovest, o i numeri dei lati da 1
function mdlTimpani(contorno, testo) {
  const verso = mdlConvesso(contorno), lati = contorno.map((a, i) => { const b = contorno[(i + 1) % contorno.length]; return { i, L: pDist(a, b), lato: EDIL_LATI[Math.round(aNorma(pAngolo(a, b) - 90 * verso) / 90) % 4] }; }), L = lati.map(l => l.L), scelti = new Set();
  for (const parola of String(testo || 'nessuno').toLowerCase().split(/[\s,;]+/).filter(Boolean)) {
    const n = Number(parola), quali = parola === 'nessuno' ? [] : parola === 'corti' ? lati.filter(l => l.L < Math.min(...L) + 0.01) : parola === 'lunghi' ? lati.filter(l => l.L > Math.max(...L) - 0.01) : EDIL_LATI.includes(parola) ? lati.filter(l => l.lato === parola) : Number.isInteger(n) && n >= 1 && n <= lati.length ? [lati[n - 1]] : null;
    if (!quali) throw erroreUtente('Timpani: "' + parola + '" non va. Vale nessuno, corti, lunghi, nord, est, sud, ovest, oppure i numeri dei lati, da 1 a ' + lati.length, 'argomento');
    quali.forEach(l => scelti.add(l.i));
  }
  if (scelti.size === lati.length) throw erroreUtente('Un tetto a falde ha almeno una falda: non tutti i lati possono essere timpani', 'argomento');
  return [...scelti].sort((a, b) => a - b);
}
comando({
  nome: 'tetto', sigla: 'TET', alias: ['ROOF'], titolo: 'Tetto', gruppo: 'edilizia', icona: 'tetto', ordine: 66,
  parametri: {
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto dentro la pianta dell\'ultimo piano: il contorno è quello esterno dei muri' },
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'Al posto del punto: il contorno, sul filo esterno dei muri' },
    forma: { tipo: 'scelta', valori: ['piano', 'falde'], predefinito: 'piano', descrizione: 'falde: da ogni lato sale una falda, tranne che dai timpani' },
    pendenza: { tipo: 'numero', predefinito: 30, min: 1, descrizione: 'In percento, per le falde' },
    timpani: { tipo: 'testo', facoltativo: true, descrizione: 'I lati senza falda: corti (tetto a due falde), lunghi, nord, est, sud, ovest, o i numeri dei lati. Tre timpani fanno una falda sola' },
    sporto: { tipo: 'numero', min: 0, predefinito: 0, descrizione: 'Quanto il tetto esce dai muri, in metri' },
    spessore: { tipo: 'distanza', predefinito: MDL_SOLAIO, descrizione: 'Tutto compreso, misurato di taglio' },
    quota: { tipo: 'numero', facoltativo: true, descrizione: 'L\'imposta sul filo esterno dei muri, dal pavimento del piano; se manca, l\'altezza del piano' },
    parapetto: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Con forma piano: quanto il parapetto sale sopra il tetto' },
    muretto: { tipo: 'distanza', facoltativo: true, descrizione: 'Lo spessore del parapetto; se manca, 0.20' },
    tipologia: { tipo: 'testo', facoltativo: true, descrizione: 'Una stratigrafia di tetto o di solaio: lo spessore è il suo' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, TETTO' }
  },
  aiuto: {
    breve: 'Copre una pianta con un tetto piano o a falde. Di un tetto a falde trova da solo colmi e displuvi.',
    passi: ['Scegli Piano, Padiglione o Due falde.', 'Fai clic dentro la pianta dell\'ultimo piano.'],
    opzioni: 'Padiglione: una falda per lato. Due falde: i lati corti restano timpani. Pendenza, Sporto e Spessore si chiedono a richiesta.',
    esempio: 'TET D 4;3',
    attenzione: 'Il contorno deve essere convesso: una pianta a L si copre con due tetti che si incontrano. Tutte le falde hanno la stessa pendenza.'
  },
  esegui(ctx, { punto, punti, forma, pendenza, timpani, sporto, spessore, quota, parapetto, muretto, tipologia, lucido }) {
    const contorno = mdlContorno(ctx.doc, punti, punto);
    if (!mdlConvesso(contorno)) throw erroreUtente('Il contorno di un tetto deve essere convesso: copri la pianta con più tetti, uno per corpo', 'argomento');
    if (pendenza > 300) throw erroreUtente('La pendenza è in percento: il massimo è ' + misura(300), 'argomento');
    const falde = forma === 'falde', senza = falde ? mdlTimpani(contorno, timpani) : [];
    const o = { tipo: 'tetto', contorno, forma, spessore, ...mdlStrati(ctx, tipologia, ['tetto', 'solaio']), ...(falde ? { pendenza } : {}), sporto, ...(quota !== undefined ? { quota } : {}), ...(!falde && parapetto ? { parapetto, muretto: muretto || 0.2 } : {}), ...(senza.length ? { timpani: senza } : {}), ...mdlSulLucido(ctx, lucido, 'TETTO') }, t = mdlTetto({ pendenza: 30, ...o });
    return { creati: [ctx.t.aggiungi(o)], messaggio: falde ? 'Tetto a ' + conta(t.falde.length, 'falda', 'falde') + ', pendenza ' + misura(pendenza) + ' %, colmo ' + misura(t.alto) + ' m sopra l\'imposta' : 'Tetto piano di ' + misura(mdlArea(t.contorno)) + ' m²' };
  },
  *guida(ctx) {
    const u = { forma: 'piano', pendenza: 30, sporto: 0, spessore: MDL_SOLAIO };
    for (;;) {
      const r = yield chiedi.punto('Un punto dentro la pianta (' + (u.forma === 'piano' ? 'piano' : (u.timpani ? 'due falde' : 'padiglione') + ', ' + misura(u.pendenza) + ' %') + ')', { opzioni: ['Piano', 'Padiglione', 'Due falde', 'Pendenza', 'Sporto', 'Spessore'] });
      if (r.opzione === 'Piano') { u.forma = 'piano'; delete u.timpani; }
      else if (r.opzione === 'Padiglione') { u.forma = 'falde'; delete u.timpani; }
      else if (r.opzione === 'Due falde') { u.forma = 'falde'; u.timpani = 'corti'; }
      else if (r.opzione === 'Pendenza') u.pendenza = yield chiedi.numero('Pendenza in percento', { predefinito: u.pendenza, min: 1 });
      else if (r.opzione === 'Sporto') u.sporto = yield chiedi.numero('Sporto dai muri', { predefinito: u.sporto, min: 0 });
      else if (r.opzione === 'Spessore') u.spessore = yield chiedi.distanza('Spessore del tetto', { predefinito: u.spessore });
      else return void ctx.esegui({ punto: r, ...u });
    }
  }
});

// ---------- TRAVE ----------
comando({
  nome: 'trave', sigla: 'TRA', alias: ['BEAM'], titolo: 'Trave', gruppo: 'edilizia', icona: 'trave', ordine: 47,
  parametri: {
    da: { tipo: 'punto', descrizione: 'Il primo capo dell\'asse' },
    a: { tipo: 'punto', descrizione: 'Il secondo capo' },
    larghezza: { tipo: 'distanza', predefinito: 0.3, descrizione: 'In pianta' },
    altezza: { tipo: 'distanza', predefinito: 0.3, descrizione: 'Della sezione' },
    quota: { tipo: 'numero', facoltativo: true, descrizione: 'La faccia di sopra, dal pavimento del piano; se manca, il soffitto: la trave resta a vista sotto il solaio' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, TRAVI' }
  },
  aiuto: {
    breve: 'Mette una trave, tratteggiata in pianta perché sta sopra il taglio.',
    passi: ['Indica i due capi dell\'asse.'],
    opzioni: 'Larghezza e Altezza: la sezione.',
    esempio: 'TRA 0;3 5;3',
    attenzione: 'Le misure sono di disegno: non c\'è un calcolo.'
  },
  esegui(ctx, { da, a, larghezza, altezza, quota, lucido }) {
    if (pUguali(da, a, EDIL_TOLL)) throw erroreUtente('I due capi della trave coincidono');
    return { creati: [ctx.t.aggiungi({ tipo: 'trave', da, a, larghezza, altezza, ...(quota !== undefined ? { quota } : {}), ...mdlSulLucido(ctx, lucido, 'TRAVI') })], messaggio: 'Trave ' + misura(larghezza) + ' x ' + misura(altezza) + ' m, lunga ' + misura(pDist(da, a)) + ' m' };
  },
  *guida(ctx) {
    const u = { larghezza: 0.3, altezza: 0.3 };
    for (;;) {
      const da = yield chiedi.punto('Primo capo (' + misura(u.larghezza) + ' x ' + misura(u.altezza) + ')', { opzioni: ['Larghezza', 'Altezza'] });
      if (da.opzione) { const k = da.opzione.toLowerCase(); u[k] = yield chiedi.distanza(da.opzione, { predefinito: u[k] }); continue; }
      const a = yield chiedi.punto('Secondo capo', { da, anteprima: p => [{ tipo: 'trave', da, a: p, ...u }] });
      return void ctx.esegui({ da, a, ...u });
    }
  }
});
