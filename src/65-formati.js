// FORMATI A SCHERMO: importa (DXF, DWG), esporta (DXF, DWG, SVG, PNG), stampa. I comandi IMPORTA, ESPORTA e STAMPA, le voci del menu File,
// la finestra della stampa e l'immagine del disegno per chi deve "vederlo" (l'assistente).
// I convertitori stanno nel nucleo (35-dxf.js, 35-dwg.js, 35-esporta.js); qui c'è ciò che ha bisogno della pagina.
//
// Per gli altri moduli:
//   espImmagine(doc, { zona, largo, alto, griglia, vista }) -> { dati, mime, largo, alto, zona, pixelPerMetro }
//       il disegno reso in PNG come sulla tela (tema di adesso, sottofondi compresi). dati è in base64, senza prefisso.
//       zona: 'estensioni' (tutto), 'vista' (ciò che si vede), oppure un riquadro { x1, y1, x2, y2 } in metri.
//       Il punto [x, y] del disegno sta nel pixel [(x - zona.x1) * pixelPerMetro, (zona.y2 - y) * pixelPerMetro].
//   espPng(doc, opzioni)         -> promessa di { blob, largo, alto, zona, pixelPerMetro }
//   espEsporta(doc, formato, opzioni), espImporta({ formato, unita }), stampaAvvia(doc, scelte, lavoro), stampaFinestra()

// ---------- colori sulla carta ----------
// espRuoloChiaro('--ink-rosso') -> il valore del ruolo nel tema chiaro, qualunque sia il tema di adesso: carta ed esportazioni sono chiare
const ESP_RUOLI = {};
function espRuoloChiaro(ruolo) {
  if (ruolo in ESP_RUOLI) return ESP_RUOLI[ruolo];
  let valore = '';
  for (const foglio of document.styleSheets) { try { for (const regola of foglio.cssRules) if (regola.selectorText === ':root' && regola.style.getPropertyValue(ruolo)) valore = regola.style.getPropertyValue(ruolo).trim(); } catch (e) { /* un foglio che non si può leggere */ } }
  return ESP_RUOLI[ruolo] = valore;
}
// l'inchiostro di un lucido su un foglio chiaro; un colore arrivato da un file resta com'è
const espInchiostroCarta = nome => INCHIOSTRI.includes(nome) ? espRuoloChiaro('--ink-' + nome) : nome;

// ---------- immagine a punti ----------
// espTela(doc, opzioni) -> { tela, vista, zona }: il disegno su una tela nuova, con la stessa resa dell'area di disegno
function espTela(doc, { zona = 'estensioni', largo = 1600, alto = null, vista = null, griglia = false } = {}) {
  const rq = espZona(doc, zona, vista);
  if (!rq) throw erroreUtente('Il disegno è vuoto: niente da esportare', 'vuoto');
  const fra = (n, minimo, massimo) => Math.max(minimo, Math.min(massimo, Math.round(n)));
  const L = fra(largo || 1600, 16, 8192), A = fra(alto || L * Math.max(rq.y2 - rq.y1, 1e-6) / Math.max(rq.x2 - rq.x1, 1e-6), 16, 8192);
  const v = vistaInquadra({ cx: 0, cy: 0, zoom: 1, largo: L, alto: A }, rq, 0), tela = el('canvas', { width: L, height: A }), c = tela.getContext('2d'), visibile = vistaRiquadro(v);
  c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, L, A);
  if (griglia) disegnaGriglia(c, v, visibile);
  const aiuti = { vista: v, schermo: p => vistaSchermo(v, p), colore, lavoro: W, cursore: null };
  for (const s of doc.sottofondi || []) { const l = docLucido(doc, s.lucido), resa = RESE_SOTTOFONDO[s.genere]; if (s.visibile && l && l.visibile && resa) { c.save(); try { resa.disegna(c, s, aiuti); } catch (e) { /* un sottofondo che non si disegna non ferma l'immagine */ } finally { c.restore(); } } }
  const nascosto = new Set(doc.lucidi.filter(l => !l.visibile).map(l => l.id));
  for (const o of doc.oggetti) if (!nascosto.has(o.lucido) && rqSiToccano(oggettoIngombro(doc, o), visibile)) tracciaOggetto(c, doc, o, v, null);
  return { tela, vista: v, zona: visibile, largo: L, alto: A, pixelPerMetro: v.zoom };
}
function espImmagine(doc, opzioni = {}) {
  const t = espTela(doc, opzioni);
  return { dati: t.tela.toDataURL('image/png').split(',')[1], mime: 'image/png', largo: t.largo, alto: t.alto, zona: t.zona, pixelPerMetro: t.pixelPerMetro };
}
function espPng(doc, opzioni = {}) {
  const t = espTela(doc, opzioni);
  return new Promise((ok, no) => t.tela.toBlob(blob => blob ? ok({ blob, largo: t.largo, alto: t.alto, zona: t.zona, pixelPerMetro: t.pixelPerMetro }) : no(erroreUtente('L\'immagine è troppo grande per questo browser: riduci la larghezza', 'formato')), 'image/png'));
}

// ---------- esporta ----------
const espNomeFile = doc => String(doc.nome).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'disegno';
// espEsporta(doc, 'dxf' | 'dwg' | 'svg' | 'png', { zona, largo, vista }) -> promessa di { nomeFile, avvisi } (o null se non è riuscita: lo ha già detto)
async function espEsporta(doc, formato, { zona = 'estensioni', largo = 2400, vista = null } = {}) {
  inCorso++;
  try {
    const nome = espNomeFile(doc);
    let nomeFile = nome + '.' + formato, avvisi = [], breve = '';
    if (formato === 'dxf') { const s = dxfScrivi(doc); scarica(nomeFile, s.testo, 'application/dxf'); avvisi = s.avvisi; }
    else if (formato === 'dwg') {
      avviso('Scrivo il DWG', { durata: 2 });
      const s = await dwgScrivi(doc);
      // un disegno nato da un DWG non torna mai nel file da cui viene: il nome del file scritto è diverso
      if (doc.origine && doc.origine.file && doc.origine.file.toLowerCase() === nomeFile.toLowerCase()) nomeFile = nome + ' ({{NOME}}).dwg';
      scarica(nomeFile, s.dati, 'application/acad'); avvisi = s.avvisi; breve = 'DWG 2000 scaricato: verificalo in AutoCAD';
    } else if (formato === 'svg') {
      const rq = espZona(doc, zona, vista);
      if (!rq) throw erroreUtente('Il disegno è vuoto: niente da esportare', 'vuoto');
      const s = espSvg(doc, { zona: rq, colori: espInchiostroCarta, largoPx: 1600 });
      scarica(nomeFile, s.svg, 'image/svg+xml'); avvisi = s.avvisi;
    } else if (formato === 'png') { const im = await espPng(doc, { zona, largo, vista }); scarica(nomeFile, im.blob, 'image/png'); avvisi = ['Immagine di ' + im.largo + ' x ' + im.alto + ' punti.']; }
    else { const f = await formatoScrivi(formato, doc); nomeFile = f.nomeFile; scarica(f.nomeFile, f.contenuto, f.mime); }
    avviso(breve || 'Scaricato: ' + nomeFile, { durata: breve ? 8 : 3 });
    if (W && W.doc === doc) { W.sessione.scrivi('esito', 'Scaricato: ' + nomeFile); for (const nota of avvisi) W.sessione.scrivi('nota', nota); }
    return { nomeFile, avvisi };
  } catch (e) {
    if (!e.utente) throw e;
    avviso(e.message, { durata: 8 });
    if (W && W.doc === doc) W.sessione.scrivi('errore', e.message);
    return null;
  } finally { inCorso--; }
}

// ---------- importa ----------
// espImporta({ formato: 'tutti' | 'dxf' | 'dwg', unita: 'auto' | 'm' | 'cm' | 'mm' }): fa scegliere un file e lo apre come disegno nuovo
function espImporta({ formato = 'tutti', unita = 'auto' } = {}) {
  const vecchia = document.getElementById('scelta-importa');
  if (vecchia) vecchia.remove();
  const scelta = el('input', { type: 'file', id: 'scelta-importa', hidden: true, accept: formato === 'tutti' ? '.dxf,.dwg' : '.' + formato,
    onchange: () => { const file = scelta.files[0]; scelta.remove(); if (file) espImportaFile(file, { unita }); } });
  document.body.append(scelta);
  scelta.click();
}
// espImportaFile(file, { unita }) -> promessa di { doc, avvisi, rapporto } o null. Il file entra sempre come disegno nuovo; un DWG sempre in copia.
async function espImportaFile(file, { unita = 'auto' } = {}) {
  inCorso++;
  try {
    const conv = convertitoreDi(file.name);
    if (!conv || !['dxf', 'dwg'].includes(conv.nome)) throw erroreUtente('Qui si importano file DXF e DWG: ' + file.name + ' non lo è', 'formato');
    if (conv.nome === 'dwg') avviso('Leggo il DWG', { durata: 2 });
    const contenuto = await file.arrayBuffer();
    let letto, doc;
    try {
      letto = conv.nome === 'dxf' ? dxfLeggi(contenuto, { unita }) : await dwgLeggi(contenuto, { unita });
      doc = docControlla({ nome: senzaEstensione(file.name), ...letto.doc, formato: FORMATO_DOC, versione: VERSIONE_DOC, id: idCasuale('d'),
        origine: { formato: conv.nome, file: file.name, versione: letto.rapporto.versione || '', importato: Date.now() } });
    } catch (e) { throw e.utente ? e : erroreUtente('Questo file non si legge come ' + conv.titolo, 'illeggibile'); }
    await nuovoDisegno(null, doc);
    location.hash = '#';
    if (!rqEVuoto(docIngombro(W.doc))) faiComando('zoom', { modo: 'estensioni' }, 'codice');
    avviso(conv.copia ? 'Aperto in copia: l\'originale resta com\'è' : 'Importato: ' + W.doc.nome, { durata: 6 });
    for (const nota of letto.avvisi) W.sessione.scrivi('nota', nota);
    const r = letto.rapporto, daDire = Object.keys(r.nonLetti).length || ['curve', 'quoteAperte', 'tratteggiSemplici', 'isole', 'carta', 'xref', 'blocchiAperti'].some(c => r.conti[c]) || r.errore;
    if (daDire) espRapporto(W.doc.nome, letto.avvisi);
    return { doc: W.doc, avvisi: letto.avvisi, rapporto: r };
  } catch (e) {
    if (!e.utente) throw e;
    avviso(e.message, { durata: 8 });
    return null;
  } finally { inCorso--; }
}
// la finestra che dice che cosa è entrato e che cosa no: compare solo se qualcosa è rimasto fuori o è cambiato
function espRapporto(nome, avvisi) {
  const f = finestra('Importazione',
    el('div.finestra-testa', {}, el('h2', { testo: 'Importato: ' + nome }), info('formati')),
    el('ul.esp-rapporto', { id: 'esp-rapporto' }, avvisi.map(a => el('li', { testo: a }))),
    el('div.azioni', {}, el('button.btn.principale', { type: 'button', id: 'esp-rapporto-chiudi', testo: 'Ho capito', onclick: () => f.close() })));
  return f;
}

// ---------- stampa ----------
// stampaAvvia(doc, { foglio, orientamento, scala, zona, colori }, lavoro) -> il foglio preparato (stampaFoglio). Mette il disegno su un foglio
// in millimetri veri e apre la stampa del browser: da lì si sceglie la stampante oppure "Salva come PDF".
let stampaRegola = null;
function stampaPrepara(doc, { foglio = 'A3', orientamento = 'orizzontale', scala = null, zona = 'estensioni', colori = 'nero' } = {}, lavoro = null) {
  const tavola = zona === 'tavola' && lavoro ? doc.tavole.find(t => t.id === lavoro.tavola) : null;
  if (zona === 'tavola' && !tavola) throw erroreUtente('Nessuna tavola scelta: apri una tavola dalle linguette, oppure stampa tutto il disegno', 'argomento');
  const rq = tavola ? tavolaRiquadro(doc, tavola) : espZona(doc, zona, lavoro && lavoro.vista);
  if (!rq) throw erroreUtente('Il disegno è vuoto: niente da stampare', 'vuoto');
  const f = tavola ? stampaFoglio(doc, { foglio: tavola.formato, orientamento: tavola.orientamento, scala: tavola.scala, zona: rq, margine: 0 }) : stampaFoglio(doc, { foglio, orientamento, scala, zona: rq });
  stampaPulisci();
  const stampo = document.createElement('template');
  stampo.innerHTML = stampaSvg(doc, f, { colori: colori === 'inchiostri' ? espInchiostroCarta : null }).svg;
  document.body.append(el('div', { id: 'stampa-carta', 'aria-hidden': 'true', 'data-foglio': f.foglio, 'data-orientamento': f.orientamento, 'data-scala': f.scala }, stampo.content.firstChild));
  // la misura della pagina: una regola aggiunta al foglio di stile della pagina (la regola di sicurezza non ammette stili scritti al volo)
  const stile = document.styleSheets[0];
  try { stampaRegola = stile.cssRules[stile.insertRule(`@page { size: ${f.largoMm}mm ${f.altoMm}mm; margin: 0; }`, stile.cssRules.length)]; } catch (e) { stampaRegola = null; }
  return f;
}
function stampaPulisci() {
  const carta = document.getElementById('stampa-carta');
  if (carta) carta.remove();
  if (stampaRegola) { const stile = document.styleSheets[0], i = [...stile.cssRules].indexOf(stampaRegola); if (i >= 0) stile.deleteRule(i); stampaRegola = null; }
}
function stampaAvvia(doc, scelte, lavoro = null) {
  const f = stampaPrepara(doc, scelte, lavoro);
  window.print();
  return f;
}
// Sulla carta vale il tema chiaro. Se la stampa parte dal menu del browser, senza passare da qui, si prepara un A4 con tutto il disegno.
let stampaTema = null;
addEventListener('beforeprint', () => {
  if (!document.getElementById('stampa-carta') && W && document.body.dataset.vista === 'lavoro') { try { stampaPrepara(W.doc, { foglio: 'A4' }, W); } catch (e) { if (!e.utente) throw e; } }
  stampaTema = document.documentElement.dataset.tema || '';
  document.documentElement.dataset.tema = 'chiaro';
});
addEventListener('afterprint', () => { if (stampaTema !== null) document.documentElement.dataset.tema = stampaTema; stampaTema = null; stampaPulisci(); });

// stampaFinestra(): la finestra in cui si scelgono foglio, orientamento, scala, che cosa stampare e i colori
const stampaScelte = { foglio: 'A3', orientamento: 'orizzontale', scala: null, zona: 'estensioni', colori: 'nero' };
function stampaFinestra() {
  if (!W) return null;
  const tavola = W.doc.tavole.find(t => t.id === W.tavola);
  if (tavola) stampaScelte.zona = 'tavola'; else if (stampaScelte.zona === 'tavola') stampaScelte.zona = 'estensioni';
  const corpo = el('div.stampa-scelte', {});
  const f = finestra('Stampa', el('div.finestra-testa', {}, el('h2', { testo: 'Stampa' }), info('stampa')), corpo);
  const disegnaScelte = fuoco => {
    const s = stampaScelte, conTavola = s.zona === 'tavola' && tavola, scegli = (campo, valore) => { s[campo] = valore; disegnaScelte(campo + '-' + (valore === null ? 'adatta' : valore)); };
    let foglio = null, nota = '';
    try { const rq = conTavola ? null : espZona(W.doc, s.zona, W.vista); foglio = rq ? stampaFoglio(W.doc, { ...s, zona: rq }) : null; if (!rq && !conTavola) nota = 'Il disegno è vuoto: niente da stampare.'; } catch (e) { if (!e.utente) throw e; nota = e.message; }
    if (foglio && !foglio.dentro) nota = 'A questa scala il disegno misura ' + misura(foglio.disegnoMm[0] / 10) + ' x ' + misura(foglio.disegnoMm[1] / 10) + ' cm e non sta nel foglio: uscirà tagliato.';
    corpo.replaceChildren(
      campo('Che cosa', null, segmenti('st-zona', 'Che cosa stampare', [['estensioni', 'Tutto'], ['vista', 'Ciò che vedi'], ...(tavola ? [['tavola', 'La tavola']] : [])], s.zona, v => scegli('zona', v))),
      ...(conTavola ? [] : [
        campo('Foglio', null, segmenti('st-foglio', 'Foglio', Object.keys(FOGLI).map(n => [n, n]), s.foglio, v => scegli('foglio', v))),
        campo('Orientamento', null, segmenti('st-orientamento', 'Orientamento', [['orizzontale', 'Orizzontale'], ['verticale', 'Verticale']], s.orientamento, v => scegli('orientamento', v))),
        campo('Scala', null, segmenti('st-scala', 'Scala', [['adatta', foglio && foglio.adatta ? 'Adatta (1:' + foglio.scala + ')' : 'Adatta'], ['50', '1:50'], ['100', '1:100'], ['200', '1:200']], s.scala === null ? 'adatta' : String(s.scala), v => scegli('scala', v === 'adatta' ? null : Number(v))))]),
      campo('Colori', null, segmenti('st-colori', 'Colori', [['nero', 'Penne in nero'], ['inchiostri', 'Inchiostri']], s.colori, v => scegli('colori', v))),
      el('p.errore', { id: 'stampa-nota', role: 'status', testo: nota }),
      el('div.azioni', {}, el('button.btn', { type: 'button', id: 'stampa-annulla', testo: 'Annulla', onclick: () => f.close() }),
        el('button.btn.principale', { type: 'button', id: 'stampa-vai', testo: 'Stampa', onclick: () => { f.close(); const esito = faiComando('stampa', { ...s, scala: s.scala || undefined }, 'pannello'); if (esito.ok && W) W.sessione.scrivi('esito', esito.messaggio || esito.esito.messaggio); } })));
    const dove = fuoco && document.getElementById('st-' + fuoco);
    if (dove) dove.focus();
  };
  disegnaScelte();
  return f;
}

// ---------- comandi ----------
comando({
  nome: 'importa', sigla: 'IMP', alias: ['IMPORTA', 'IMPORT', 'APRIDXF', 'APRIDWG'], titolo: 'Importa', gruppo: 'file', ordine: 10, solaLettura: true, tocco: true,
  parametri: {
    formato: { tipo: 'scelta', valori: ['tutti', 'dxf', 'dwg'], predefinito: 'tutti', descrizione: 'Quali file mostrare nella scelta: tutti (DXF e DWG), solo dxf, solo dwg' },
    unita: { tipo: 'scelta', valori: ['auto', 'm', 'cm', 'mm'], predefinito: 'auto', descrizione: 'In che unità è disegnato il file. auto: quelle dichiarate nel file, metri se non ne dichiara' }
  },
  aiuto: {
    breve: 'Apre un file DXF o DWG come disegno nuovo. Il file originale resta com\'è: si lavora su una copia.',
    passi: ['Scrivi IMP e Invio, oppure scegli File, Importa.', 'Scegli il file DXF o DWG.', 'Leggi nella storia dei comandi che cosa è entrato: versione del file, unità, oggetti non letti.'],
    opzioni: 'Unità: Auto usa quelle dichiarate nel file; M, Cm, Mm le impone, quando il file le dichiara sbagliate o non le dichiara. Le misure diventano sempre metri.',
    esempio: 'IMP Tutti Cm Invio',
    attenzione: 'Un DWG si legge con LibreDWG e sempre in copia: la conversione può perdere qualcosa, e ciò che non si legge viene contato e detto. Polilinee con archi, ellissi e spline entrano come tratti, archi e polilinee. La prima volta che apri un DWG serve la rete, per caricare il convertitore.'
  },
  esegui(ctx, { formato, unita }) { espImporta({ formato, unita }); return { messaggio: 'Scegli il file da importare' }; },
  *guida(ctx) {
    const unita = yield chiedi.opzione('Unità del file', ['Auto', 'M', 'Cm', 'Mm'], { predefinito: 'Auto' });
    ctx.esegui({ formato: 'tutti', unita: unita.toLowerCase() });
  }
});

comando({
  nome: 'esporta', sigla: 'ESP', alias: ['ESPORTA', 'EXPORT'], titolo: 'Esporta', gruppo: 'file', ordine: 20, solaLettura: true, tocco: true,
  parametri: {
    formato: { tipo: 'scelta', valori: ['dxf', 'dwg', 'svg', 'png'], descrizione: 'dxf e dwg: il disegno per un altro CAD; svg: immagine vettoriale; png: immagine a punti' },
    zona: { tipo: 'scelta', valori: ['estensioni', 'vista'], predefinito: 'estensioni', descrizione: 'Per svg e png: estensioni è tutto il disegno, vista è ciò che si vede adesso' },
    largo: { tipo: 'numero', min: 16, predefinito: 2400, descrizione: 'Per png: la larghezza dell\'immagine, in punti' }
  },
  aiuto: {
    breve: 'Scarica il disegno in un file per altri programmi: DXF o DWG per un CAD, SVG o PNG come immagine.',
    passi: ['Scrivi ESP e Invio, oppure scegli File, Esporta.', 'Scegli il formato: DXF, DWG, SVG o PNG.', 'Il file arriva nella cartella degli scaricati del browser.'],
    opzioni: 'DXF: formato AutoCAD 2004, in metri. DWG: formato AutoCAD 2000, scritto con LibreDWG. SVG e PNG: tutto il disegno, oppure solo ciò che si vede (zona vista).',
    esempio: 'ESP DXF Invio',
    attenzione: 'DWG in formato 2000: verifica il file in AutoCAD prima di consegnarlo. Dopo la scrittura l\'app rilegge il DWG e conta gli oggetti: se ne manca qualcuno lo dice. Muri, porte e altri oggetti che un CAD non conosce escono come linee, archi e testi. I sottofondi non si esportano.'
  },
  esegui(ctx, { formato, zona, largo }) {
    espEsporta(ctx.doc, formato, { zona, largo, vista: ctx.vista });
    return { messaggio: 'Esportazione in ' + formato.toUpperCase() };
  },
  *guida(ctx) {
    const formato = (yield chiedi.opzione('Formato', ['DXF', 'DWG', 'SVG', 'PNG'], { predefinito: 'DXF' })).toLowerCase();
    const zona = formato === 'svg' || formato === 'png' ? (yield chiedi.opzione('Che cosa', ['Tutto', 'Vista'], { predefinito: 'Tutto' })) === 'Vista' ? 'vista' : 'estensioni' : 'estensioni';
    ctx.esegui({ formato, zona });
  }
});

comando({
  nome: 'stampa', sigla: 'STAMPA', alias: ['PLOT', 'PRINT'], titolo: 'Stampa', gruppo: 'file', ordine: 30, solaLettura: true, tocco: true,
  parametri: {
    foglio: { tipo: 'scelta', valori: Object.keys(FOGLI), predefinito: 'A3', descrizione: 'Il formato della carta' },
    orientamento: { tipo: 'scelta', valori: ['orizzontale', 'verticale'], predefinito: 'orizzontale', descrizione: 'Come è girato il foglio' },
    scala: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Il denominatore della scala: 100 per 1:100. Se manca, la scala tonda più grande che fa stare il disegno nel foglio' },
    zona: { tipo: 'scelta', valori: ['estensioni', 'vista', 'tavola'], predefinito: 'estensioni', descrizione: 'estensioni: tutto il disegno; vista: ciò che si vede; tavola: la tavola aperta, con il suo foglio e la sua scala' },
    colori: { tipo: 'scelta', valori: ['nero', 'inchiostri'], predefinito: 'nero', descrizione: 'nero: tutte le penne in nero; inchiostri: i colori dei lucidi, come sul foglio chiaro' }
  },
  aiuto: {
    breve: 'Mette il disegno su un foglio, in scala, e apre la stampa del browser: da lì si stampa oppure si salva in PDF.',
    passi: ['Scrivi STAMPA e Invio, oppure premi Ctrl+P.', 'Scegli che cosa stampare, il foglio, l\'orientamento e la scala.', 'Premi Stampa: nella finestra del browser scegli la stampante, oppure "Salva come PDF".'],
    opzioni: 'Foglio: da A4 ad A0. Scala: 1:50, 1:100, 1:200 oppure Adatta. Colori: penne in nero, oppure gli inchiostri dei lucidi.',
    esempio: 'STAMPA Invio',
    attenzione: 'Nella finestra del browser lascia la scala al 100% e i margini su "Nessuno", altrimenti la scala del disegno non torna. Le penne hanno il loro spessore in millimetri. I sottofondi non si stampano.'
  },
  esegui(ctx, scelte) {
    const f = stampaAvvia(ctx.doc, scelte, ctx.lavoro);
    return { foglio: f.foglio, orientamento: f.orientamento, scala: f.scala, dentro: f.dentro, messaggio: 'Stampa: ' + f.foglio + ' ' + f.orientamento + ', scala 1:' + f.scala + (f.dentro ? '' : ', il disegno esce dal foglio') };
  },
  *guida(ctx) { stampaFinestra(); }
});

// ---------- menu File e tasti ----------
voceMenu({ menu: 'File', id: 'sep-formati', separatore: true, ordine: 65 });
voceMenu({ menu: 'File', id: 'importa', titolo: 'Importa DXF o DWG', tasti: 'IMP', ordine: 70, fai: () => faiComando('importa', {}, 'menu') });
voceMenu({ menu: 'File', id: 'esporta-dxf', titolo: 'Esporta in DXF', ordine: 80, fai: () => faiComando('esporta', { formato: 'dxf' }, 'menu') });
voceMenu({ menu: 'File', id: 'esporta-dwg', titolo: 'Esporta in DWG', ordine: 82, fai: () => faiComando('esporta', { formato: 'dwg' }, 'menu') });
voceMenu({ menu: 'File', id: 'esporta-svg', titolo: 'Esporta in SVG', ordine: 84, fai: () => faiComando('esporta', { formato: 'svg' }, 'menu') });
voceMenu({ menu: 'File', id: 'esporta-png', titolo: 'Esporta in PNG', ordine: 86, fai: () => faiComando('esporta', { formato: 'png' }, 'menu') });
voceMenu({ menu: 'File', id: 'sep-stampa', separatore: true, ordine: 88 });
voceMenu({ menu: 'File', comando: 'stampa', ordine: 90 });
scorciatoia({ tasti: 'Ctrl+P', comando: 'stampa' });
