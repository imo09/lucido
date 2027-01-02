// ASSISTENTE, LA PAGINA: il pannello a destra (a tutto schermo su tablet e telefono), gli allegati, la sezione delle Impostazioni
// con la chiave, il comando ASSISTENTE. Il motore è in 38-assistente.js; qui non si decide nulla sul disegno: ogni modifica
// arriva come proposta del nucleo (23-transazioni.js) e si accetta o si rifiuta con le funzioni di 59-lavoro.js.

Object.assign(ICONE, {
  assInvia: 'M5 12h14M13 6l6 6-6 6',
  assFerma: 'M7 7h10v10H7z',
  assAllega: 'M20 11.5l-7.8 7.8a5 5 0 0 1-7-7L13 4.5a3.3 3.3 0 0 1 4.7 4.7l-7.7 7.7a1.7 1.7 0 0 1-2.4-2.4L14.5 7.5',
  assVoce: 'M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3',
  assChiudi: 'M6 6l12 12M18 6L6 18',
  assFatto: 'M5 12.5l4.5 4.5L19 7.5'
});

// ---------- stato del pannello ----------
// assVoci: ciò che si vede nel filo della conversazione, dall'alto in basso.
//   { tipo: 'io', testo, allegati: [nomi] }      { tipo: 'detto', testo }      { tipo: 'comando', testo, esito, errore, lettura }
//   { tipo: 'proposta', riassunto, stato: 'attesa' | 'accettata' | 'rifiutata', quando, proposta }      { tipo: 'errore' | 'nota', testo }
let assAperto = false;
let assConv = null;        // la conversazione con il servizio, per il disegno aperto (38-assistente.js)
let assVoci = [];
let assBozza = [];         // gli allegati pronti per la prossima richiesta
let assLavora = null;      // l'AbortController della richiesta in corso, o null
let assRadice = null;      // il contenuto del pannello: si costruisce una volta e si aggiorna da sé
let assAscolto = null;     // la dettatura in corso, o null

const assConvDi = () => (assConv && assConv.lavoro === W ? assConv : (assConv = assConversazione(W)));

// ---------- il pannello ----------
const ASS_LETTURE_NOMI = { leggi_riassunto: 'Legge il riassunto del disegno', leggi_lucidi: 'Legge i lucidi', leggi_oggetti: 'Legge gli oggetti', leggi_misura: 'Misura', guarda: 'Guarda il disegno',
  proposta_verifiche: 'Annota le verifiche', cerca_strumenti: 'Cerca altri comandi', allegato_sotto: 'Mette un allegato sotto il disegno' };

function assPannello() {
  if (!assRadice) assRadice = assCostruisci();
  requestAnimationFrame(assDisegna);
  return assRadice;
}
function assCostruisci() {
  const testo = el('textarea', { id: 'ass-testo', rows: '1', 'aria-label': 'Richiesta per l\'assistente', placeholder: 'Scrivi la richiesta', autocapitalize: 'sentences',
    onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); assInviaModulo(); } else if (tastiDi(e) === 'F4') { e.preventDefault(); assChiudiPannello(); } },
    oninput: () => { testo.style.height = 'auto'; testo.style.height = Math.min(120, testo.scrollHeight + 2) + 'px'; },
    onpaste: e => { const file = [...(e.clipboardData ? e.clipboardData.files : [])]; if (file.length) { e.preventDefault(); assAccogli(file); } } });
  const scelta = el('input', { type: 'file', 'data-scelta': 'ass-allegati', accept: 'image/*,application/pdf', multiple: true, hidden: true, onchange: () => { assAccogli([...scelta.files]); scelta.value = ''; } });
  const Voce = window.SpeechRecognition || window.webkitSpeechRecognition;
  const radice = el('div.ass', { ondragover: e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); radice.dataset.sopra = '1'; } },
    ondragleave: () => { delete radice.dataset.sopra; }, ondrop: e => { delete radice.dataset.sopra; const file = [...(e.dataTransfer ? e.dataTransfer.files : [])]; if (file.length) { e.preventDefault(); assAccogli(file); } } },
    el('div.ass-testa', {}, el('span.ass-targa', { id: 'ass-targa' }), el('span.cresce'), el('button.bo', { type: 'button', id: 'ass-nuova', testo: 'Nuova conversazione', onclick: assNuova })),
    el('div.ass-filo', { id: 'ass-filo', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversazione con l\'assistente', tabindex: '0' }),
    el('form.ass-form', { id: 'ass-form', onsubmit: e => { e.preventDefault(); assInviaModulo(); } },
      el('ul.ass-allegati', { id: 'ass-allegati', 'aria-label': 'Allegati pronti' }),
      el('div.ass-riga', {}, testo, scelta,
        el('button.bq', { type: 'button', id: 'ass-allega', 'aria-label': 'Allega un\'immagine o un PDF', title: 'Allega un\'immagine o un PDF', onclick: () => scelta.click() }, icona('assAllega')),
        Voce && el('button.bq', { type: 'button', id: 'ass-detta', 'aria-label': 'Detta', title: 'Detta', 'aria-pressed': 'false', onclick: () => assDetta(Voce) }, icona('assVoce')),
        el('button.bp.piena', { type: 'submit', id: 'ass-invia', 'aria-label': 'Invia', title: 'Invia' }, icona('assInvia')),
        el('button.bp', { type: 'button', id: 'ass-ferma', 'aria-label': 'Ferma', title: 'Ferma la richiesta', hidden: true, onclick: () => { if (assLavora) assLavora.abort(); } }, icona('assFerma')))));
  return radice;
}

// assDisegna(): rifà il filo e lo stato dei pulsanti da assVoci. Costa poco: si chiama a ogni novità.
function assDisegna() {
  if (!assRadice || !W) return;
  const attivo = assAttivo(), p = W.registro.proposta, filo = assRadice.querySelector('#ass-filo'), inFondo = filo.scrollHeight - filo.scrollTop - filo.clientHeight < 40;
  assRadice.querySelector('#ass-targa').textContent = !attivo ? 'Spento' : assLavora ? 'Al lavoro' : p ? 'Proposta in attesa' : 'Pronto';
  assRadice.querySelector('#ass-nuova').hidden = !assVoci.length || !!assLavora;
  assRadice.querySelector('#ass-form').hidden = !attivo;
  assRadice.querySelector('#ass-invia').hidden = !!assLavora;
  assRadice.querySelector('#ass-ferma').hidden = !assLavora;
  assRadice.querySelector('#ass-allega').disabled = !!assLavora;
  assRadice.querySelector('#ass-allegati').replaceChildren(...assBozza.map((a, i) => el('li', {}, el('span', { testo: a.nome || (a.genere === 'pdf' ? 'documento.pdf' : 'immagine') }),
    el('button.bo', { type: 'button', 'aria-label': 'Togli ' + (a.nome || 'allegato'), testo: 'Togli', onclick: () => { assBozza.splice(i, 1); assDisegna(); } }))));
  const benvenuto = !attivo ? [el('div.ass-carta.ass-spento', { id: 'ass-spento' }, el('h3', { testo: 'L\'assistente è spento' }),
    el('p', { testo: 'È facoltativo. Per usarlo serve una chiave tua: si salva nelle Impostazioni, dall\'ingranaggio in alto a destra, alla sezione Assistente. Lì ci sono i passi, uno per uno.' }))]
    : assVoci.length ? [] : [el('p.ass-nota', { id: 'ass-invito', testo: W.lettura ? 'Scrivi o detta che cosa cambiare: preparo una proposta, e decidi tu se accettarla.'
      : 'Chiedi una misura, un conteggio o una modifica. Puoi allegare uno schizzo, una foto con le misure o un PDF da ricalcare. Le modifiche arrivano come proposta: decidi tu.' })];
  filo.replaceChildren(...benvenuto, ...assVoci.map(assVoce));
  if (inFondo) filo.scrollTop = filo.scrollHeight;
}
// porta il filo in fondo: dopo una risposta, e quando l'anteprima della proposta ha preso la sua altezza
function assInFondo() { const filo = assRadice && assRadice.querySelector('#ass-filo'); if (filo) filo.scrollTop = filo.scrollHeight; }
function assVoce(v) {
  if (v.tipo === 'io') return el('div.ass-io', {}, el('p', { testo: v.testo || 'Allegati' }), v.allegati.length > 0 && el('p.ass-nota', { testo: 'Con ' + conta(v.allegati.length, 'allegato', 'allegati') + ': ' + v.allegati.join(', ') }));
  if (v.tipo === 'detto') return el('p.ass-detto', { testo: v.testo });
  if (v.tipo === 'comando') return el('p.ass-comando' + (v.errore ? '.no' : ''), {}, icona(v.errore ? 'assChiudi' : 'assFatto'),
    el('span', {}, el('b', { testo: v.lettura && ASS_LETTURE_NOMI[v.nome] ? ASS_LETTURE_NOMI[v.nome] : v.testo }), (v.errore || v.esito) && el('i', { testo: v.errore || v.esito })));
  if (v.tipo === 'proposta') return assCarta(v);
  return el('p.ass-' + v.tipo, { role: v.tipo === 'errore' ? 'alert' : false, testo: v.testo });
}
// la carta della proposta: che cosa aggiunge, che cosa toglie, le verifiche; Accetta e Rifiuta finché è in attesa
function assCarta(v) {
  const r = v.riassunto, riga = (classe, nome, testo) => testo && el('p', {}, el('b.' + classe, { testo: nome + ' ' }), testo);
  return el('section.ass-carta', { 'aria-label': 'Proposta' },
    el('h3', { testo: 'Proposta, ' + conta(r.operazioni, 'operazione', 'operazioni') }),
    v.stato === 'attesa' && v.immagine && el('img.ass-anteprima', { src: v.immagine, alt: 'Anteprima della proposta: aggiunte tratteggiate, rimozioni evidenziate', onload: assInFondo }),
    riga('piu', 'Aggiunge', r.aggiunge), riga('meno', 'Toglie', r.toglie), riga('meno', 'Cambia', r.cambia), riga('piu', 'Inoltre', r.altro),
    r.verifiche.map(t => el('p.verifica', { testo: 'Verifica: ' + t })),
    v.stato === 'attesa' ? el('div.ass-scelta', {},
      el('button.bp.piena', { type: 'button', id: 'ass-accetta', testo: W.lettura ? 'Approva' : 'Accetta', disabled: !!assLavora, onclick: propostaAccetta }),
      el('button.bp', { type: 'button', id: 'ass-rifiuta', testo: 'Rifiuta', disabled: !!assLavora, onclick: propostaRifiuta }))
      : el('p.ass-esito', { testo: v.stato === 'accettata' ? 'Accettata alle ' + ora(v.quando) + '. Nel registro è un solo passo da annullare.' : 'Rifiutata. Nessuna modifica al disegno.' }));
}

// La proposta cambia fuori da qui (striscia sopra il disegno, tastiera): la carta segue ciò che dice il registro
alla('proposta', p => {
  if (!p || !W) return;
  let carta = assVoci.findLast(v => v.tipo === 'proposta' && v.proposta === p);
  const conv = assConvDi();
  if (p.stato === 'aperta') {
    if (p.fonte !== 'assistente' && !carta) return;
    if (!carta) assVoci.push(carta = { tipo: 'proposta', stato: 'attesa', proposta: p, riassunto: null, immagine: '' });
    carta.riassunto = assRiassuntoProposta(conv) || carta.riassunto;
    if (!assLavora) carta.immagine = assAnteprima();
  } else if (carta) {
    carta.stato = p.stato; carta.quando = Date.now();
    // un sottofondo proposto e rifiutato lascerebbe il suo allegato in archivio senza che nessuno lo usi
    if (p.stato === 'rifiutata') for (const s of conv.sotto.filter(s => s.proposta === p)) allegatoTogli(s.allegato);
    conv.sotto = conv.sotto.filter(s => s.proposta !== p);
    conv.verifiche = [];
  }
  if (assRadice) assDisegna();
});
alla('aperto', () => { if (assLavora) assLavora.abort(); assConv = null; assVoci = []; assBozza = []; assInnesta(); if (assRadice) assDisegna(); });
alla('modo', () => { if (assRadice) assDisegna(); });

function assNuova() {
  if (assLavora) return;
  assConv = null; assVoci = assVoci.filter(v => v.tipo === 'proposta' && v.stato === 'attesa');
  assDisegna(); notizia('assistente');
}

// ---------- aprire e chiudere ----------
// il pannello cambia la larghezza del disegno: la tela si rimisura, e il pulsante in barra dice se è aperto
function assAssesta() { if (AREA.tela) areaMisura(); if (W && document.getElementById('disegno-nome')) barraAggiorna(); }
function assApriPannello() {
  assAperto = true;
  document.body.dataset.ass = 'aperto';
  notizia('laterale', 'assistente');
  if (assRadice) assDisegna();
  assAssesta();
  const campo = document.getElementById('ass-testo');
  if (campo && assAttivo()) campo.focus();
}
function assChiudiPannello() {
  assAperto = false;
  delete document.body.dataset.ass;
  if (assAscolto) assAscolto.stop();
  const qui = document.activeElement, dentro = !!qui && !!assRadice && assRadice.contains(qui);
  notizia('laterale', 'assistente');
  assAssesta();
  if (!dentro) return;   // il cursore non resta in un campo che non si vede più: torna alla riga di comando, se c'è
  qui.blur();
  if (!W.lettura) document.getElementById('comando').focus();
}
const assApriChiudi = () => (assAperto ? assChiudiPannello() : assApriPannello());

// ---------- mandare una richiesta ----------
function assInviaModulo() {
  const campo = document.getElementById('ass-testo'), testo = campo.value;
  if (assLavora || (!testo.trim() && !assBozza.length)) return;
  campo.value = ''; campo.style.height = 'auto';
  assManda(testo).then(riuscita => { if (!riuscita && !campo.value) campo.value = testo; });
}
const assSoldi = spesa => (spesa < 0.005 ? 'meno di 0,01 $' : 'circa ' + numero(spesa, 2) + ' $');
// assManda(testo) -> promessa di vero se la richiesta è arrivata in fondo (anche con una risposta a metà), falso se non è partita o non ha avuto risposta
async function assManda(testo) {
  if (assLavora || !W) return false;
  if (!assAttivo()) { avviso(ASS_ERRORI.spento, { durata: 6 }); return false; }
  const conv = assConvDi(), allegati = assBozza;
  assBozza = [];
  const mia = { tipo: 'io', testo: testo.trim(), allegati: allegati.map(a => a.nome || 'allegato') };
  assVoci.push(mia); notizia('assistente');
  let viva = null, daDire = false, riuscita = true;
  const disegnaPoi = () => { if (daDire) return; daDire = true; requestAnimationFrame(() => { daDire = false; assDisegna(); }); };
  assLavora = new AbortController(); inCorso++;
  assDisegna();
  try {
    const esito = await assChiedi(conv, testo, allegati, { segnale: assLavora.signal, guarda: assGuarda, sottofondo: assSotto, zona: assZona,
      alPezzo: pezzo => { if (!viva) assVoci.push(viva = { tipo: 'detto', testo: '' }); viva.testo += pezzo; disegnaPoi(); },
      alComando: voce => { viva = null; assVoci.push({ tipo: 'comando', ...voce }); disegnaPoi(); } });
    if (esito.testo && !assVoci.some(v => v.tipo === 'detto' && v.testo.trim() === esito.testo)) assVoci.push({ tipo: 'detto', testo: esito.testo });   // una risposta arrivata tutta insieme
    if (esito.errore) assVoci.push({ tipo: 'errore', testo: esito.errore.message + (esito.proposta ? ' La proposta contiene ciò che era già pronto.' : '') });
    if (esito.fermo === 'giri') assVoci.push({ tipo: 'nota', testo: 'Mi sono fermato dopo ' + ASS_LIMITI.giri + ' passi, per non spendere senza controllo. Scrivi "continua" per andare avanti.' });
    if (esito.fermo === 'lunga') assVoci.push({ tipo: 'nota', testo: 'La risposta si è fermata a metà perché troppo lunga.' });
    assVoci.push({ tipo: 'nota', testo: conta(esito.giri, 'richiesta', 'richieste') + ' al servizio, ' + assSoldi(esito.spesa) + ' (stima)' });
  } catch (e) {
    riuscita = false;
    assVoci.splice(assVoci.indexOf(mia), 1);
    assBozza = [...allegati, ...assBozza];
    assVoci.push({ tipo: 'errore', testo: e && e.assistente ? e.message : 'Qualcosa non ha funzionato: riprova.' });
    if (!e || !e.assistente) setTimeout(() => { throw e; });   // un guasto nostro non si nasconde
  } finally {
    assLavora = null; inCorso--;
  }
  const carta = assVoci.findLast(v => v.tipo === 'proposta' && v.stato === 'attesa');
  if (carta && W.registro.proposta === carta.proposta) {   // la carta va in fondo, dopo ciò che l'assistente ha detto, con il riassunto finale
    assVoci.splice(assVoci.indexOf(carta), 1); assVoci.push(carta);
    carta.riassunto = assRiassuntoProposta(conv); carta.immagine = assAnteprima();
  }
  assDisegna(); assInFondo(); notizia('assistente');
  return riuscita;
}

// ---------- allegati: scelti, incollati o trascinati ----------
const assBase64 = blob => new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1)); l.onerror = () => no(l.error); l.readAsDataURL(blob); });
// Un'immagine parte rimpicciolita e ridisegnata in JPEG: pesa meno e perde luogo e data dello scatto
async function assRiduci(file) {
  const foto = await createImageBitmap(file, { imageOrientation: 'from-image' }), quota = Math.min(1, ASS_LIMITI.lato / Math.max(foto.width, foto.height));
  const tela = el('canvas', { width: Math.max(1, Math.round(foto.width * quota)), height: Math.max(1, Math.round(foto.height * quota)) }), penna = tela.getContext('2d');
  penna.fillStyle = 'white';   // la carta dietro un'immagine trasparente (il JPEG non ha trasparenza): è un dato dell'immagine, non un colore dell'interfaccia
  penna.fillRect(0, 0, tela.width, tela.height);
  penna.drawImage(foto, 0, 0, tela.width, tela.height);
  foto.close();
  const blob = await new Promise(ok => tela.toBlob(ok, 'image/jpeg', 0.85));
  if (!blob) throw new Error('immagine');
  return { genere: 'immagine', tipo: 'image/jpeg', nome: file.name || 'immagine incollata', dati: await assBase64(blob), largo: tela.width, alto: tela.height };
}
// assAccogli(file): aggiunge immagini e PDF agli allegati pronti; ciò che non va lo dice con un avviso
async function assAccogli(scelti) {
  let guaio = '';
  inCorso++;
  try {
    for (const file of scelti) {
      if (file.type === 'application/pdf') {
        if (file.size > ASS_LIMITI.pdf) guaio = 'Il PDF è troppo grande: al massimo 10 MB.';
        else if (assBozza.some(a => a.genere === 'pdf')) guaio = 'Un PDF per volta.';
        else try { assBozza.push({ genere: 'pdf', nome: file.name || 'documento.pdf', dati: await assBase64(file) }); } catch (e) { guaio = 'Questo PDF non si legge.'; }
      } else if (!/^image\//.test(file.type)) guaio = 'Si allegano immagini e PDF.';
      else if (assBozza.filter(a => a.genere === 'immagine').length >= ASS_LIMITI.immagini) guaio = 'Al massimo ' + ASS_LIMITI.immagini + ' immagini per volta.';
      else try { assBozza.push(await assRiduci(file)); } catch (e) { guaio = 'Questa immagine non si legge: prova con un JPEG o un PNG.'; }
    }
  } finally { inCorso--; }
  if (guaio) avviso(guaio, { durata: 6 });
  if (!assAperto) assApriPannello(); else assDisegna();
}

// ---------- guardare: una zona del disegno resa in immagine ----------
// assTela(zona, lato) -> { tela, zona, zoom }: il disegno vero, con la proposta in attesa evidenziata come sul tavolo
// (aggiunte tratteggiate nel colore della proposta, rimozioni nel colore della rimozione).
function assTela(zona, lato = 1024) {
  const p = W.registro.proposta, doc = W.doc, diff = p ? p.differenze() : null;
  let rq = zona;
  if (!rq) { rq = docIngombro(doc); if (p) { const dopo = docIngombro(p.doc); if (!rqEVuoto(dopo)) rq = rqEVuoto(rq) ? dopo : rqUnisci(rq, dopo); } }
  if (rqEVuoto(rq)) rq = { x1: 0, y1: 0, x2: 10, y2: 7 };
  if (!zona) rq = rqAllarga(rq, Math.max(rq.x2 - rq.x1, rq.y2 - rq.y1, 1) * 0.05);
  const largoM = Math.max(rq.x2 - rq.x1, 0.01), altoM = Math.max(rq.y2 - rq.y1, 0.01), zoom = lato / Math.max(largoM, altoM);
  const v = { cx: (rq.x1 + rq.x2) / 2, cy: (rq.y1 + rq.y2) / 2, zoom, largo: Math.max(32, Math.round(largoM * zoom)), alto: Math.max(32, Math.round(altoM * zoom)) };
  const tela = el('canvas', { width: v.largo, height: v.alto }), c = tela.getContext('2d');
  c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, v.largo, v.alto);
  const aiuti = { vista: v, schermo: q => vistaSchermo(v, q), colore, lavoro: W, cursore: null };
  const sotto = p ? p.doc : doc;   // i sottofondi messi dalla proposta si vedono già qui
  for (const s of sotto.sottofondi) { const l = docLucido(sotto, s.lucido), resa = RESE_SOTTOFONDO[s.genere]; if (s.visibile && l && l.visibile && resa) { c.save(); try { resa.disegna(c, s, aiuti); } catch (e) { /* un sottofondo che non si rende non ferma il resto */ } finally { c.restore(); } } }
  const via = new Set(diff ? [...diff.tolti, ...diff.cambiati.map(x => x.prima)].map(o => o.id) : []), visibile = vistaRiquadro(v);
  for (const o of indVicini(doc, visibile)) {
    const l = docLucido(doc, o.lucido);
    if (!l || !l.visibile || !rqSiToccano(oggettoIngombro(doc, o), visibile)) continue;
    tracciaOggetto(c, doc, o, v, via.has(o.id) ? { colore: colore('--rimozione'), largo: 2, tratto: [] } : null);
  }
  if (diff) for (const o of [...diff.aggiunti, ...diff.cambiati.map(x => x.dopo)]) tracciaOggetto(c, p.doc, o, v, { colore: colore('--proposta'), largo: 1.6, tratto: [5, 3] });
  c.setLineDash([]); c.globalAlpha = 1;
  return { tela, zona: rq, zoom };
}
const assPng = tela => tela.toDataURL('image/png');
// il gancio dello strumento "guarda" (38-assistente.js): l'immagine e, a parole, come leggerla
// Senza proposta l'immagine è quella del modulo dei formati (espImmagine: la stessa resa delle esportazioni in PNG);
// con una proposta in attesa serve assTela, che mette in evidenza ciò che la proposta aggiunge, toglie e cambia.
async function assGuarda(conv, zona) {
  const p = W.registro.proposta, dire = (largo, alto, rq, zoom) => `Immagine di ${largo} x ${alto} punti. Mostra la zona da ${scriviPunto([rq.x1, rq.y1])} (angolo in basso a sinistra) a ${scriviPunto([rq.x2, rq.y2])} (in alto a destra), in metri: 1 metro sono ${misura(zoom, 1)} punti.`;
  if (!p && !rqEVuoto(docIngombro(W.doc))) {
    const f = espImmagine(W.doc, { zona: zona || 'estensioni', largo: 1024 });
    return { immagine: f.dati, testo: dire(f.largo, f.alto, f.zona, f.pixelPerMetro) };
  }
  const { tela, zona: rq, zoom } = assTela(zona);
  return { immagine: assPng(tela).split(',')[1], testo: dire(tela.width, tela.height, rq, zoom) + (p ? ' Tratteggiato: ciò che la proposta aggiunge. Nel colore più acceso: ciò che toglie o cambia.' : '') };
}
// l'anteprima nella carta della proposta: serve su tablet e telefono, dove il pannello copre il disegno
function assAnteprima() {
  const p = W.registro.proposta;
  if (!p || !W.lettura) return '';
  const d = p.differenze();
  let rq = rqVuoto();
  for (const [doc, oggetti] of [[p.doc, [...d.aggiunti, ...d.cambiati.map(c => c.dopo)]], [W.doc, [...d.tolti, ...d.cambiati.map(c => c.prima)]]]) for (const o of oggetti) { const i = oggettoIngombro(doc, o); if (!rqEVuoto(i)) rq = rqUnisci(rq, i); }
  if (rqEVuoto(rq)) return '';
  try { return assPng(assTela(rqAllarga(rq, Math.max(rq.x2 - rq.x1, rq.y2 - rq.y1, 1) * 0.35), 640).tela); } catch (e) { return ''; }
}

// ---------- un allegato sotto il disegno (docs/contratti.md, C5 e H5) ----------
// Il gancio dello strumento "allegato_sotto": l'immagine o il PDF va negli allegati dell'archivio, già letto (rifAllegatoPronto, modulo
// dei sottofondi), e il sottofondo entra nella proposta con il comando SOTTOFONDO, come lo metterebbe chi usa l'app.
async function assSotto(conv, { allegato, larghezza, pos, lucido, opacita, pagina } = {}) {
  const a = conv.allegati[allegato - 1];
  if (!a) throw erroreUtente('l\'allegato ' + allegato + ' non esiste', 'argomento');
  if (a.genere === 'immagine' && !(larghezza > 0)) throw erroreUtente('"larghezza": per un\'immagine serve la larghezza reale in metri', 'argomento');
  if (larghezza !== undefined && !(larghezza > 0)) throw erroreUtente('"larghezza": serve un numero di metri maggiore di zero', 'argomento');
  if (pos !== undefined && !ePunto(pos)) throw erroreUtente('"pos": serve un punto [x, y]', 'argomento');
  if (lucido !== undefined && !docLucido(assDocVivo(conv), lucido)) throw erroreUtente('il lucido ' + lucido + ' non esiste', 'argomento');
  const dati = new Blob([Uint8Array.from(atob(a.dati), ch => ch.charCodeAt(0))], { type: a.tipo });
  const id = await rifAllegatoPronto({ nome: a.nome, tipo: a.tipo, dati });
  if (!id) throw erroreUtente('l\'allegato ' + a.nome + ' non si legge come immagine o PDF, oppure l\'archivio del browser non lo ha accettato', 'no');
  const p = assPropostaPronta(conv), argomenti = { allegato: id, pos: pos === undefined ? [0, 0] : pos };
  if (larghezza !== undefined) argomenti.larghezza = larghezza;
  if (lucido !== undefined) argomenti.lucido = lucido;
  if (pagina !== undefined) argomenti.pagina = pagina;
  argomenti.opacita = Math.round(Math.min(1, Math.max(0.1, Number.isFinite(opacita) ? opacita : 0.5)) * 100);
  const esito = comandoEsegui(conv.lavoro, 'sottofondo', argomenti, { fonte: 'assistente', proposta: p });
  if (!esito.ok) { await allegatoTogli(id); throw erroreUtente(esito.errore, esito.codice || 'no'); }
  conv.sotto.push({ proposta: p, allegato: id });
  return { ok: true, ...esito.esito, messaggio: esito.messaggio + '. Sta nella proposta: sul disegno si vede già, con la cornice della proposta; tu lo vedi con guarda e con sottofondi_sottofondo_immagine' };
}
// Il gancio per l'immagine di una zona di un sottofondo (comando SOTTOFONDO-IMMAGINE): aspetta che sia nitida.
const assZona = argomenti => rifImmagineZona(argomenti);

// ---------- dettatura, se il browser la offre ----------
function assDetta(Voce) {
  const pulsante = document.getElementById('ass-detta'), campo = document.getElementById('ass-testo');
  if (assAscolto) { assAscolto.stop(); return; }
  const ascolto = new Voce(), prima = campo.value ? campo.value.trimEnd() + ' ' : '';
  ascolto.lang = 'it-IT'; ascolto.interimResults = true; ascolto.continuous = false;
  ascolto.onresult = e => { campo.value = prima + [...e.results].map(r => r[0].transcript).join(''); campo.dispatchEvent(new Event('input')); };
  ascolto.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') avviso(e.error === 'not-allowed' ? 'Microfono negato: si concede dalle impostazioni del browser.' : 'La dettatura non è riuscita: scrivi la richiesta.', { durata: 6 }); };
  ascolto.onend = () => { assAscolto = null; pulsante.setAttribute('aria-pressed', 'false'); campo.focus(); };
  try { ascolto.start(); assAscolto = ascolto; pulsante.setAttribute('aria-pressed', 'true'); } catch (e) { assAscolto = null; }
}

// ---------- Impostazioni: la chiave, passo per passo ----------
// L'archivio del browser vale per tutto l'indirizzo, non per la cartella: se l'app sta in una cartella di un indirizzo condiviso, le altre
// pagine di quell'indirizzo possono leggere la chiave. La sezione lo dice prima di accettarla, una volta per dispositivo.
const ASS_INDIRIZZO_CAPITO = '{{NOME}}-indirizzo';
let assCapito = false;
const assInCartella = ({ protocol, pathname } = location) => /^https?:$/.test(protocol) && pathname.replace(/[^/]*$/, '') !== '/';
function assIndirizzoDaDire() {
  try { assCapito = assCapito || localStorage.getItem(ASS_INDIRIZZO_CAPITO) === '1'; } catch (e) { /* senza archivio lo si dice ogni volta */ }
  return assInCartella() && !assCapito;
}
const ASS_PASSI = [
  'Apri platform.claude.com ed entra, o crea un conto: è la Console di Anthropic, il fornitore del servizio. È separata dall\'app Claude e dai suoi abbonamenti.',
  'Alla voce Billing aggiungi un credito, anche piccolo. Si paga a consumo, ad Anthropic: ogni richiesta scala dal credito. Lì puoi mettere un limite di spesa mensile.',
  'Alla voce API keys scegli Create key, dalle un nome (per esempio {{NOME}}) e copiala subito: comincia con sk-ant- e per intero si vede una volta sola.',
  'Torna qui, incollala nel campo Chiave e tocca Salva la chiave. Resta solo in questo browser.',
  'Tocca Prova la chiave: una richiesta minima dice se chiave, credito e modello vanno bene.',
  'Accendi l\'interruttore qui sotto. Per smettere: spegnilo, oppure tocca Togli; per disattivare la chiave del tutto eliminala anche nella Console.'
];
function assSezione() {
  const s = assStato(), errore = el('p.errore', { id: 'ass-chiave-errore', role: 'alert' }), modello = ASS_MODELLI.find(m => m.id === s.modello);
  const ridisegna = () => { if (percorso()[0] === 'impostazioni') disegna(); if (assRadice) assDisegna(); };
  return sezione('assistente', 'Assistente', s.chiave ? (s.acceso ? 'Acceso' : 'Spento, chiave salvata') : 'Spento',
    campo('Come si accende', info('assChiave'), el('ol.ass-passi', { id: 'ass-passi' }, ASS_PASSI.map(t => el('li', { testo: t })))),
    el('div.azioni', {}, el('a.btn.piatto', { href: '#guida/assChiave', id: 'ass-guida', testo: 'Leggi la Guida' }),
      el('a.btn.piatto', { href: 'https://platform.claude.com', target: '_blank', rel: 'noopener noreferrer', id: 'ass-console', testo: 'Apri la Console' })),
    s.chiave ? assChiaveSalvata(s, errore, ridisegna) : assIndirizzoDaDire() ? assAvvisoIndirizzo() : assChiaveNuova(errore, ridisegna),
    el('div.riga', {}, el('span.etichetta', { testo: 'Assistente acceso' }), info('assistente'), el('span.cresce'),
      interruttore('ass-acceso', 'Assistente acceso', s.acceso, acceso => {
        if (acceso && !s.chiave) { errore.textContent = 'Prima salva la chiave.'; return; }
        if (!assCambia({ acceso })) { avviso('Il browser non lascia salvare la scelta', { durata: 6 }); return; }
        ridisegna(); avviso(acceso ? 'Assistente acceso' : 'Assistente spento');
      })),
    !s.chiave && errore,
    campo('Modello', info('assModello'), el('div', {}, segmenti('ass-modello', 'Modello', ASS_MODELLI.map(m => [m.id, m.nome]), s.modello, id => { assCambia({ modello: id }); ridisegna(); }),
      el('ul.ass-elenco', {}, el('li', { id: 'ass-modello-scelto', testo: modello.lungo })))),
    campo('Uso da questo dispositivo', info('assUso'), el('ul.ass-elenco', { id: 'ass-uso' },
      el('li', { testo: s.richieste ? conta(s.richieste, 'richiesta', 'richieste') + ': ' + numero(s.entrati, 0) + ' gettoni letti, ' + numero(s.usciti, 0) + ' scritti, ' + assSoldi(s.spesa) : 'Nessuna richiesta finora' }))),
    campo('Che cosa esce da qui', info('assInvio'), el('ul.ass-elenco', { id: 'ass-patti' },
      el('li', { testo: 'Solo quando invii una richiesta: ciò che scrivi, gli allegati che aggiungi e le parti del disegno che l\'assistente legge, come dati.' }),
      el('li', { testo: 'Vanno ad Anthropic, con la tua chiave. La chiave non entra nei disegni, nei file esportati e nella copia di sicurezza.' }))),
    campo('Conversazioni', info('assConversazioni'), el('div.azioni', {}, el('button.btn', { type: 'button', id: 'ass-cancella', testo: 'Cancella le conversazioni', onclick: attesaCancellaTutto }))));
}
// Il campo della chiave non ha un id: i testi dei campi con un id finiscono fra le bozze, che si salvano alla ricarica (90-avvio.js)
function assChiaveNuova(errore, ridisegna) {
  const casella = el('input.casella', { type: 'password', 'data-campo': 'ass-chiave', 'aria-label': 'Chiave dell\'assistente', 'aria-describedby': 'ass-chiave-errore', placeholder: 'Incolla qui la chiave', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
    oninput: () => { errore.textContent = ''; casella.setAttribute('aria-invalid', 'false'); }, onkeydown: e => { if (e.key === 'Enter') metti(); } });
  const metti = () => {
    const chiave = casella.value.trim();
    if (!assChiaveBuona(chiave)) errore.textContent = chiave ? 'Non è una chiave: è una parola sola, senza spazi.' : 'Incolla la chiave.';
    else if (!assCambia({ chiave })) errore.textContent = 'Il browser non lascia salvare la chiave.';
    else { casella.value = ''; ridisegna(); avviso('Chiave salvata: ora provala'); return; }
    casella.setAttribute('aria-invalid', 'true');
    casella.focus();
  };
  return campo('Chiave', info('assChiave'), el('div.ass-pila', {}, casella, el('div.azioni', {}, el('button.btn.principale', { type: 'button', id: 'ass-salva-chiave', testo: 'Salva la chiave', onclick: metti }))));
}
function assChiaveSalvata(s, errore, ridisegna) {
  const coda = s.chiave.length >= 20 ? ', finisce con ' + s.chiave.slice(-4) : '';
  const prova = el('button.btn.principale', { type: 'button', id: 'ass-prova', testo: 'Prova la chiave', onclick: async () => {
    errore.textContent = '';
    prova.disabled = true; prova.textContent = 'Provo...'; inCorso++;
    try { await assProva(); ridisegna(); avviso('La chiave funziona'); }
    catch (e) { prova.disabled = false; prova.textContent = 'Prova la chiave'; errore.textContent = e && e.assistente ? e.message : 'La prova non è riuscita: riprova.'; }
    finally { inCorso--; }
  } });
  const togli = () => {
    const riuscito = assCambia({ chiave: '', acceso: false });
    ridisegna();
    if (!riuscito) { avviso('Chiave non tolta: riprova', { durata: 6 }); return; }
    avviso('Chiave tolta', { azione: { testo: 'Annulla', fai: () => { assCambia({ chiave: s.chiave, acceso: s.acceso }); ridisegna(); } } });
  };
  return campo('Chiave', info('assChiave'), el('div.ass-pila', {}, el('span.etichetta.ass-coda', { id: 'ass-chiave-coda', testo: 'Salvata in questo browser' + coda }),
    el('div.azioni', {}, prova, el('button.btn', { type: 'button', id: 'ass-togli', testo: 'Togli', onclick: togli })), errore));
}
function assAvvisoIndirizzo() {
  return campo('Attenzione: l\'app non ha un indirizzo tutto suo', info('assIndirizzo'), el('div.ass-pila', {},
    el('ul.ass-elenco', {}, el('li', { testo: 'Le altre pagine dello stesso indirizzo possono leggere la chiave salvata qui.' })),
    el('div.azioni', {}, el('button.btn', { type: 'button', id: 'ass-indirizzo', testo: 'Ho capito', onclick: () => {
      assCapito = true;
      try { localStorage.setItem(ASS_INDIRIZZO_CAPITO, '1'); } catch (e) { /* vale finché l'app è aperta */ }
      disegna();
    } }))));
}

// ---------- innesti nella pagina ----------
// La sezione delle Impostazioni entra dal registro delle sezioni (54-registri.js).
sezioneImpostazioni({ id: 'assistente', ordine: 50, vista: assSezione });
// su tablet e telefono la barra dei pulsanti non c'è: l'assistente si apre da un pulsante sopra il disegno
function assInnesta() {
  const area = document.getElementById('area');
  if (area && !document.getElementById('ass-apri')) area.append(el('button.btn.sopra-area', { type: 'button', id: 'ass-apri', 'aria-label': 'Assistente', onclick: assApriPannello }, icona('assistente'), el('span', { testo: 'Assistente' })));
}
queueMicrotask(assInnesta);

pannello({ id: 'assistente', titolo: 'Assistente', zona: 'laterale', larghezza: 320, ordine: 10, aiuto: 'assistente', ascolta: [], disegna: assPannello,
  visibile: () => assAperto, mostra: si => (si ? assApriPannello() : assChiudiPannello()),
  azioni: () => el('button.bq', { type: 'button', id: 'ass-chiudi', 'aria-label': 'Chiudi l\'assistente', title: 'Chiudi', onclick: assChiudiPannello }, icona('assChiudi')) });
scorciatoia({ tasti: 'F4', titolo: 'Apre e chiude l\'assistente', aiuto: 'assistente', fai: assApriChiudi });   // da dentro il campo ci pensa il campo
azioneBarra({ id: 'assistente', titolo: 'Assistente', icona: 'assistente', ordine: 30, tasti: 'F4', fai: assApriChiudi, premuto: () => assAperto });
voceMenu({ menu: 'Strumenti', id: 'sep-assistente', separatore: true, ordine: 90 });
voceMenu({ menu: 'Strumenti', id: 'assistente', titolo: 'Assistente', icona: 'assistente', tasti: 'F4', ordine: 100, fai: assApriChiudi });

// ---------- il comando ----------
// ASSISTENTE apre il pannello e, se c'è una richiesta, la manda. Non cambia il disegno: ciò che l'assistente prepara è una proposta.
// assistente: false lo tiene fuori dagli strumenti dati al modello (38-assistente.js, assComandoAmmesso).
gruppoComandi({ id: 'assistente', titolo: 'Assistente', ordine: 95 });
comando({
  nome: 'assistente', sigla: 'ASS', titolo: 'Assistente', gruppo: 'assistente', icona: 'assistente', ordine: 10, solaLettura: true, tocco: true, foglio: true, assistente: false,
  parametri: { richiesta: { tipo: 'testo', facoltativo: true, descrizione: 'Che cosa chiedere, a parole: una misura, un conteggio, una modifica. Se manca, si apre soltanto il pannello' } },
  aiuto: {
    breve: 'Apre il pannello dell\'assistente e gli passa una richiesta scritta a parole. Le modifiche che prepara arrivano come proposta, da accettare o rifiutare.',
    passi: ['Scrivi ASS e Invio: si apre il pannello.', 'Scrivi la richiesta e Invio, oppure Invio a vuoto per scriverla nel pannello.', 'Se arriva una proposta, guardala sul disegno: Invio la accetta, Esc la rifiuta.'],
    opzioni: 'F4 apre e chiude il pannello, anche mentre un comando è in corso. Nel pannello si possono allegare immagini e PDF da ricalcare, scegliendoli, incollandoli o trascinandoli.',
    esempio: 'ASS Invio quanto misura la parete a nord Invio',
    attenzione: 'Funziona solo con una chiave salvata e con l\'assistente acceso, nelle Impostazioni. Ogni richiesta parte verso il servizio e si paga a consumo.'
  },
  esegui(ctx, { richiesta }) {
    const testo = (richiesta || '').trim();
    if (testo && !assAttivo()) throw erroreUtente(ASS_ERRORI.spento, 'vietato');
    assApriPannello();
    if (testo) assManda(testo);
    return { messaggio: testo ? 'Richiesta passata all\'assistente' : 'Pannello dell\'assistente aperto' };
  },
  *guida(ctx) {
    assApriPannello();
    const richiesta = yield chiedi.testo('Che cosa chiedi all\'assistente', { facoltativo: true });
    if (richiesta && String(richiesta).trim()) ctx.esegui({ richiesta: String(richiesta) });
  }
});
