// SOTTOFONDI A SCHERMO: leggere i file (immagini, PDF, disegni), renderli sotto il disegno, il pannello Sottofondi, trascinare e
// incollare, l'aggancio ai punti di un riferimento e ai vertici di un PDF. I conti stanno in 36-riferimenti.js, i comandi in
// 69-riferimenti-comandi.js: qui c'è solo ciò che ha bisogno della pagina.
// Il lettore di PDF è una libreria di terzi (lib/pdfjs, con la sua licenza): si carica solo quando si apre un PDF.

Object.assign(ICONE, {
  sottofondo: 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4',
  altro: 'M5 12h.01M12 12h.01M19 12h.01',
  paginaprima: 'M14 6l-6 6 6 6',
  paginadopo: 'M10 6l6 6-6 6'
});

const RIF = {
  libreria: null,          // la promessa del lettore di PDF, una volta chiesto
  pdf: new Map(),          // chiave -> { doc, pagine: Map(numero -> pagina) } del lettore
  figure: new Map(),       // chiave -> l'immagine pronta da disegnare
  rese: new Map(),         // 'chiave/pagina' -> { base, fine, compito, orologio }: le pagine di PDF già trasformate in immagine
  letture: new Map(),      // letture in corso, per non farne due uguali
  zone: new Map(),         // immagini nitide delle zone chieste da SFZ
  allegati: [],            // gli allegati del disegno aperto, senza i dati
  aggancio: null           // il punto di un sottofondo a cui il cursore si è agganciato
};
const RIF_BASE = 2400;               // lato lungo, in pixel, dell'immagine intera di una pagina di PDF
const RIF_TETTO_PIXEL = 12000000;    // tetto di memoria per il dettaglio di una pagina: 12 milioni di pixel, al massimo 4096 per lato
const RIF_PRESA = 10;                // a quanti pixel dal cursore un punto del sottofondo lo aggancia

// ---------- leggere i contenuti ----------
// rifPrepara(chiave, pagina, { vettori, daCapo }) -> promessa del contenuto (36-riferimenti.js). chiave è l'id di un allegato o di un
// disegno dell'archivio. Non fallisce mai: un contenuto che manca o non si legge ha stato 'manca' o 'guasto'.
function rifPrepara(chiave, pagina = 1, opz = {}) {
  const c = RIF_CONTENUTI.get(chiave), pg = c && c.genere === 'pdf' && c.pagina[pagina];
  if (c && !opz.daCapo && (c.stato !== 'pronto' || c.genere !== 'pdf' || (pg && (!opz.vettori || pg.tracciati)) || pagina > c.pagine)) return Promise.resolve(c);
  const nome = chiave + '/' + pagina + (opz.vettori ? '/v' : '');
  if (RIF.letture.has(nome)) return RIF.letture.get(nome);
  inCorso++;
  const lettura = rifLeggi(chiave, pagina, opz)
    .catch(e => rifContenutoMetti(chiave, { stato: 'guasto', nome: c ? c.nome : '', genere: c ? c.genere : '', messaggio: e && e.utente ? e.message : 'Questo file non si legge' }))
    .then(esito => { inCorso--; RIF.letture.delete(nome); ridisegna(); pannelliAggiorna('sottofondi'); return esito; });
  RIF.letture.set(nome, lettura);
  return lettura;
}
async function rifLeggi(chiave, pagina, opz) {
  const gia = RIF_CONTENUTI.get(chiave);
  if (gia && gia.stato === 'pronto' && gia.genere === 'pdf' && !opz.daCapo) return rifPdfPagina(gia, pagina, opz);
  const a = await allegatoLeggi(chiave);
  if (!a) return rifLeggiDisegno(chiave);
  const tipo = rifTipoDiFile(a.nome || '', a.tipo === 'application/octet-stream' ? '' : a.tipo), genere = rifGenereDiFile(a.nome || '', tipo);
  const base = { nome: a.nome, tipo, peso: a.peso }, blob = a.dati instanceof Blob && a.dati.type === tipo ? a.dati : new Blob([a.dati], { type: tipo });
  if (genere === 'immagine') {
    const figura = new Image(), indirizzo = URL.createObjectURL(blob);
    figura.src = indirizzo;
    try { await figura.decode(); } catch (e) { throw erroreUtente('L\'immagine ' + a.nome + ' non si legge'); }
    if (!figura.naturalWidth || !figura.naturalHeight) throw erroreUtente('L\'immagine ' + a.nome + ' non ha misure');
    RIF.figure.set(chiave, figura);
    return rifContenutoMetti(chiave, { ...base, genere: 'immagine', largoPx: figura.naturalWidth, altoPx: figura.naturalHeight });
  }
  if (genere === 'pdf') {
    const lib = await rifPdfLibreria(), compito = lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false, useSystemFonts: false, useWorkerFetch: true,
      standardFontDataUrl: new URL('lib/pdfjs/standard_fonts/', location.href).href, wasmUrl: new URL('lib/pdfjs/wasm/', location.href).href });
    compito.onPassword = () => compito.destroy();
    let doc;
    try { doc = await compito.promise; } catch (e) { throw erroreUtente('Il PDF ' + a.nome + ' non si legge' + (/password/i.test(String(e && e.name)) ? ': è protetto da una parola chiave' : '')); }
    RIF.pdf.set(chiave, { doc, pagine: new Map() });
    return rifPdfPagina(rifContenutoMetti(chiave, { ...base, genere: 'pdf', pagine: doc.numPages, pagina: {} }), pagina, opz);
  }
  const letto = await rifDisegnoDaAllegato(a);
  letto.doc.id = 'copia-' + chiave;   // una copia non è il disegno da cui viene: può stare anche sotto il suo originale
  const c = rifContenutoMetti(chiave, { ...base, genere: 'disegno', doc: letto.doc, vivo: false, avvisi: letto.avvisi });
  await rifLeggiAnnidati(letto.doc);
  return c;
}
// un disegno dell'archivio collegato: si legge lui e, uno dopo l'altro, i disegni che collega a sua volta
async function rifLeggiDisegno(chiave) {
  const letto = await magazzinoLeggi(chiave);
  if (letto.esito !== 'ok') return rifContenutoMetti(chiave, { stato: letto.esito === 'illeggibile' ? 'guasto' : 'manca', genere: 'disegno', nome: (INDICE.find(v => v.id === chiave) || {}).nome || '' });
  const c = rifContenutoMetti(chiave, { genere: 'disegno', nome: letto.doc.nome, doc: letto.doc, vivo: true, modificato: letto.doc.modificato });
  await rifLeggiAnnidati(letto.doc);
  return c;
}
async function rifLeggiAnnidati(doc) {
  for (const n of doc.sottofondi) if (n.genere === 'disegno' && !RIF_CONTENUTI.has(rifChiave(n)) && rifChiave(n) !== (W && W.doc.id)) await rifPrepara(rifChiave(n));
}

// ---------- PDF ----------
// Il lettore si carica dalla cartella lib/ la prima volta che serve; il suo lavoro pesante gira in un processo a parte.
function rifPdfLibreria() {
  return RIF.libreria || (RIF.libreria = import('./lib/pdfjs/pdf.min.mjs').then(lib => { lib.GlobalWorkerOptions.workerSrc = new URL('lib/pdfjs/pdf.worker.min.mjs', location.href).href; return lib; })
    .catch(() => { RIF.libreria = null; throw erroreUtente('Il lettore di PDF non si è caricato: senza rete serve averlo già usato una volta'); }));
}
async function rifPaginaDelLettore(chiave, numero) {
  const aperto = RIF.pdf.get(chiave);
  if (!aperto.pagine.has(numero)) aperto.pagine.set(numero, await aperto.doc.getPage(numero));
  return aperto.pagine.get(numero);
}
// misure, scritte e scala di una pagina; con vettori anche i tracciati, che su una tavola piena possono essere molte migliaia
async function rifPdfPagina(c, numero, opz = {}) {
  if (numero < 1 || numero > c.pagine) return c;
  const pagina = await rifPaginaDelLettore(c.chiave, numero), v = pagina.getViewport({ scale: 1 }), vista = { trasforma: v.transform, alto: v.height };
  if (!c.pagina[numero]) {
    let testi = [];
    try { testi = rifPdfTesti((await pagina.getTextContent()).items, vista); } catch (e) { /* una pagina senza scritte leggibili resta senza */ }
    c.pagina[numero] = { largoPt: v.width, altoPt: v.height, foglio: rifFoglio(v.width, v.height), scala: rifScalaDaTesti(testi.map(t => t.testo)), testi, tracciati: null, troncato: false };
  }
  if (opz.vettori && !c.pagina[numero].tracciati) {
    const lib = await rifPdfLibreria(), letti = rifPdfTracciati(await pagina.getOperatorList(), lib.OPS, vista);
    Object.assign(c.pagina[numero], letti);
  }
  return rifContenutoToccato(c);
}
// rifRendi(chiave, pagina, zona, pixelPerPunto) -> promessa di una tela con quella zona della pagina. zona è in punti tipografici,
// con l'origine in basso a sinistra: { x1, y1, x2, y2 }
function rifRendi(chiave, numero, zona, pixelPerPunto, tieni = () => {}) {
  return rifPaginaDelLettore(chiave, numero).then(pagina => {
    const tela = document.createElement('canvas'), alto = pagina.getViewport({ scale: 1 }).height;
    tela.width = Math.max(1, Math.round((zona.x2 - zona.x1) * pixelPerPunto)); tela.height = Math.max(1, Math.round((zona.y2 - zona.y1) * pixelPerPunto));
    const compito = pagina.render({ canvasContext: tela.getContext('2d'), canvas: tela, viewport: pagina.getViewport({ scale: pixelPerPunto, offsetX: -zona.x1 * pixelPerPunto, offsetY: -(alto - zona.y2) * pixelPerPunto }) });
    tieni(compito);
    return compito.promise.then(() => ({ tela, zona, pixelPerPunto }));
  });
}
const rifResa = (chiave, numero) => { const nome = chiave + '/' + numero; if (!RIF.rese.has(nome)) RIF.rese.set(nome, { base: null, fine: null, compito: null, orologio: 0, inCorso: false }); return RIF.rese.get(nome); };
// entro il tetto di memoria: se la zona chiesta è troppo grande per la risoluzione chiesta, la risoluzione scende
function rifEntroIlTetto(zona, pixelPerPunto) {
  const largo = zona.x2 - zona.x1, alto = zona.y2 - zona.y1;
  return Math.min(pixelPerPunto, 40, 4096 / largo, 4096 / alto, Math.sqrt(RIF_TETTO_PIXEL / (largo * alto)));
}
// rifDisegnaPdf: la pagina intera a risoluzione media c'è sempre; quando si ingrandisce molto, la parte che si vede viene rifatta
// alla risoluzione dello schermo dopo un attimo di quiete, e sostituita alla successiva.
function rifDisegnaPdf(c, s, cont, k, puntiSchermo, visibile, tasselli = []) {
  const pg = cont.pagina[s.pagina], chiave = cont.chiave;
  if (!pg) { rifPrepara(chiave, s.pagina); return false; }
  const r = rifResa(chiave, s.pagina), mPerPt = s.larghezza / pg.largoPt, intera = { x1: 0, y1: 0, x2: pg.largoPt, y2: pg.altoPt };
  if (!r.base && !r.inCorso) {
    r.inCorso = true; inCorso++;
    rifRendi(chiave, s.pagina, intera, RIF_BASE / Math.max(pg.largoPt, pg.altoPt)).then(fatto => { r.base = fatto; }, () => {}).then(() => { r.inCorso = false; inCorso--; ridisegna();
      setTimeout(() => rifPrepara(chiave, s.pagina, { vettori: true }), 50); });   // con la pagina a schermo si leggono anche i tracciati, per l'aggancio
  }
  const metti = t => c.drawImage(t.tela, t.zona.x1 * mPerPt * k, -t.zona.y2 * mPerPt * k, (t.zona.x2 - t.zona.x1) * mPerPt * k, (t.zona.y2 - t.zona.y1) * mPerPt * k);
  const voluto = puntiSchermo * k * mPerPt;   // pixel dello schermo per punto della pagina
  if (!r.base) return { nitida: false, r };
  if (r.base.pixelPerPunto >= voluto * 0.8 || !visibile) { metti(r.base); return { nitida: true, r }; }
  const zona = { x1: Math.max(0, visibile.x1 / mPerPt), y1: Math.max(0, visibile.y1 / mPerPt), x2: Math.min(pg.largoPt, visibile.x2 / mPerPt), y2: Math.min(pg.altoPt, visibile.y2 / mPerPt) };
  if (zona.x2 - zona.x1 < 1e-6 || zona.y2 - zona.y1 < 1e-6) return { nitida: true, r };   // della pagina non si vede nulla
  const copre = t => t && t.zona.x1 <= zona.x1 + 1e-6 && t.zona.y1 <= zona.y1 + 1e-6 && t.zona.x2 >= zona.x2 - 1e-6 && t.zona.y2 >= zona.y2 - 1e-6 && t.chiesto >= voluto * 0.8;
  const pronto = tasselli.find(copre) || (copre(r.fine) ? r.fine : null);
  // il dettaglio copre tutto ciò che si vede: si disegna lui solo (due immagini trasparenti una sull'altra si mescolerebbero)
  if (pronto) { metti(pronto); return { nitida: true, r }; }
  metti(r.base);
  return { nitida: false, zona, voluto, r };
}
// il dettaglio della parte visibile, dopo un attimo senza movimenti
function rifChiediDettaglio(chiave, numero, esito) {
  const { r, zona, voluto } = esito;
  clearTimeout(r.orologio);
  r.orologio = setTimeout(() => {
    if (r.compito) { try { r.compito.cancel(); } catch (e) { /* era già finito */ } }
    inCorso++;
    rifRendi(chiave, numero, zona, rifEntroIlTetto(zona, voluto), compito => { r.compito = compito; })
      .then(fatto => { r.fine = { ...fatto, chiesto: voluto }; r.compito = null; ridisegna(); }, () => {}).then(() => { inCorso--; });
  }, 160);
}

// ---------- resa sotto il disegno ----------
// rifMescola('#rrggbb', '#rrggbb', 0.6) -> il primo colore attenuato verso il secondo: così un disegno collegato si vede più tenue
const RIF_TINTE = new Map();
function rifMescola(tinta, fondo, quanto) {
  const nome = tinta + fondo + quanto;
  if (!RIF_TINTE.has(nome)) { const a = [1, 3, 5].map(i => parseInt(tinta.slice(i, i + 2), 16)), b = [1, 3, 5].map(i => parseInt(fondo.slice(i, i + 2), 16)); RIF_TINTE.set(nome, 'rgb(' + a.map((v, i) => Math.round(v * quanto + b[i] * (1 - quanto))).join(', ') + ')'); }
  return RIF_TINTE.get(nome);
}
alla('tema', () => RIF_TINTE.clear());
// la parte di contenuto che si vede, nelle misure proprie del contenuto
function rifVisibile(s, vista) {
  const inv = rifInversa(sottofondoMatrice(s)), rq = rqDaPunti(rqAngoli(vistaRiquadro(vista)).map(p => matPunto(inv, p)));
  const taglio = s.ritaglio ? rqDaPunti(s.ritaglio) : { x1: 0, y1: 0, x2: s.larghezza, y2: s.altezza };
  return { x1: Math.max(rq.x1, taglio.x1, 0), y1: Math.max(rq.y1, taglio.y1, 0), x2: Math.min(rq.x2, taglio.x2, s.larghezza), y2: Math.min(rq.y2, taglio.y2, s.altezza) };
}
function rifSegnaposto(c, s, vista, stato) {
  const punti = rifContorno(s).map(p => vistaSchermo(vista, p)), centro = punti.reduce((a, p) => [a[0] + p[0] / punti.length, a[1] + p[1] / punti.length], [0, 0]);
  c.strokeStyle = c.fillStyle = colore('--testo-2'); c.lineWidth = 1; c.setLineDash([6, 4]); c.globalAlpha = 1;
  c.beginPath(); punti.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.stroke();
  c.font = '12px "Space Grotesk", system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText(s.nome + ': ' + stato, centro[0], centro[1]);
}
// rifDisegna(c, s, { vista }, opz): rende un sottofondo. opz serve a SFZ: opacità piena, risoluzione e tasselli suoi.
function rifDisegna(c, s, { vista, lavoro }, opz = {}) {
  const cont = rifContenuto(s), chiave = rifChiave(s);
  if (!cont) { rifPrepara(chiave, s.pagina); return void rifSegnaposto(c, s, vista, 'in lettura'); }
  if (cont.stato !== 'pronto' || cont.genere !== s.genere) return void rifSegnaposto(c, s, vista, cont.stato === 'manca' ? 'non trovato' : 'non si legge');
  if (s.genere === 'pdf' && !cont.pagina[s.pagina]) { rifPrepara(chiave, s.pagina); return void rifSegnaposto(c, s, vista, 'in lettura'); }
  const opacita = opz.opacita || s.opacita;
  if (s.ritaglio) { c.beginPath(); rifContorno(s).forEach((p, i) => { const [x, y] = vistaSchermo(vista, p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.clip(); }
  if (s.genere === 'disegno') {
    const visibile = vistaRiquadro(vista), fondo = colore('--tavolo'), doc = (lavoro || W).doc;
    for (const v of rifPrimitive(doc, s)) {
      if (!rqSiToccano(v.rq, visibile)) continue;
      traccia(c, v.prim, vista, { colore: rifMescola(inchiostro(v.colore), fondo, opacita), largo: statoAcceso('penne') ? Math.max(1, v.penna / 1000 * doc.scala * vista.zoom) : 1, tratto: TRATTI[v.tipoLinea] });
    }
    return { nitida: true };
  }
  const [x, y] = vistaSchermo(vista, s.pos), k = s.scala * vista.zoom;
  c.translate(x, y); c.rotate(-s.angolo * Math.PI / 180);
  c.globalAlpha = opacita;
  if (s.genere === 'immagine') { c.drawImage(RIF.figure.get(chiave), 0, -s.altezza * k, s.larghezza * k, s.altezza * k); return { nitida: true }; }
  const esito = rifDisegnaPdf(c, s, cont, k, opz.puntiSchermo || AREA.dpr, rifVisibile(s, vista), opz.tasselli);
  if (esito && esito.zona && !opz.tasselli) rifChiediDettaglio(chiave, s.pagina, esito);
  return esito;
}
for (const genere of GENERI_SOTTOFONDO) resaSottofondo({ genere, disegna: rifDisegna });

// Sopra il disegno: la cornice del sottofondo scelto nel pannello e il segno dell'aggancio a un suo punto.
sovrapposizione((c, { vista, schermo, colore: ruolo, lavoro }) => {
  const s = lavoro.doc.sottofondi.find(v => v.id === lavoro.sottofondoScelto);
  if (s && s.visibile) {
    c.strokeStyle = ruolo('--evidenza'); c.lineWidth = 1.5; c.setLineDash(s.bloccato ? [2, 4] : [8, 4]);
    c.beginPath(); rifContorno(s).forEach((p, i) => { const [x, y] = schermo(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.stroke();
  }
  if (RIF.aggancio) { const [x, y] = schermo(RIF.aggancio); c.setLineDash([]); c.strokeStyle = ruolo('--evidenza'); c.lineWidth = 2; c.strokeRect(Math.round(x) - 6.5, Math.round(y) - 6.5, 13, 13); }
}, 40);

// Aggancio ai punti notevoli di un disegno collegato e ai vertici dei tracciati di un PDF: vale mentre un comando chiede un punto,
// con AGGANCIO acceso. Viene dopo gli agganci agli oggetti del disegno (che fermano la fila prima) e vince su SNAP e ORTO.
aggiustaPunto((p, { vista, lavoro }) => {
  RIF.aggancio = null;
  const attiva = lavoro.sessione.attiva();
  if (!attiva || !['punto', 'distanza', 'angolo'].includes(attiva.richiesta.tipo) || !statoAcceso('aggancio') || !lavoro.doc.sottofondi.length) return p;
  const q = rifPuntoVicino(lavoro.doc, p, RIF_PRESA / vista.zoom);
  if (!q) return p;
  RIF.aggancio = q;
  return { p: q, fermo: true };
}, 45);

// ---------- l'immagine di una zona, per SFZ e per l'assistente ----------
// RIF_GANCI.immagine(lavoro, s, zona, lato, conDisegno) -> { immagine, tipo, largo, alto, da, a, pixelPerMetro, nitida }
// Un punto dell'immagine a (px, py) pixel dall'angolo in alto a sinistra sta nel disegno in x = da[0] + px / pixelPerMetro, y = a[1] - py / pixelPerMetro.
RIF_GANCI.immagine = (lavoro, s, zona, lato, conDisegno) => {
  const metri = [zona.x2 - zona.x1, zona.y2 - zona.y1], ppm = lato / Math.max(...metri), tela = document.createElement('canvas'), c = tela.getContext('2d');
  tela.width = Math.max(1, Math.round(metri[0] * ppm)); tela.height = Math.max(1, Math.round(metri[1] * ppm));
  const vista = { cx: (zona.x1 + zona.x2) / 2, cy: (zona.y1 + zona.y2) / 2, zoom: ppm, largo: tela.width, alto: tela.height }, nome = s.id + '/' + [zona.x1, zona.y1, zona.x2, zona.y2, lato].map(n => n.toFixed(4)).join('/');
  c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, tela.width, tela.height);
  c.save();
  const pronti = RIF.zone.get(nome), esito = rifDisegna(c, s, { vista, lavoro }, { opacita: 1, puntiSchermo: 1, tasselli: pronti ? [pronti] : [] }) || { nitida: false };
  c.restore();
  if (esito.zona && !RIF.zone.has(nome + '/in corso')) {
    // la zona si rifà alla risoluzione giusta: la prossima chiamata uguale la trova pronta
    RIF.zone.set(nome + '/in corso', true); inCorso++;
    rifRendi(rifChiave(s), s.pagina, esito.zona, rifEntroIlTetto(esito.zona, esito.voluto)).then(fatto => {
      RIF.zone.set(nome, { ...fatto, chiesto: esito.voluto });
      for (const vecchia of [...RIF.zone.keys()].filter(v => !v.endsWith('/in corso')).slice(0, -4)) RIF.zone.delete(vecchia);
    }, () => {}).then(() => { RIF.zone.delete(nome + '/in corso'); inCorso--; });
  }
  if (conDisegno) { const doc = lavoro.registro.proposta ? lavoro.registro.proposta.doc : lavoro.doc, visibile = vistaRiquadro(vista); c.globalAlpha = 1; for (const o of doc.oggetti) { const l = docLucido(doc, o.lucido); if (l && l.visibile && rqSiToccano(oggettoIngombro(doc, o), visibile)) tracciaOggetto(c, doc, o, vista); } }
  return { immagine: tela.toDataURL('image/jpeg', 0.85), tipo: 'image/jpeg', largo: tela.width, alto: tela.height, da: [zona.x1, zona.y1], a: [zona.x2, zona.y2], pixelPerMetro: ppm, nitida: !!esito.nitida };
};
// rifImmagineZona({ sottofondo, da, a, lato, disegno }) -> promessa dell'esito di SFZ, già nitido: aspetta che la zona sia pronta.
// È la via comoda per l'assistente: guarda il disegno com'è nella proposta in attesa, se c'è. Se il comando non riesce la promessa
// dà l'esito con ok falso.
async function rifImmagineZona(argomenti) {
  for (let giro = 0; ; giro++) {
    const esito = comandoEsegui(W, 'sottofondo-immagine', argomenti, { fonte: 'codice', proposta: W.registro.proposta || null });
    if (giro >= 40 || (esito.ok && esito.esito.nitida) || (!esito.ok && esito.codice !== 'non-pronto')) return esito;
    await new Promise(ok => setTimeout(ok, 150));
  }
}
// rifAllegatoPronto({ nome, tipo, dati }) -> promessa dell'id di un allegato nuovo, già letto: dopo, SF con quell'id riesce al primo colpo.
// Risponde null se l'archivio non lo accetta o se il contenuto non si legge.
async function rifAllegatoPronto({ nome, tipo, dati }) {
  const id = await allegatoMetti({ disegno: W.doc.id, nome, tipo, dati });
  if (!id) return null;
  const c = await rifPrepara(id);
  if (c.stato !== 'pronto') { await allegatoTogli(id); RIF_CONTENUTI.delete(id); return null; }
  await rifAllegatiAggiorna();
  return id;
}

// ---------- mettere un file sotto il disegno ----------
RIF_GANCI.prepara = (chiave, pagina, opz) => { rifPrepara(chiave, pagina || 1, opz); };
RIF_GANCI.allegati = () => RIF.allegati;
RIF_GANCI.disegni = () => INDICE.filter(v => !W || v.id !== W.doc.id).map(v => ({ id: v.id, nome: v.nome }));
RIF_GANCI.scegli = cosa => rifScegli(cosa);
RIF_GANCI.ricarica = (chiave, idSottofondo) => { rifRileggi(chiave).then(() => { if (W && W.doc.sottofondi.some(s => s.id === idSottofondo)) comandoEsegui(W, 'sottofondo-ricarica', { sottofondo: idSottofondo, rileggi: false }, { fonte: 'codice' }); }); };
async function rifAllegatiAggiorna() { if (W) { RIF.allegati = (await allegatiDi(W.doc.id)).map(a => ({ id: a.id, nome: a.nome, tipo: a.tipo, peso: a.peso })); } }

const rifGenereDiFile = (nome, tipo) => /^image\/(png|jpeg|webp|gif|bmp|svg\+xml)$/.test(tipo) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nome) ? 'immagine' : tipo === 'application/pdf' || /\.pdf$/i.test(nome) ? 'pdf'
  : convertitoreDi(nome) && convertitoreDi(nome).leggi && convertitoreDi(nome).nome !== 'lucidopacco' ? 'disegno' : null;
const rifTipoDiFile = (nome, tipo) => tipo || ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', pdf: 'application/pdf' })[(/\.([a-z0-9]+)$/i.exec(nome) || [0, ''])[1].toLowerCase()] || 'application/octet-stream';
const rifPuoScrivere = () => {
  if (!W || document.body.dataset.vista !== 'lavoro') return false;
  const perche = W.lettura ? 'Da tablet e telefono i sottofondi li mette l\'assistente' : W.registro.proposta ? 'C\'è una proposta in attesa: prima va accettata o rifiutata' : '';
  if (perche) avviso(perche, { durata: 5 });
  return !perche;
};
// rifMettiFile(file, { punto, ricollega }): il file diventa un allegato dell'archivio e poi un sottofondo, centrato sul punto dato o
// sulla vista. Con ricollega (id di un sottofondo) prende il posto del contenuto che mancava.
async function rifMettiFile(file, { punto = null, ricollega = null } = {}) {
  if (!rifPuoScrivere()) return null;
  const nome = file.name || 'Incollata alle ' + ora() + '.png', tipo = rifTipoDiFile(nome, file.type), genere = rifGenereDiFile(nome, tipo), lavoro = W;
  if (!genere) return void avviso('Formato non riconosciuto: ' + nome, { durata: 6 });
  inCorso++;
  try {
    const id = await allegatoMetti({ disegno: lavoro.doc.id, nome, tipo, dati: file });
    if (!id) return void avviso('L\'archivio non ha accettato il file', { durata: 6 });
    const c = await rifPrepara(id);
    if (lavoro !== W) return null;
    if (c.stato !== 'pronto') { await allegatoTogli(id); RIF_CONTENUTI.delete(id); return void avviso(c.messaggio || 'Questo file non si legge', { durata: 6 }); }
    await rifAllegatiAggiorna();
    if (ricollega) return faiComando('sottofondo-imposta', { sottofondo: ricollega, allegato: id }).ok ? id : null;
    const doc = W.doc, misure = c.genere === 'immagine' ? rifMisureImmagine(c.largoPx, c.altoPx, doc.scala) : c.genere === 'pdf' ? rifMisurePdf(c.pagina[1].largoPt, c.pagina[1].altoPt, c.pagina[1].scala ? c.pagina[1].scala.scala : doc.scala) : null;
    const centro = punto || [W.vista.cx, W.vista.cy];
    const esito = faiComando('sottofondo', { allegato: id, ...(misure ? { pos: [centro[0] - misure.larghezza / 2, centro[1] - misure.altezza / 2] } : {}) });
    if (!esito.ok) return null;
    rifScegliSottofondo(esito.esito.sottofondo, true);
    const s = W.doc.sottofondi.find(v => v.id === esito.esito.sottofondo), rq = rifIngombro(s), vista = vistaRiquadro(W.vista), lato = Math.max(rq.x2 - rq.x1, rq.y2 - rq.y1) * W.vista.zoom;
    if (!rqContiene(vista, rq) || lato < Math.min(W.vista.largo, W.vista.alto) / 4) faiComando('sottofondo-inquadra', { sottofondo: s.id });
    if (c.genere === 'pdf' && c.pagine > 1) W.sessione.scrivi('nota', 'Il PDF ha ' + c.pagine + ' pagine: è stata messa la prima, le altre si scelgono dal pannello Sottofondi');
    for (const nota of c.avvisi || []) W.sessione.scrivi('nota', nota);
    if (c.genere === 'disegno') avviso('Riferimento messo: ' + s.nome);
    else avviso('Sottofondo messo: verifica la scala', { azione: { testo: 'Scala', fai: () => { rifScegliSottofondo(s.id, true); avviaComando('sottofondo-scala', 'pannello'); } } });
    return id;
  } finally { inCorso--; }
}
// rifScegli('file' | 'disegno', idDaRicollegare): il campo di scelta del file, o la finestra con i disegni dell'archivio
function rifScegli(cosa, ricollega = null) {
  if (!rifPuoScrivere()) return;
  if (cosa === 'disegno') {
    const altri = RIF_GANCI.disegni();
    const f = finestra('Collega un disegno', el('h2', { testo: 'Collega un disegno' }),
      altri.length ? el('ul.elenco.sotto-disegni', {}, altri.map(d => el('li', {}, el('button.apri', { type: 'button', 'data-disegno': d.id, onclick: async () => {
        f.close();
        inCorso++;
        try { await rifPrepara(d.id, 1, { daCapo: true }); const esito = faiComando('sottofondo', { disegno: d.id }); if (esito.ok) { rifScegliSottofondo(esito.esito.sottofondo, true); avviso('Riferimento messo: ' + d.nome); } } finally { inCorso--; }
      } }, el('b', { testo: d.nome })))))
        : el('p', { testo: 'In archivio non ci sono altri disegni.' }),
      el('div.azioni', {}, el('button.btn', { type: 'button', testo: 'Chiudi', onclick: () => f.close() })));
    return;
  }
  const vecchio = document.getElementById('scelta-sottofondo');
  if (vecchio) vecchio.remove();
  const scelta = el('input', { type: 'file', id: 'scelta-sottofondo', hidden: true, accept: ['image/png', 'image/jpeg', 'image/webp', '.pdf', ...estensioniLeggibili().filter(e => e !== '.lucidopacco')].join(','),
    onchange: () => { scelta.remove(); if (scelta.files[0]) rifMettiFile(scelta.files[0], { ricollega }); } });
  document.body.append(scelta);
  scelta.click();
}
// trascinare un file sul disegno, incollare un'immagine dagli appunti
addEventListener('dragover', e => { if (W && document.body.dataset.vista === 'lavoro' && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
addEventListener('drop', e => {
  if (!W || document.body.dataset.vista !== 'lavoro' || !e.dataTransfer || !e.dataTransfer.files.length) return;
  e.preventDefault();
  const sulDisegno = AREA.sopra && e.target === AREA.sopra, punto = sulDisegno ? vistaMondo(W.vista, posto(e)) : null;
  (async () => { for (const file of [...e.dataTransfer.files]) await rifMettiFile(file, { punto }); })();
});
addEventListener('paste', e => {
  if (!W || document.body.dataset.vista !== 'lavoro' || document.querySelector('dialog[open]') || !e.clipboardData) return;
  const figura = [...e.clipboardData.files].find(f => /^image\//.test(f.type));
  if (figura) { e.preventDefault(); rifMettiFile(figura); }
});

// ---------- disegni collegati che cambiano ----------
function rifRileggi(chiave) { return rifPrepara(chiave, 1, { daCapo: true }); }
// quando l'elenco dei disegni cambia (un salvataggio, anche da un'altra scheda; un'eliminazione) i riferimenti vivi si rileggono
alla('indice', () => {
  if (!W) return;
  for (const c of [...RIF_CONTENUTI.values()]) {
    if (c.genere !== 'disegno' || c.vivo === false || RIF.letture.has(c.chiave + '/1')) continue;
    const voce = INDICE.find(v => v.id === c.chiave);
    if (!voce && c.stato === 'pronto' && c.vivo) { rifContenutoMetti(c.chiave, { ...c, stato: 'manca' }); ridisegna(); pannelliAggiorna('sottofondi'); }
    else if (voce && (c.stato === 'manca' || (c.vivo && voce.modificato !== c.modificato))) rifRileggi(c.chiave);
  }
});
alla('aperto', () => {
  RIF.aggancio = null; RIF.allegati = [];
  for (const s of W.doc.sottofondi) rifPrepara(rifChiave(s), s.pagina);
  rifAllegatiAggiorna();
});

// ---------- allegati che non servono più ----------
// Una volta per sessione, a lavoro avviato: si tolgono gli allegati dei disegni eliminati che nessun altro disegno usa (rifAllegatiInutili).
// Se anche un solo disegno non si legge non si toglie nulla: non si può sapere che cosa usa.
async function rifPulisci() {
  try {
    const tutti = await magazzinoTutti();
    if (tutti.esito !== 'ok' || tutti.illeggibili.length) return 0;
    const allegati = await deposito().tutti('allegati'), voci = [];   // l'elenco di tutti gli allegati: il magazzino non ha ancora una funzione per chiederlo
    for (const a of allegati) {
      let usa = [];
      if (/\.(lucido|json)$/i.test(a.nome || '')) { try { usa = (JSON.parse(new TextDecoder().decode(await rifByte(a.dati))).sottofondi || []).map(s => s.allegato).filter(Boolean); } catch (e) { /* non è un disegno */ } }
      voci.push({ id: a.id, disegno: a.disegno, creato: a.creato, usa });
    }
    const via = rifAllegatiInutili(voci, [...tutti.disegni, ...(W ? [W.doc] : [])], Date.now());
    for (const id of via) await allegatoTogli(id);
    return via.length;
  } catch (e) { return 0; }
}
setTimeout(() => { if (typeof requestIdleCallback === 'function') requestIdleCallback(() => rifPulisci()); else rifPulisci(); }, 20000);

// ---------- pannello Sottofondi ----------
function rifScegliSottofondo(id, sempre = false) {
  W.sottofondoScelto = !sempre && W.sottofondoScelto === id ? null : id;
  ridisegnaSopra(); pannelliAggiorna('sottofondi');
}
// un comando guidato sul sottofondo di quella riga
const rifAvvia = (s, nome) => { rifScegliSottofondo(s.id, true); avviaComando(nome, 'pannello'); };
const rifImposta = (s, campi) => faiComando('sottofondo-imposta', { sottofondo: s.id, ...campi });
async function rifCambiaPagina(s, numero) {
  inCorso++;
  try { await rifPrepara(rifChiave(s), numero); rifImposta(s, { pagina: numero }); } finally { inCorso--; }
}
function rifMenuDi(s, pulsante) {
  const libero = !s.bloccato, c = rifContenuto(s), pronto = !!c && c.stato === 'pronto';
  menuApri(pulsante, [
    { titolo: 'Scala con due punti', comando: 'sottofondo-scala', tasti: 'SFS', spenta: !libero || !pronto, fai: () => rifAvvia(s, 'sottofondo-scala') },
    { titolo: 'Allinea con due coppie di punti', comando: 'sottofondo-allinea', tasti: 'SFA', spenta: !libero || !pronto, fai: () => rifAvvia(s, 'sottofondo-allinea') },
    { titolo: 'Sposta', comando: 'sottofondo-sposta', tasti: 'SFM', spenta: !libero, fai: () => rifAvvia(s, 'sottofondo-sposta') },
    { titolo: 'Ruota', comando: 'sottofondo-ruota', tasti: 'SFR', spenta: !libero, fai: () => rifAvvia(s, 'sottofondo-ruota') },
    { titolo: 'Ritaglia', comando: 'sottofondo-ritaglia', tasti: 'SFT', spenta: !libero, fai: () => rifAvvia(s, 'sottofondo-ritaglia') },
    ...(s.ritaglio ? [{ titolo: 'Togli il ritaglio', spenta: !libero, fai: () => faiComando('sottofondo-ritaglia', { sottofondo: s.id, togli: true }) }] : []),
    { separatore: true },
    { titolo: 'Porta sopra', fai: () => rifImposta(s, { ordine: 'sopra' }) },
    { titolo: 'Porta sotto', fai: () => rifImposta(s, { ordine: 'sotto' }) },
    { titolo: 'Inquadra', comando: 'sottofondo-inquadra', tasti: 'SFQ', fai: () => faiComando('sottofondo-inquadra', { sottofondo: s.id }) },
    { separatore: true },
    ...(s.genere === 'pdf' ? [{ titolo: 'Estrai i vettori', comando: 'sottofondo-vettori', tasti: 'SFV', spenta: !pronto, fai: async () => { inCorso++; try { await rifPrepara(rifChiave(s), s.pagina, { vettori: true }); } finally { inCorso--; } rifAvvia(s, 'sottofondo-vettori'); } }] : []),
    ...(s.genere === 'disegno' ? [{ titolo: 'Ricarica', comando: 'sottofondo-ricarica', tasti: 'SFC', spenta: !s.disegno, fai: () => faiComando('sottofondo-ricarica', { sottofondo: s.id }) },
      { titolo: 'Unisci nel disegno', comando: 'sottofondo-unisci', tasti: 'SFU', spenta: !pronto, fai: () => rifAvvia(s, 'sottofondo-unisci') }] : []),
    ...(s.allegato ? [{ titolo: 'Collega un altro file', fai: () => rifScegli('file', s.id) }] : []),
    { titolo: 'Togli', comando: 'sottofondo-togli', tasti: 'SFX', fai: () => faiComando('sottofondo-togli', { sottofondo: s.id }) }
  ]);
}
const RIF_GENERI = { immagine: 'Immagine', pdf: 'PDF', disegno: 'Disegno collegato' };
function rifPannello() {
  const doc = W.doc;
  if (!doc.sottofondi.length) return el('p.pannello-nota', { testo: 'Nessun sottofondo. Trascina sul disegno un\'immagine o un PDF, oppure usa il più.' });
  // in alto quello che sta sopra agli altri
  return [...doc.sottofondi].reverse().flatMap(s => {
    const scelto = W.sottofondoScelto === s.id, c = rifContenuto(s), stato = !c ? 'in lettura' : c.stato === 'manca' ? 'non trovato' : c.stato === 'guasto' ? 'non si legge' : '';
    const riga = el('div.sotto', { 'data-sottofondo': s.id, 'data-scelto': scelto ? 'si' : 'no', 'data-visibile': s.visibile ? 'si' : 'no', 'data-stato': stato ? 'no' : 'si' },
      el('button.nome', { type: 'button', id: 'sottofondo-' + s.id, testo: s.nome, title: RIF_GENERI[s.genere] + (stato ? ', ' + stato : '') + ': tocca per sceglierlo', 'aria-pressed': String(scelto), 'aria-label': s.nome + ', ' + RIF_GENERI[s.genere] + (stato ? ', ' + stato : ''), onclick: () => rifScegliSottofondo(s.id) }),
      el('button.bl', { type: 'button', id: 'sottofondo-visibile-' + s.id, 'aria-pressed': String(s.visibile), 'aria-label': s.nome + ' visibile', title: s.visibile ? 'Visibile: tocca per nascondere' : 'Nascosto: tocca per mostrare', onclick: () => rifImposta(s, { visibile: !s.visibile }) }, icona('occhio')),
      el('button.bl', { type: 'button', id: 'sottofondo-bloccato-' + s.id, 'aria-pressed': String(s.bloccato), 'aria-label': s.nome + ' bloccato', title: s.bloccato ? 'Bloccato: tocca per sbloccare' : 'Libero: tocca per bloccare', onclick: () => rifImposta(s, { bloccato: !s.bloccato }) }, icona('lucchetto')),
      el('button.bl', { type: 'button', id: 'sottofondo-altro-' + s.id, 'aria-label': 'Altre azioni su ' + s.nome, title: 'Scala, allinea, ritaglia, togli', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: e => rifMenuDi(s, e.currentTarget) }, icona('altro')));
    if (!scelto) return [riga];
    const avvisi = s.genere === 'disegno' && c && c.stato === 'pronto' ? rifAppiattito(doc, s).avvisi : [];
    const misure = RIF_GENERI[s.genere] + ', ' + misura(s.larghezza * s.scala) + ' x ' + misura(s.altezza * s.scala) + ' m' + (s.angolo ? ', ruotato di ' + gradi(s.angolo) : '') + (s.ritaglio ? ', ritagliato' : '') + (stato ? ', ' + stato : '');
    const pagine = s.genere === 'pdf' && c && c.stato === 'pronto' && c.pagine > 1 && el('div.sotto-pagine', {},
      el('button.bl', { type: 'button', id: 'sottofondo-pagina-prima-' + s.id, 'aria-label': 'Pagina precedente', title: 'Pagina precedente', disabled: s.pagina <= 1, onclick: () => rifCambiaPagina(s, s.pagina - 1) }, icona('paginaprima')),
      el('span', { testo: 'Pagina ' + s.pagina + ' di ' + c.pagine }),
      el('button.bl', { type: 'button', id: 'sottofondo-pagina-dopo-' + s.id, 'aria-label': 'Pagina successiva', title: 'Pagina successiva', disabled: s.pagina >= c.pagine, onclick: () => rifCambiaPagina(s, s.pagina + 1) }, icona('paginadopo')));
    const lucidi = s.genere === 'disegno' && c && c.stato === 'pronto' && c.doc.lucidi.filter(l => c.doc.oggetti.some(o => o.lucido === l.id)).map(l => {
      const acceso = l.visibile && !(s.spenti || []).includes(l.nome);
      return el('div.sotto-lucido', { 'data-visibile': acceso ? 'si' : 'no' }, el('span.tinta', { stile: { background: inchiostro(l.colore) } }), el('span.nome', { testo: l.nome }),
        el('button.bl', { type: 'button', 'data-lucido-esterno': l.nome, 'aria-pressed': String(acceso), disabled: !l.visibile, 'aria-label': 'Lucido ' + l.nome + ' di ' + s.nome + ' visibile', title: !l.visibile ? 'Nascosto nel disegno di origine' : acceso ? 'Visibile: tocca per nascondere' : 'Nascosto: tocca per mostrare',
          onclick: () => rifImposta(s, { lucidoEsterno: l.nome, acceso: !acceso }) }, icona('occhio')));
    });
    return [riga, el('div.sotto-dettagli', {},
      el('p.pannello-nota', { testo: misure }),
      ...avvisi.map(testo => el('p.pannello-nota.sotto-avviso', { testo })),
      el('div.sotto-opacita', {}, el('label', { for: 'sottofondo-opacita-' + s.id, testo: 'Opacità' }),
        el('input', { type: 'range', id: 'sottofondo-opacita-' + s.id, min: '5', max: '100', step: '5', value: String(Math.round(s.opacita * 100)), onchange: e => rifImposta(s, { opacita: Number(e.target.value) }) }),
        el('span', { testo: Math.round(s.opacita * 100) + '%' })),
      pagine,
      el('div.sotto-azioni', {},
        el('button.bo', { type: 'button', id: 'sottofondo-scala-' + s.id, testo: 'Scala', title: 'Scala con due punti e una misura (SFS)', 'data-comando': 'sottofondo-scala', disabled: s.bloccato, onclick: () => rifAvvia(s, 'sottofondo-scala') }),
        el('button.bo', { type: 'button', id: 'sottofondo-allinea-' + s.id, testo: 'Allinea', title: 'Allinea con due coppie di punti (SFA)', 'data-comando': 'sottofondo-allinea', disabled: s.bloccato, onclick: () => rifAvvia(s, 'sottofondo-allinea') }),
        el('button.bo', { type: 'button', id: 'sottofondo-inquadra-' + s.id, testo: 'Inquadra', title: 'Porta la vista sul sottofondo (SFQ)', 'data-comando': 'sottofondo-inquadra', onclick: () => faiComando('sottofondo-inquadra', { sottofondo: s.id }) })),
      lucidi && lucidi.length ? el('div.sotto-lucidi', { role: 'group', 'aria-label': 'Lucidi di ' + s.nome }, lucidi) : false)];
  });
}
pannello({
  id: 'sottofondi', titolo: 'Sottofondi', ordine: 40, aiuto: 'sottofondi', ascolta: ['documento', 'aperto', 'sottofondi'],
  azioni: () => el('button.bq', { type: 'button', id: 'sottofondo-nuovo', 'aria-label': 'Aggiungi un sottofondo', title: 'Aggiungi un sottofondo (SF)', 'data-comando': 'sottofondo', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onclick: e => menuApri(e.currentTarget, [{ titolo: 'Immagine, PDF o file di disegno', fai: () => rifScegli('file') }, { titolo: 'Disegno dell\'archivio', fai: () => rifScegli('disegno') }]) }, icona('aggiungi')),
  disegna: rifPannello
});

// ---------- menu ----------
voceMenu({ menu: 'Inserisci', id: 'sottofondo-file', titolo: 'Immagine o PDF sotto il disegno', ordine: 60, fai: () => rifScegli('file') });
voceMenu({ menu: 'Inserisci', id: 'sottofondo-disegno', titolo: 'Disegno collegato', tasti: 'SF', ordine: 61, fai: () => rifScegli('disegno') });
voceMenu({ menu: 'Strumenti', comando: 'sottofondo-scala', ordine: 60 });
voceMenu({ menu: 'Strumenti', comando: 'sottofondo-allinea', ordine: 61 });
voceMenu({ menu: 'Strumenti', comando: 'sottofondo-vettori', ordine: 62 });
voceMenu({ menu: 'File', id: 'scarica-con-allegati', titolo: 'Scarica con allegati', ordine: 61, attiva: () => W.doc.sottofondi.length > 0, fai: () => scaricaDisegno('lucidopacco') });
