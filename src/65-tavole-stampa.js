// STAMPA: il disegno in scala su un foglio, oppure una o più tavole in un documento solo. Il comando STAMPA e la sua finestra.
// Il PDF lo fa la stampa del browser ("Salva come PDF"): ogni foglio ha la sua regola di pagina, quindi A4 e A1 stanno nello stesso file.
//
// Per gli altri moduli:   stampaAvvia(doc, scelte, lavoro), stampaFinestra({ tavole })
//   tavSottofondiTela(doc, finestra) -> i sottofondi di una finestra di una tavola resi su una tela, per la carta

let stampaRegole = [];
function stampaRegola(testo) { const stile = document.styleSheets[0]; try { stampaRegole.push(stile.cssRules[stile.insertRule(testo, stile.cssRules.length)]); } catch (e) { /* un browser che non conosce la regola usa il foglio della stampante */ } }
function stampaPulisci() {
  const carta = document.getElementById('stampa-carta'), stile = document.styleSheets[0];
  if (carta) carta.remove();
  for (const regola of stampaRegole) { const i = [...stile.cssRules].indexOf(regola); if (i >= 0) stile.deleteRule(i); }
  stampaRegole = [];
}
const stampaNodo = svg => { const stampo = document.createElement('template'); stampo.innerHTML = svg; return stampo.content.firstChild; };

// ---------- un foglio con il disegno ----------
// stampaPrepara(doc, { foglio, orientamento, scala, zona, colori }, lavoro) -> il foglio preparato (stampaFoglio), pronto per la stampa
function stampaPrepara(doc, { foglio = 'A3', orientamento = 'orizzontale', scala = null, zona = 'estensioni', colori = 'nero' } = {}, lavoro = null) {
  const rq = espZona(doc, zona, lavoro && (lavoro.tavola ? null : lavoro.vista));
  if (!rq) throw erroreUtente('Il disegno è vuoto: niente da stampare', 'vuoto');
  const f = stampaFoglio(doc, { foglio, orientamento, scala, zona: rq });
  stampaPulisci();
  document.body.append(el('div', { id: 'stampa-carta', 'aria-hidden': 'true', 'data-foglio': f.foglio, 'data-orientamento': f.orientamento, 'data-scala': f.scala }, stampaNodo(stampaSvg(doc, f, { colori: colori === 'inchiostri' ? espInchiostroCarta : null }).svg)));
  // la misura della pagina: una regola aggiunta al foglio di stile della pagina (la regola di sicurezza non ammette stili scritti al volo)
  stampaRegola(`@page { size: ${f.largoMm}mm ${f.altoMm}mm; margin: 0; }`);
  return f;
}

// ---------- le tavole ----------
const TAV_PUNTI_MM = 8;   // punti per millimetro dei sottofondi sulla carta: circa 200 per pollice
const tavSottofondiDi = visto => visto.sottofondi.filter(s => { const l = docLucido(visto, s.lucido); return s.visibile && l && l.visibile && RESE_SOTTOFONDO[s.genere]; });
// tavSottofondiTela(doc, finestra, tasselli) -> { tela, mancano }: una passata. mancano: ciò che non è ancora pronto o abbastanza nitido
function tavSottofondiTela(doc, f, tasselli = new Map()) {
  const visto = tavDocFinestra(doc, f), k = Math.min(TAV_PUNTI_MM, 8192 / Math.max(f.largo, f.alto), Math.sqrt(16e6 / (f.largo * f.alto)));
  const tela = el('canvas', { width: Math.round(f.largo * k), height: Math.round(f.alto * k) }), c = tela.getContext('2d'), mancano = [];
  const v = { ...tavVistaFinestra(doc, f, { cx: f.x + f.largo / 2, cy: f.y + f.alto / 2, zoom: k }), largo: tela.width, alto: tela.height };
  tavConCarta(() => {
    for (const s of tavSottofondiDi(visto)) {
      c.save();
      try { const esito = RESE_SOTTOFONDO[s.genere].disegna(c, s, { vista: v, schermo: p => vistaSchermo(v, p), colore, lavoro: { doc: visto }, cursore: null }, { puntiSchermo: 1, tasselli: tasselli.get(s.id) || [] }); if (!esito || !esito.nitida) mancano.push({ s, esito }); }
      finally { c.restore(); }
    }
  });
  return { tela, mancano };
}
// tavSottofondiPronti(doc, finestra) -> promessa dell'indirizzo data: dell'immagine: legge i contenuti e rifà alla risoluzione della carta le pagine di PDF
async function tavSottofondiPronti(doc, f) {
  const visto = tavDocFinestra(doc, f), elenco = tavSottofondiDi(visto), tasselli = new Map(), aspetta = ms => new Promise(ok => setTimeout(ok, ms));
  for (const s of elenco) await rifPrepara(rifChiave(s), s.pagina);
  let passata = tavSottofondiTela(doc, f, tasselli);
  for (let giro = 0; giro < 100 && passata.mancano.length; giro++) {
    let ancora = false;
    for (const { s, esito } of passata.mancano) {
      if (!esito || tasselli.has(s.id)) continue;                       // manca il file, oppure più nitido di così non viene
      if (esito.zona) { const fatto = await rifRendi(rifChiave(s), s.pagina, esito.zona, rifEntroIlTetto(esito.zona, esito.voluto)); tasselli.set(s.id, [{ ...fatto, chiesto: esito.voluto }]); }
      else await aspetta(100);                                          // la pagina intera si sta ancora preparando
      ancora = true;
    }
    if (!ancora) break;
    passata = tavSottofondiTela(doc, f, tasselli);
  }
  return tavTelaIndirizzo(passata.tela, elenco);
}
function tavTelaIndirizzo(tela, elenco) {
  if (!elenco.every(s => s.genere === 'immagine')) return tela.toDataURL('image/png');
  const sotto = el('canvas', { width: tela.width, height: tela.height }), c = sotto.getContext('2d');   // le fotografie pesano molto meno in JPEG, che vuole un fondo
  c.fillStyle = espRuoloChiaro('--rialzo'); c.fillRect(0, 0, tela.width, tela.height); c.drawImage(tela, 0, 0);
  return sotto.toDataURL('image/jpeg', 0.9);
}
const tavSottofondiAccesi = (doc, tavole) => tavole.flatMap(t => t.finestre.filter(f => f.sottofondi && tavSottofondiDi(tavDocFinestra(doc, f)).length));

// stampaTavole(doc, tavole, { colori, immagini }) -> i fogli, uno per pagina, ognuno della sua misura. immagini: finestra -> indirizzo dei sottofondi
function stampaTavole(doc, tavole, { colori = 'nero', immagini = new Map() } = {}) {
  const fogli = tavole.map(t => tavSvg(doc, t, { colori: colori === 'inchiostri' ? espInchiostroCarta : null, sottofondi: f => immagini.get(f) || null }));
  stampaPulisci();
  document.body.append(el('div', { id: 'stampa-carta', 'aria-hidden': 'true', 'data-tavole': tavole.map(t => t.id).join(' ') }, fogli.map((f, i) => el('div.stampa-pagina', { id: 'stampa-pagina-' + (i + 1) }, stampaNodo(f.svg)))));
  fogli.forEach((f, i) => {
    stampaRegola(`@page tavola${i + 1} { size: ${f.largo}mm ${f.alto}mm; margin: 0; }`);
    stampaRegola(`#stampa-pagina-${i + 1} { page: tavola${i + 1}; }`);
  });
  return fogli;
}
// i logo e i sottofondi sono immagini: si stampa quando ci sono tutte
const stampaAspettaImmagini = () => Promise.all([...document.querySelectorAll('#stampa-carta image')].map(im => new Promise(ok => { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); setTimeout(ok, 5000); })));

// stampaAvvia(doc, scelte, lavoro) -> ciò che è stato preparato; apre la stampa del browser. Con immagini da preparare la apre appena sono pronte.
function stampaAvvia(doc, scelte, lavoro = null) {
  const tavole = scelte.tavoleScelte;
  if (!tavole) { const f = stampaPrepara(doc, scelte, lavoro); window.print(); return f; }
  const finestre = tavSottofondiAccesi(doc, tavole);
  if (!finestre.length) {
    const fogli = stampaTavole(doc, tavole, scelte);
    if (!document.querySelector('#stampa-carta image')) window.print();
    else { inCorso++; stampaAspettaImmagini().then(() => { inCorso--; window.print(); }); }
    return fogli;
  }
  avviso('Preparo i sottofondi per la stampa');
  inCorso++;
  (async () => {
    const immagini = new Map();
    for (const f of finestre) immagini.set(f, await tavSottofondiPronti(doc, f));
    stampaTavole(doc, tavole, { ...scelte, immagini });
    await stampaAspettaImmagini();
    window.print();
  })().catch(e => { avviso(e.utente ? e.message : 'I sottofondi non si preparano per la stampa', { durata: 6 }); if (!e.utente) console.error(e); }).then(() => { inCorso--; });
  return tavole;
}
// Sulla carta vale il tema chiaro. Se la stampa parte dal menu del browser, senza passare da qui, si prepara la tavola aperta, oppure un A4 con tutto il disegno.
let stampaTema = null;
addEventListener('beforeprint', () => {
  if (!document.getElementById('stampa-carta') && W && document.body.dataset.vista === 'lavoro') {
    try {
      const t = tavAperta(W);
      if (t) stampaTavole(W.doc, [t], { immagini: new Map(tavSottofondiAccesi(W.doc, [t]).map(f => [f, tavTelaIndirizzo(tavSottofondiTela(W.doc, f).tela, tavSottofondiDi(tavDocFinestra(W.doc, f)))])) });
      else stampaPrepara(W.doc, { foglio: 'A4' }, W);
    } catch (e) { if (!e.utente) throw e; }
  }
  stampaTema = document.documentElement.dataset.tema || '';
  document.documentElement.dataset.tema = 'chiaro';
});
addEventListener('afterprint', () => { if (stampaTema !== null) document.documentElement.dataset.tema = stampaTema; stampaTema = null; stampaPulisci(); });

// ---------- la finestra in cui si sceglie ----------
// stampaFinestra({ tavole }): foglio, orientamento, scala, che cosa stampare e i colori. tavole: gli id già spuntati (dalla vista Tavolo)
const stampaScelte = { foglio: 'A3', orientamento: 'orizzontale', scala: null, zona: 'estensioni', colori: 'nero' };
function stampaFinestra({ tavole = null } = {}) {
  if (!W) return null;
  const tavola = tavAperta(W), elenco = W.doc.tavole, scelte = new Set(tavole || elenco.map(t => t.id)), piu = elenco.length > 1 || (!tavola && elenco.length > 0);
  if (tavole) stampaScelte.zona = 'tavole'; else if (tavola) stampaScelte.zona = 'tavola'; else if (stampaScelte.zona === 'tavola') stampaScelte.zona = 'estensioni';
  if ((stampaScelte.zona === 'tavole' && !piu) || (tavola && stampaScelte.zona === 'vista')) stampaScelte.zona = tavola ? 'tavola' : 'estensioni';
  const corpo = el('div.stampa-scelte', {});
  const f = finestra('Stampa', el('div.finestra-testa', {}, el('h2', { testo: 'Stampa' }), info('stampa')), corpo);
  const disegnaScelte = fuoco => {
    const s = stampaScelte, fogli = s.zona === 'tavola' || s.zona === 'tavole', scegli = (campo, valore) => { s[campo] = valore; disegnaScelte('st-' + campo + '-' + (valore === null ? 'adatta' : valore)); };
    let foglio = null, nota = '';
    try { const rq = fogli ? null : espZona(W.doc, s.zona, W.vista); foglio = rq ? stampaFoglio(W.doc, { ...s, zona: rq }) : null; if (!rq && !fogli) nota = 'Il disegno è vuoto: niente da stampare.'; } catch (e) { if (!e.utente) throw e; nota = e.message; }
    if (foglio && !foglio.dentro) nota = 'A questa scala il disegno misura ' + misura(foglio.disegnoMm[0] / 10) + ' x ' + misura(foglio.disegnoMm[1] / 10) + ' cm e non sta nel foglio: uscirà tagliato.';
    if (s.zona === 'tavole' && !scelte.size) nota = 'Scegli almeno una tavola.';
    corpo.replaceChildren(
      campo('Che cosa', null, segmenti('st-zona', 'Che cosa stampare', [['estensioni', 'Tutto'], ...(tavola ? [['tavola', 'La tavola']] : [['vista', 'Ciò che vedi']]), ...(piu ? [['tavole', 'Tavole']] : [])], s.zona, v => scegli('zona', v))),
      ...(s.zona === 'tavole' ? [el('ul.stampa-tavole', { 'aria-label': 'Tavole da stampare' }, elenco.map(t => el('li', {}, tavSpunta('st-tavola-' + t.id, scelte.has(t.id), t.nome,
        si => { if (si) scelte.add(t.id); else scelte.delete(t.id); disegnaScelte('st-tavola-' + t.id); }, el('span.nome', { testo: t.nome }), el('small', { testo: t.formato + ' ' + t.orientamento })))))] : []),
      ...(fogli ? [] : [
        campo('Foglio', null, segmenti('st-foglio', 'Foglio', Object.keys(FOGLI).map(n => [n, n]), s.foglio, v => scegli('foglio', v))),
        campo('Orientamento', null, segmenti('st-orientamento', 'Orientamento', [['orizzontale', 'Orizzontale'], ['verticale', 'Verticale']], s.orientamento, v => scegli('orientamento', v))),
        campo('Scala', null, segmenti('st-scala', 'Scala', [['adatta', foglio && foglio.adatta ? 'Adatta (1:' + foglio.scala + ')' : 'Adatta'], ['50', '1:50'], ['100', '1:100'], ['200', '1:200']], s.scala === null ? 'adatta' : String(s.scala), v => scegli('scala', v === 'adatta' ? null : Number(v))))]),
      campo('Colori', null, segmenti('st-colori', 'Colori', [['nero', 'Penne in nero'], ['inchiostri', 'Inchiostri']], s.colori, v => scegli('colori', v))),
      el('p.errore', { id: 'stampa-nota', role: 'status', testo: nota }),
      el('div.azioni', {}, el('button.btn', { type: 'button', id: 'stampa-annulla', testo: 'Annulla', onclick: () => f.close() }),
        el('button.btn.principale', { type: 'button', id: 'stampa-vai', testo: 'Stampa', disabled: s.zona === 'tavole' && !scelte.size, onclick: () => {
          f.close();
          faiComando('stampa', s.zona === 'tavole' ? { tavole: elenco.filter(t => scelte.has(t.id)).map(t => t.id).join(', '), colori: s.colori } : s.zona === 'tavola' ? { zona: 'tavola', colori: s.colori } : { ...s, scala: s.scala || undefined }, 'pannello');
        } })));
    const dove = fuoco && document.getElementById(fuoco);
    if (dove) dove.focus();
  };
  disegnaScelte();
  return f;
}

comando({
  nome: 'stampa', sigla: 'STAMPA', alias: ['PLOT', 'PRINT'], titolo: 'Stampa', gruppo: 'file', ordine: 30, solaLettura: true, tocco: true,
  parametri: {
    foglio: { tipo: 'scelta', valori: Object.keys(FOGLI), predefinito: 'A3', descrizione: 'Il formato della carta, quando non si stampa una tavola' },
    orientamento: { tipo: 'scelta', valori: ['orizzontale', 'verticale'], predefinito: 'orizzontale', descrizione: 'Come è girato il foglio, quando non si stampa una tavola' },
    scala: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Il denominatore della scala: 100 per 1:100. Se manca, la scala tonda più grande che fa stare il disegno nel foglio' },
    zona: { tipo: 'scelta', valori: ['estensioni', 'vista', 'tavola'], predefinito: 'estensioni', descrizione: 'estensioni: tutto il disegno; vista: ciò che si vede nel Modello; tavola: la tavola aperta, con il suo foglio' },
    tavole: { tipo: 'testo', facoltativo: true, descrizione: 'Quali tavole stampare in un documento solo: tutte, oppure i nomi separati da virgole. Vince su zona' },
    colori: { tipo: 'scelta', valori: ['nero', 'inchiostri'], predefinito: 'nero', descrizione: 'nero: tutte le penne in nero; inchiostri: i colori dei lucidi, come sul foglio chiaro' }
  },
  aiuto: {
    breve: 'Stampa le tavole, oppure il disegno in scala su un foglio, e apre la stampa del browser: da lì si stampa o si salva in PDF.',
    passi: ['Scrivi STAMPA e Invio, oppure premi Ctrl+P.', 'Scegli che cosa stampare: tutto il disegno, ciò che vedi, la tavola aperta o più tavole insieme.', 'Premi Stampa: nella finestra del browser scegli la stampante, oppure "Salva come PDF".'],
    opzioni: 'Tavole: una pagina per tavola, ognuna con il suo formato, in un PDF solo. Senza tavole: foglio da A4 ad A0, scala 1:50, 1:100, 1:200 oppure Adatta. Colori: penne in nero, oppure gli inchiostri dei lucidi.',
    esempio: 'STAMPA Invio',
    attenzione: 'Nella finestra del browser lascia la scala al 100% e i margini su "Nessuno", altrimenti la scala del disegno non torna. Le penne hanno il loro spessore in millimetri. I sottofondi si stampano solo nelle finestre delle tavole che li mostrano.'
  },
  esegui(ctx, { tavole, ...scelte }) {
    const doc = ctx.doc;
    if (tavole || scelte.zona === 'tavola') {
      const elenco = !tavole ? [tavTrova(doc, ctx.lavoro.tavola)] : /^tutte$/i.test(tavole.trim()) ? doc.tavole : tavole.split(',').map(s => s.trim()).filter(Boolean).map(n => { const t = tavTrova(doc, n); if (!t) throw erroreUtente('La tavola ' + n + ' non esiste', 'argomento'); return t; });
      if (!elenco[0]) throw erroreUtente(tavole ? 'Il disegno non ha tavole da stampare' : 'Nessuna tavola scelta: apri una tavola dalle linguette, oppure stampa tutto il disegno', 'argomento');
      const formati = [...new Set(elenco.map(t => t.formato))];
      stampaAvvia(doc, { colori: scelte.colori, tavoleScelte: elenco }, ctx.lavoro);
      return { tavole: elenco.map(t => t.id), messaggio: elenco.length === 1 ? 'Stampa: ' + elenco[0].nome + ', ' + elenco[0].formato + ' ' + elenco[0].orientamento : 'Stampa: ' + elenco.length + ' tavole in un documento solo, ' + formati.join(', ') };
    }
    if (scelte.zona === 'vista' && ctx.lavoro.tavola) throw erroreUtente('Sei su una tavola: stampa la tavola, oppure torna al Modello', 'argomento');
    const f = stampaAvvia(doc, scelte, ctx.lavoro);
    return { foglio: f.foglio, orientamento: f.orientamento, scala: f.scala, dentro: f.dentro, messaggio: 'Stampa: ' + f.foglio + ' ' + f.orientamento + ', scala 1:' + f.scala + (f.dentro ? '' : ', il disegno esce dal foglio') };
  },
  *guida(ctx) { stampaFinestra(); }
});
voceMenu({ menu: 'File', id: 'sep-stampa', separatore: true, ordine: 88 });
voceMenu({ menu: 'File', comando: 'stampa', ordine: 90 });
scorciatoia({ tasti: 'Ctrl+P', comando: 'stampa' });
