// REVISIONE A SCHERMO: ciò che serve a un dito. La barra degli strumenti di tablet e telefono, nata dai comandi con tocco: true; la striscia
// che fa le veci della riga di comando; la mira con la lente, perché il dito copre il punto che indica; il segno di ciò che si è misurato;
// le tavole da sfogliare; l'elenco delle revisioni, che c'è anche su computer. Tipo e comandi stanno in 73-revisione-comandi.js.

Object.assign(ICONE, {
  nuvola: 'M7.5 18.5a3.8 3.8 0 0 1-1-7.4A3.6 3.6 0 0 1 10 6.4a4 4 0 0 1 7.2 1.4 3.7 3.7 0 0 1 2 6.6 3.6 3.6 0 0 1-3.9 4.1 4.6 4.6 0 0 1-7.8 0z',
  nota: 'M5 4.5h14v11h-7l-4.5 4v-4H5zM8.5 8.5h7M8.5 11.5h4.5',
  revisioni: 'M9.5 6.5H20M9.5 12H20M9.5 17.5H20M3.5 6.5l1.4 1.4 2.4-2.8M3.5 12l1.4 1.4 2.4-2.8M4 17.5h2.5',
  'rev-altro': 'M5 12h.01M12 12h.01M19 12h.01',
  'rev-avanti': 'M9 5l7 7-7 7',
  'rev-chiudi': 'M6 6l12 12M18 6L6 18'
});

// Lo stato di questo modulo a schermo. Niente entra nel disegno.
const REVS = {
  mira: null,        // il dito appoggiato: { schermo, punto, id, quando, mosso }
  ingoia: false,     // il clic che segue un punto già dato con il dito
  fuori: false,      // sul foglio: il tocco è caduto fuori dalle finestre
  auto: false,       // nella finestra di una tavola ci si è entrati per dare un punto: alla fine del comando se ne esce
  richiesta: null,   // la richiesta che la striscia sta mostrando
  visto: null,       // la riga della storia con cui è cominciato l'ultimo comando già letto e chiuso
  finito: null,      // { riga, testo, errore, comando }: come è finito l'ultimo comando
  mostra: '',        // '' | 'esito' | 'scelta': che cosa dice la striscia quando nessun comando è in corso
  scrive: null,      // { id, dove: 'striscia' | 'elenco', testo }: la nota che si sta riscrivendo
  aperto: false, filtro: 'tutte'
};
const REV_LENTE = { raggio: 60, volte: 2, attesa: 120, stacco: 44 };   // pixel, ingrandimento, millisecondi prima che compaia, distanza dal dito
const REV_DITO = 20;      // a quanti pixel dal dito un oggetto viene preso
const REV_PRIMA = ['misura', 'area', 'nuvola', 'nota', 'revisioni', 'annulla', 'ripeti'];   // chi sta per primo nella barra; gli altri seguono l'ordine del registro
const REV_BREVI = { revisioni: 'Elenco' };   // nomi che nella barra di un telefono non ci stanno
const REV_SUBITO = ['assistente', 'guida'];   // chi con il dito si apre senza chiedere che cosa cercare
const revNodo = id => document.getElementById(id);
const revLibera = e => e.originale && e.originale.pointerType && e.originale.pointerType !== 'mouse';   // un dito o una penna

// ---------- mira: il dito si appoggia, si aggiusta, si alza ----------
// Il punto dato da AREA vale per dove il dito stava quando l'evento è nato: dopo essere entrati in una finestra va rifatto.
function revPunto(schermo) {
  const mondo = vistaMondo(W.vista, schermo), attiva = W.sessione.attiva();
  AREA.mondo = mondo;
  AREA.punto = W.sessione.cursore = puntoAggiustato(mondo, { da: attiva && attiva.richiesta.da || null, vista: W.vista, lavoro: W, schermo });
  return { mondo, punto: AREA.punto };
}
// revVicina(mondo, pixel) -> la revisione più vicina, misurata come si vede da qui (in una finestra le misure di carta seguono la sua scala)
function revVicina(mondo, pixel) {
  const doc = W.finestra ? tavDocFinestra(W.doc, tavDentro(W)) : W.doc, t = pixel / W.vista.zoom;
  let scelta = null, minima = t;
  for (const o of revElenco(doc)) {
    if (!lucidoUsabile(W.doc, o, true) || !docLucido(doc, o.lucido).visibile) continue;
    for (const x of oggettoPrimitive(doc, o)) { const d = primDistanza(x, mondo); if (d <= minima) { minima = d; scelta = o.id; } }
  }
  return scelta;
}
// l'oggetto che il dito sta scegliendo: per cambiare una revisione contano solo le revisioni
const revSotto = mondo => (W.sessione.attiva().comando.nome === 'cambiarevisione' && revVicina(mondo, REV_DITO)) || oggettiNelPunto(W.doc, mondo, REV_DITO / W.vista.zoom)[0] || null;
const revMirabile = q => q.tipo === 'punto' || q.tipo === 'oggetto' || ((q.tipo === 'distanza' || q.tipo === 'angolo') && !!q.da);

puntatore(e => {
  const s = W.sessione, attiva = s.attiva(), q = attiva && attiva.richiesta;
  if (e.tipo === 'giu') REVS.ingoia = REVS.fuori = false;
  if (e.tipo === 'clic' && REVS.ingoia) return true;
  if (e.tipo === 'destro' && revLibera(e) && (REVS.mira || attiva)) return true;   // un dito fermo a lungo mira, non conferma
  if (!attiva) {
    if (W.lettura && revLibera(e) && revTieni(e)) return true;
    if (e.tipo !== 'clic' || !W.lettura || (W.tavola && !W.finestra)) return false;
    const id = revVicina(e.mondo, REV_DITO) || (!e.sotto() && (revElenco(W.doc).find(o => o.punti.length > 2 && lucidoUsabile(W.doc, o, true) && poligonoContiene(o.punti, e.mondo)) || {}).id);
    if (!id) return false;
    W.selezione.solo([id]);
    return true;
  }
  // sul foglio di una tavola il primo punto fa entrare nella finestra che gli sta sotto: da lì in poi si lavora in metri
  let qui = e;
  if (W.tavola && !W.finestra && attiva.comando.foglio === 'finestra' && revMirabile(q) && !AREA.spazio) {
    if (e.tipo === 'giu' && e.tasto === 0) {
      const f = tavSopra(tavAperta(W), vistaMondo(tavVistaFoglio(W), e.schermo));
      if (!f) { REVS.fuori = true; return true; }
      tavEntra(W, f.id); REVS.auto = true;
      qui = { ...e, ...revPunto(e.schermo) };
    } else {
      if (e.tipo === 'clic' && REVS.fuori) s.scrivi('errore', 'Indica un punto dentro una finestra della tavola');
      return e.tipo === 'clic' || e.tipo === 'su';
    }
  }
  if (!revLibera(e) || !revMirabile(q)) return false;
  if (e.tipo === 'giu' && e.tasto === 0) {
    REVS.mira = { schermo: e.schermo, punto: qui.punto, mondo: qui.mondo, id: q.tipo === 'oggetto' ? revSotto(qui.mondo) : null, quando: performance.now(), mosso: false };
    setTimeout(ridisegnaSopra, REV_LENTE.attesa + 10);
    return true;
  }
  if (!REVS.mira) return e.tipo === 'su' || e.tipo === 'clic';
  if (e.tipo === 'muovi') {
    const m = REVS.mira;
    if (AREA.giu && AREA.giu.mosso) m.mosso = true;
    if (m.mosso) Object.assign(m, { schermo: e.schermo, punto: e.punto, mondo: e.mondo, id: q.tipo === 'oggetto' ? revSotto(e.mondo) : null });
    return true;
  }
  if (e.tipo === 'su') {
    const m = REVS.mira;
    REVS.mira = null;
    if (e.originale.type !== 'pointerup') return true;   // il gesto è passato al sistema: nessun punto
    REVS.ingoia = true;
    if (q.tipo === 'oggetto') s.punto(m.mondo, m.id); else s.punto(m.punto);
    return true;
  }
  return e.tipo === 'clic';
}, 10);
alla('pizzico', () => { revLascia(); REVS.mira = null; AREA.schermo = AREA.mondo = AREA.punto = null; ridisegnaSopra(); });

// ---------- pressione lunga a riposo: il menu del clic destro (58-contesto.js) ----------
// Il conto lo tiene l'app, perché non tutti i browser avvisano; dove l'avviso arriva (tipo 'destro') vale il primo dei due.
// Se il dito si muove, si alza o ne arriva un altro non succede niente: spostare e ingrandire vengono prima.
const REV_TIENI = 550;   // millisecondi
let revAttesa = 0;
function revLascia() { clearTimeout(revAttesa); revAttesa = 0; }
function revTieni(e) {
  if (e.tipo === 'giu' && e.tasto === 0) { revLascia(); revAttesa = setTimeout(() => { if (AREA.giu && !AREA.giu.mosso && AREA.tocchi.size < 2 && !W.sessione.attiva()) revMenu(e); }, REV_TIENI); }
  else if (e.tipo === 'su' || e.tipo === 'clic' || (e.tipo === 'muovi' && AREA.giu && AREA.giu.mosso)) revLascia();
  else if (e.tipo === 'destro') { if (revAttesa && AREA.giu && !AREA.giu.mosso) revMenu(e); return true; }
  return false;
}
function revMenu(e) {
  revLascia();
  AREA.giu = AREA.trascina = null; REVS.ingoia = true;   // alzando il dito non si sceglie e non si trascina altro
  const { schermo, originale } = e;
  if (W.tavola && !W.finestra) {
    const tavola = tavAperta(W), punto = vistaMondo(tavVistaFoglio(W), schermo), finestra = tavola && tavSopra(tavola, punto);
    if (tavola) contestoApri(finestra ? 'finestra' : 'tavola', { tavola, finestra, punto, schermo }, originale);
    return;
  }
  const mondo = vistaMondo(W.vista, schermo), id = revVicina(mondo, REV_DITO);
  if (id) W.selezione.solo([id]);
  contestoApri(id ? 'selezione' : 'vuoto', id ? { punto: mondo, ids: [id], oggetto: id, maniglia: null, schermo } : { punto: mondo, schermo }, originale);
}
// revQui('nota', dati): avvia il comando e gli dà come primo punto quello del menu. Dalla finestra di una tavola prima ci entra.
function revQui(nome, { finestra, punto, schermo }) {
  avviaComando(nome, 'menu');
  if (!W.sessione.attiva()) return;
  if (finestra) { tavEntra(W, finestra.id); REVS.auto = true; W.sessione.punto(revPunto(schermo).punto); } else W.sessione.punto(punto);
}
const revUna = ids => (ids.length === 1 && TIPI.nuvola && docOggetto(W.doc, ids[0]) && docOggetto(W.doc, ids[0]).tipo === 'nuvola' ? docOggetto(W.doc, ids[0]) : null);
voceContesto({ dove: ['selezione', 'vuoto', 'finestra'], id: 'nota-qui', tocco: true, titolo: 'Nota qui', icona: 'nota', ordine: 60, quando: d => !!d.schermo, attiva: () => !comandoAmmesso(W, comandoTrova('nota'), { fonte: 'menu' }), fai: d => revQui('nota', d) });
voceContesto({ dove: ['selezione', 'vuoto', 'finestra'], id: 'misura-qui', tocco: true, titolo: 'Misura da qui', icona: 'misura', ordine: 61, quando: d => !!d.schermo, fai: d => revQui('misura', d) });
voceContesto({ dove: 'selezione', id: 'rev-stato', comando: 'cambiarevisione', icona: 'revisioni', ordine: 50, quando: ({ ids }) => !!revUna(ids),
  titolo: ({ ids }) => (revUna(ids).stato === 'aperta' ? 'Segna chiusa' : 'Riapri') + ' la revisione ' + revUna(ids).numero, argomenti: ({ ids }) => ({ revisione: ids[0], azione: revUna(ids).stato === 'aperta' ? 'chiudi' : 'riapri' }) });

// ---------- lente ----------
// revLentePosto(dito, area, alto) -> il centro della lente: sopra il dito; se in alto non c'è posto, di fianco, dalla parte più larga
function revLentePosto([x, y], { largo, alto }) {
  const r = REV_LENTE.raggio, m = 6, fra = (v, a, b) => Math.max(a, Math.min(b, v)), su = y - REV_LENTE.stacco - r;
  if (su - r >= 2) return [fra(x, r + m, largo - r - m), su];
  return [fra(x > largo / 2 ? x - REV_LENTE.stacco - r : x + REV_LENTE.stacco + r, r + m, largo - r - m), fra(y, r + m, alto - r - 16)];
}
const revScritta = q => {
  const m = REVS.mira, o = m.id && docOggetto(W.doc, m.id);
  if (q.tipo === 'oggetto') return o ? TIPI[o.tipo].titolo : 'Nessun oggetto';
  const segno = aggSegno && pUguali(aggSegno.p, m.punto, 1e-9) ? aggSegno.titolo : '';
  return [q.da && !(W.tavola && !W.finestra) ? misura(pDist(q.da, m.punto)) + ' m' : '', segno].filter(Boolean).join('  ');
};
function revPillola(c, testo, [x, y], colore) {
  c.font = '600 13px "Space Grotesk", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const largo = Math.ceil(c.measureText(testo).width) + 18, meta = largo / 2, x0 = Math.max(meta + 4, Math.min(W.vista.largo - meta - 4, x));
  c.setLineDash([]); c.globalAlpha = 1; c.lineWidth = 1; c.fillStyle = colore('--rialzo'); c.strokeStyle = colore('--contorno');
  c.beginPath(); c.roundRect(Math.round(x0 - meta) + 0.5, Math.round(y - 12) + 0.5, largo, 24, 6); c.fill(); c.stroke();
  c.fillStyle = colore('--testo'); c.fillText(testo, x0, y + 1);
}
const revLente = (c, { vista, schermo, colore }) => {
  const m = REVS.mira, attiva = W.sessione.attiva(), nodo = revNodo('lavoro');
  const siVede = m && attiva && revMirabile(attiva.richiesta) && (m.mosso || performance.now() - m.quando >= REV_LENTE.attesa);
  if (!siVede) { delete nodo.dataset.lente; return; }
  const q = attiva.richiesta, o = m.id && docOggetto(W.doc, m.id), [x, y] = q.tipo === 'oggetto' ? m.schermo : schermo(m.punto), r = REV_LENTE.raggio, k = REV_LENTE.volte, dpr = AREA.dpr;
  if (o) tracciaOggetto(c, W.finestra ? tavDocFinestra(W.doc, tavDentro(W)) : W.doc, o, vista, { colore: colore('--evidenza'), largo: 3, tratto: [] });
  const [X, Y] = revLentePosto(m.schermo, vista);
  nodo.dataset.lente = Math.round(X) + ' ' + Math.round(Y);   // dove sta; finché c'è, la striscia si toglie di mezzo (19-revisione.css)
  // la lente ingrandisce ciò che le due tele mostrano intorno al punto preso
  c.save();
  c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = colore('--tavolo'); c.fillRect(X - r, Y - r, r * 2, r * 2);
  c.imageSmoothingEnabled = true;
  for (const tela of [AREA.tela, AREA.sopra]) c.drawImage(tela, (x - r / k) * dpr, (y - r / k) * dpr, r * 2 / k * dpr, r * 2 / k * dpr, X - r, Y - r, r * 2, r * 2);
  c.setLineDash([]); c.globalAlpha = 1; c.lineWidth = 1.5; c.strokeStyle = colore('--evidenza');
  c.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(X + dx * 6, Y + dy * 6); c.lineTo(X + dx * r, Y + dy * r); }
  c.stroke();
  c.restore();
  c.setLineDash([]); c.lineWidth = 2; c.strokeStyle = colore('--contorno');
  c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.stroke();
  const testo = revScritta(q);
  if (testo) revPillola(c, testo, [X, Y + r], colore);
};
revLente.foglio = true;
sovrapposizione(revLente, 200);

// ---------- ciò che si è misurato resta segnato ----------
const revMisurato = (c, { schermo, colore, lavoro }) => {
  const m = lavoro.misurato, t = lavoro.tavola && tavAperta(lavoro);
  if (!m || !lavoro.lettura || lavoro.sessione.attiva()) return;
  let porta = p => p;
  if (t && !lavoro.finestra) {   // sul foglio si vede nella finestra in cui si è misurato
    const f = t.finestre.find(v => v.id === m.finestra);
    if (!f) return;
    const mat = tavMatrice(lavoro.doc, f);
    porta = p => matPunto(mat, p);
  } else if ((lavoro.finestra || null) !== (m.finestra || null)) return;
  const p = m.punti.map(v => schermo(porta(v)));
  c.setLineDash([]); c.lineWidth = 2; c.strokeStyle = c.fillStyle = colore('--evidenza');
  c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (m.chiusa) c.closePath(); c.stroke();
  if (p.length <= 40) for (const [x, y] of p) { c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill(); }
  revPillola(c, m.testo, m.chiusa ? rqCentro(rqDaPunti(p)) : pMedio(p[0], p[p.length - 1]), colore);
};
revMisurato.foglio = true;
sovrapposizione(revMisurato, 55);
alla('documento', () => { if (W) W.misurato = null; });

// ---------- che cosa succede ai comandi ----------
let revInCorso = null;   // il comando che si sapeva in corso
alla('comando', () => {
  if (!W) return;
  const attiva = W.sessione.attiva(), storia = W.sessione.storia;
  if (attiva && attiva.comando !== revInCorso) { W.misurato = null; REVS.scrive = null; }
  if (!attiva) REVS.mira = null;
  if (revInCorso && (!attiva || attiva.comando !== revInCorso)) {
    if (W.misurato && W.finestra) W.misurato.finestra = W.finestra;
    if (REVS.auto && !attiva) { REVS.auto = false; if (W.finestra) tavEntra(W, null); }
  }
  revInCorso = attiva ? attiva.comando : null;
  // come è finito l'ultimo comando: la prima volta che nessuno è più in corso si tiene ciò che ha detto per ultimo
  if (!attiva) {
    const da = storia.findLastIndex(r => r.tipo === 'comando'), riga = storia[da];
    if (riga && riga !== REVS.visto && !(REVS.finito && REVS.finito.riga === riga)) {
      const dette = storia.slice(da + 1), fine = dette.findIndex(r => r.tipo === 'assistente'), sue = fine < 0 ? dette : dette.slice(0, fine), detta = sue.findLast(r => r.tipo === 'esito') || sue.findLast(r => r.tipo === 'errore');
      if (detta) { REVS.finito = { riga, testo: (sue.findLast(r => r.tipo === 'nota' && sue.indexOf(r) > sue.indexOf(detta) && !/: interrotto$/.test(r.testo)) || detta).testo, errore: detta.tipo === 'errore', comando: comandoTrova(W.sessione.ultimo) }; REVS.mostra = REVS.finito.comando.nome === 'revisioni' || REVS.finito.comando.gruppo === 'aiuto' ? '' : 'esito'; }   // chi ha aperto un elenco o la Guida si vede già
    }
  }
  revVoce(); revBarraAggiorna();
});
const revScelta = () => { const id = W.selezione.quanti() === 1 && W.selezione.elenco()[0], o = id && docOggetto(W.doc, id); return o && o.tipo === 'nuvola' ? o : null; };
alla('selezione', () => { if (!W) return; if (revScelta()) REVS.mostra = 'scelta'; else if (REVS.mostra === 'scelta') REVS.mostra = ''; if (REVS.scrive && REVS.scrive.dove === 'striscia') REVS.scrive = null; revVoce(); });
alla('aperto', () => { Object.assign(REVS, { mira: null, auto: false, richiesta: null, visto: null, finito: null, mostra: '', scrive: null }); revInCorso = null; revVoce(); revBarra(); });
alla('tavola', () => { if (W && W.tavola && !W.finestra && REVS.mostra === 'scelta') { REVS.mostra = ''; revVoce(); } });   // sul foglio la scelta non si vede
for (const nome of ['documento', 'proposta']) alla(nome, () => { revVoce(); revBarraAggiorna(); });
alla('modo', () => { REVS.mira = null; revVoce(); revBarra(); });

// revFai('misura'): parte da un pulsante al tocco. Il comando in corso si chiude, salvo quando si cambia solo la vista; toccato di nuovo si interrompe.
function revFai(nome) {
  const s = W.sessione, def = comandoTrova(nome), attiva = s.attiva(), vietato = comandoAmmesso(W, def, { fonte: 'tocco' });
  if (attiva && attiva.comando === def) return void revChiudi();
  if (vietato) return void avviso(vietato, { durata: 5 });
  if (attiva && def.gruppo !== 'vista') s.termina();
  REVS.mostra = '';
  if (REV_SUBITO.includes(nome)) faiComando(nome, {}, 'tocco'); else avviaComando(nome, 'tocco');
}
const revAnnota = (o, campi) => faiComando('cambiarevisione', { revisione: o.id, ...campi }, 'tocco');

// ---------- la striscia: richiesta, risposte, esito ----------
function revChiudi() {
  if (W.sessione.attiva()) W.sessione.interrompi();
  const s = W.sessione.storia;
  REVS.visto = s.findLast(r => r.tipo === 'comando') || null;
  W.misurato = null; REVS.scrive = null; REVS.mostra = '';
  if (revScelta()) W.selezione.svuota();
  revVoce(); ridisegnaSopra();
}
const revPulsante = (id, testo, fai, pieno = false) => el('button.btn' + (pieno ? '.principale' : ''), { type: 'button', id, testo, onclick: fai });
// revCampo({ id, testo, etichetta, numero, conferma }): il campo e il suo OK. Invio conferma; in una nota Maiusc+Invio va a capo.
function revCampo({ id, testo = '', etichetta, numero = false, conferma, scrive }) {
  const manda = () => conferma(nodo.value);
  const nodo = el(numero ? 'input' : 'textarea', { id, 'aria-label': etichetta, rows: numero ? false : '2', type: numero ? 'text' : false, inputmode: numero ? 'decimal' : false, enterkeyhint: 'done', autocomplete: 'off',
    oninput: () => scrive && scrive(nodo.value),
    onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); manda(); } } });
  nodo.value = testo;
  return el('div.rev-campo', {}, nodo, el('button.btn.principale', { type: 'button', id: id + '-ok', testo: 'OK', onclick: manda }));
}
function revVoce() {
  const nodo = revNodo('rev-voce');
  if (!nodo || !W || document.body.dataset.vista !== 'lavoro') return;
  const s = W.sessione, attiva = W.lettura ? s.attiva() : null, q = attiva && attiva.richiesta, ultima = s.storia[s.storia.length - 1], scelta = revScelta();
  let testo = '', errore = '', campo = null, scelte = [];
  if (attiva) {
    testo = attiva.comando.titolo + ': ' + q.messaggio.charAt(0).toLowerCase() + q.messaggio.slice(1);
    if (ultima && (ultima.tipo === 'errore' || ultima.tipo === 'nota')) errore = ultima.testo;
    const scritto = revNodo('rev-testo-campo');
    if (REVS.richiesta === q && scritto) {   // la stessa richiesta: il campo in cui si sta scrivendo resta dov'è
      revNodo('rev-errore').textContent = errore; revNodo('rev-errore').hidden = !errore;
      return;
    }
    const daScrivere = q.tipo === 'testo' || q.tipo === 'numero' || ((q.tipo === 'distanza' || q.tipo === 'angolo') && !q.da);
    if (daScrivere) campo = revCampo({ id: 'rev-testo-campo', etichetta: q.messaggio, numero: q.tipo !== 'testo' || attiva.comando.nome === 'vairevisione', conferma: v => s.riga(v) });
    scelte = (q.opzioni || []).map((o, i) => revPulsante('rev-opzione-' + i, o, () => s.opzione(o), q.predefinito === o));
    if (q.tipo === 'selezione' || (q.facoltativo && !daScrivere)) scelte.push(revPulsante('rev-fine', 'Fine', () => s.invio(), true));
    else if (q.facoltativo) scelte.push(revPulsante('rev-fine', 'Lascia vuoto', () => s.invio()));
    else if (q.tipo !== 'opzione' && q.predefinito !== undefined && q.predefinito !== null) scelte.push(revPulsante('rev-fine', typeof q.predefinito === 'number' ? misura(q.predefinito) : String(q.predefinito), () => s.invio(), true));
  } else if (W.lettura && REVS.mostra === 'scelta' && scelta) {
    const mia = REVS.scrive && REVS.scrive.id === scelta.id && REVS.scrive.dove === 'striscia';
    testo = revNome(scelta) + ', ' + scelta.stato + (scelta.nota ? ': ' + scelta.nota : '');
    if (mia) campo = revCampo({ id: 'rev-testo-campo', testo: REVS.scrive.testo, etichetta: 'Nota', scrive: v => { REVS.scrive.testo = v; }, conferma: v => { REVS.scrive = null; revAnnota(scelta, { azione: 'nota', nota: v }); revVoce(); } });
    else scelte = [revPulsante('rev-stato', scelta.stato === 'aperta' ? 'Segna chiusa' : 'Riapri', () => revAnnota(scelta, { azione: scelta.stato === 'aperta' ? 'chiudi' : 'riapri' }), true),
      revPulsante('rev-riscrivi', scelta.nota ? 'Cambia la nota' : 'Scrivi una nota', () => { REVS.scrive = { id: scelta.id, dove: 'striscia', testo: scelta.nota }; revVoce(); }),
      !REVS.aperto && revPulsante('rev-elenco', 'Elenco', () => revApriChiudi(true))];
  } else if (W.lettura && REVS.mostra === 'esito' && REVS.finito) {
    const { comando: def, riga } = REVS.finito, passo = W.registro.fatti[W.registro.fatti.length - 1];
    if (REVS.finito.errore) errore = REVS.finito.testo; else testo = REVS.finito.testo;
    if (riga !== REVS.visto && def && def.guida && def.tocco && REV_PRIMA.includes(def.nome)) scelte.push(revPulsante('rev-ancora', 'Ancora', () => revFai(def.nome), true));
    if (!REVS.finito.errore && def && !def.solaLettura && !def.senzaPasso && passo && passo.nome === def.titolo && !W.registro.proposta) scelte.push(revPulsante('rev-annulla', 'Annulla', () => revFai('annulla')));
  }
  REVS.richiesta = q;
  nodo.hidden = !testo && !errore;
  document.body.dataset.revVoce = nodo.hidden ? '' : 'si';
  if (nodo.hidden) return void nodo.replaceChildren();
  nodo.replaceChildren(el('div.rev-riga', {}, el('p', { id: 'rev-testo', role: 'status', testo, hidden: !testo }), el('p', { id: 'rev-errore', role: 'alert', testo: errore, hidden: !errore }),
    el('button.btn.piatto', { type: 'button', id: 'rev-chiudi', 'aria-label': attiva ? 'Interrompi' : 'Chiudi', onclick: revChiudi }, icona('rev-chiudi'))), ...(campo ? [campo] : []), ...(scelte.length ? [el('div.rev-scelte', {}, scelte)] : []));
  if (campo) { const c = revNodo('rev-testo-campo'); c.focus(); c.setSelectionRange(c.value.length, c.value.length); }
}

// ---------- la barra al tocco ----------
// revComandi() -> i comandi della barra, in ordine. Nasce dal registro: un modulo che dà tocco: true a un suo comando lo trova qui, o in Altro.
const revComandi = () => { const posto = c => { const i = REV_PRIMA.indexOf(c.nome); return i < 0 ? REV_PRIMA.length : i; }; return comandiElenco().filter(c => c.tocco).sort((a, b) => posto(a) - posto(b)); };
// revPosti(barra, quanti) -> quanti pulsanti si vedono: se non ci stanno tutti l'ultimo posto è di Altro
function revPosti(nodo, quanti) {
  const r = nodo.getBoundingClientRect(), inPiedi = getComputedStyle(nodo).flexDirection === 'column', minimo = inPiedi ? 44 : document.body.dataset.modo === 'tablet' ? 76 : 52;
  return Math.max(1, Math.min(quanti, Math.floor(((inPiedi ? r.height : r.width) + 0.5) / minimo) - 1));
}
function revBarra() {
  const nodo = revNodo('rev-barra');
  if (!nodo || !W) return;
  nodo.replaceChildren();
  if (!W.lettura) return;
  const tutti = revComandi(), icone = tutti.filter(c => c.icona), n = revPosti(nodo, icone.length), dentro = icone.slice(0, n), altri = tutti.filter(c => !dentro.includes(c));
  nodo.replaceChildren(...dentro.map(c => el('button.rev-strumento', { type: 'button', id: 'rev-strumento-' + c.nome, 'data-comando': c.nome, 'aria-label': c.titolo, 'aria-pressed': 'false', onclick: () => revFai(c.nome) }, icona(c.icona), el('span', { testo: REV_BREVI[c.nome] || c.titolo }))));
  if (altri.length) {
    const b = el('button.rev-strumento', { type: 'button', id: 'rev-altro', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => menuApri(b, altri.map(c => ({ titolo: c.titolo, comando: c.nome, spenta: !!revSpento(c), fai: () => revFai(c.nome) }))) }, icona('rev-altro'), el('span', { testo: 'Altro' }));
    nodo.append(b);
  }
  revBarraAggiorna();
}
const revSpento = c => comandoAmmesso(W, c, { fonte: 'tocco' }) || (c.nome === 'annulla' && !W.registro.fatti.length) || (c.nome === 'ripeti' && !W.registro.rifare.length);
function revBarraAggiorna() {
  const nodo = revNodo('rev-barra');
  if (!nodo || !W || !W.lettura) return;
  const attiva = W.sessione.attiva();
  for (const b of nodo.querySelectorAll('[data-comando]')) {
    const def = comandoTrova(b.dataset.comando);
    b.setAttribute('aria-pressed', String((!!attiva && attiva.comando === def) || (def.nome === 'revisioni' && REVS.aperto)));
    b.disabled = !!revSpento(def);
  }
}

// ---------- tavole da sfogliare ----------
// Quando le linguette non stanno tutte sullo schermo, al loro posto: indietro, il nome (tocco: tutte), avanti, il Tavolo.
function revSfoglia() {
  const linguette = revNodo('linguette'), nodo = revNodo('rev-sfoglia');
  if (!linguette || !nodo || !W) return;
  delete document.body.dataset.sfoglia;
  if (!W.lettura || !W.doc.tavole.length || linguette.scrollWidth <= linguette.clientWidth + 1) return void nodo.replaceChildren();
  document.body.dataset.sfoglia = 'si';
  const posti = [null, ...W.doc.tavole.map(t => t.id)], qui = Math.max(0, posti.indexOf(W.tavola)), nome = id => (id ? tavTrova(W.doc, id).nome : 'Modello');
  const verso = (id, titolo, segno, a) => el('button', { type: 'button', id, 'aria-label': titolo, disabled: !(a in posti), onclick: () => tavApri(posti[a]) }, icona(segno));
  const scelta = el('button.rev-nome', { type: 'button', id: 'rev-tavole', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': nome(posti[qui]) + ', scegli una tavola',
    onclick: () => menuApri(scelta, posti.map(p => ({ titolo: nome(p), segno: p === (W.tavola || null), fai: () => tavApri(p) }))) },
    el('b', { testo: nome(posti[qui]) }), qui > 0 && el('span', { testo: qui + ' di ' + (posti.length - 1) }));
  nodo.replaceChildren(verso('rev-indietro', 'Tavola precedente', 'indietro', qui - 1), scelta, verso('rev-avanti', 'Tavola successiva', 'rev-avanti', qui + 1),
    el('button', { type: 'button', id: 'rev-tavolo', 'aria-label': 'Tutte le tavole', 'aria-pressed': String(TAVOLO.aperto), onclick: () => revFai('tavolo') }, icona('tavolo')));
}
for (const nome of ['tavola', 'documento', 'aperto', 'modo']) alla(nome, () => queueMicrotask(revSfoglia));

// ---------- innesti nella pagina ----------
function revInnesta() {
  const area = revNodo('area');
  if (!area || revNodo('rev-barra')) return;
  area.append(el('div', { id: 'rev-voce', role: 'region', 'aria-label': 'Comando', hidden: true }));
  const barra = el('nav', { id: 'rev-barra', 'aria-label': 'Strumenti al tocco' });
  area.after(barra);
  revNodo('linguette').before(el('div', { id: 'rev-sfoglia', role: 'group', 'aria-label': 'Tavole' }));
  let misure = '';
  new ResizeObserver(() => { const r = revNodo('centro').getBoundingClientRect(), nuove = r.width + ' ' + r.height; if (nuove === misure) return; misure = nuove; revBarra(); revSfoglia(); }).observe(revNodo('centro'));
  // dopo un punto dato con il dito il browser rifarebbe un clic da mouse nello stesso posto: finirebbe sulla striscia appena comparsa, o le toglierebbe il fuoco
  AREA.sopra.addEventListener('touchend', e => { if (REVS.ingoia && e.cancelable) e.preventDefault(); }, { passive: false });
}
queueMicrotask(revInnesta);

// ---------- elenco delle revisioni ----------
REV.firma = () => (D && typeof D.imp.firma === 'string' ? D.imp.firma : '');
REV.apri = stato => { REVS.filtro = stato === 'tutte' && REVS.aperto ? REVS.filtro : stato; revApriChiudi(true); };
function revApriChiudi(aperto = !REVS.aperto) {
  REVS.aperto = aperto;
  if (!aperto && REVS.scrive && REVS.scrive.dove === 'elenco') REVS.scrive = null;
  document.body.dataset.revisioni = aperto ? 'aperto' : '';
  if (aperto && W && W.lettura && assAperto) assChiudiPannello();   // con il dito c'è posto per un pannello solo
  notizia('laterale', 'revisioni');
  notizia('revisioni'); revBarraAggiorna();
}
alla('laterale', id => { if (id === 'assistente' && assAperto && REVS.aperto && W && W.lettura) revApriChiudi(false); });
// revVai(o): il salto al punto. Su un telefono l'elenco copre il disegno, e si chiude.
function revVai(o) {
  if (W.sessione.attiva()) W.sessione.termina();
  tavoloChiudi();
  if (document.body.dataset.modo === 'telefono' && innerWidth < 700) revApriChiudi(false);
  faiComando('vairevisione', { revisione: o.id }, 'pannello');
}
function revVoceElenco(o) {
  const scrive = REVS.scrive && REVS.scrive.dove === 'elenco' && REVS.scrive.id === o.id, fuori = campi => { if (!revAnnota(o, campi).ok) pannelliAggiorna('revisioni'); };
  const chiSa = [o.data, o.autore].filter(Boolean).join(', ');
  return el('li.rev-voce', { 'data-stato': o.stato, 'data-numero': o.numero },
    el('button.rev-vai', { type: 'button', id: 'rev-vai-' + o.id, title: 'Vai al punto', 'aria-pressed': String(W.selezione.elenco().includes(o.id)), onclick: () => revVai(o) },
      el('span.rev-bollo', { testo: o.numero || '-' }), el('span.rev-dati', {}, el('b', { testo: (o.punti.length < 3 ? 'Nota' : 'Nuvola') + ', ' + o.stato }), !scrive && el('span', { testo: o.nota || 'Senza nota' }), chiSa && el('small', { testo: chiSa }))),
    scrive ? revCampo({ id: 'rev-nota-campo', testo: REVS.scrive.testo, etichetta: 'Nota della revisione ' + o.numero, scrive: v => { REVS.scrive.testo = v; }, conferma: v => { REVS.scrive = null; fuori({ azione: 'nota', nota: v }); pannelliAggiorna('revisioni'); } })
      : el('div.rev-azioni', {}, el('button.bo', { type: 'button', id: 'rev-chiudi-' + o.id, testo: o.stato === 'aperta' ? 'Chiudi' : 'Riapri', onclick: () => fuori({ azione: o.stato === 'aperta' ? 'chiudi' : 'riapri' }) }),
        el('button.bo', { type: 'button', id: 'rev-nota-' + o.id, testo: 'Nota', onclick: () => { REVS.scrive = { id: o.id, dove: 'elenco', testo: o.nota }; pannelliAggiorna('revisioni'); revNodo('rev-nota-campo').focus(); } }),
        el('button.bo', { type: 'button', id: 'rev-elimina-' + o.id, testo: 'Elimina', onclick: () => { if (revAnnota(o, { azione: 'elimina' }).ok) avviso(revNome(o) + ' eliminata', { azione: { testo: 'Annulla', fai: () => faiComando('annulla', {}, 'avviso') } }); } })));
}
pannello({
  id: 'revisioni', titolo: 'Revisioni', zona: 'laterale', larghezza: 300, ordine: 50, aiuto: 'revisioni', ascolta: ['documento', 'aperto', 'selezione', 'modo', 'revisioni'],
  visibile: () => REVS.aperto, mostra: si => revApriChiudi(si),
  azioni: () => el('button.bq', { type: 'button', id: 'rev-elenco-chiudi', 'aria-label': 'Chiudi l\'elenco delle revisioni', title: 'Chiudi', onclick: () => revApriChiudi(false) }, icona('rev-chiudi')),
  disegna: () => {
    if (!REVS.aperto) return [];
    const tutte = revElenco(W.doc), conto = { tutte: tutte.length, aperte: tutte.filter(o => o.stato === 'aperta').length }, l = docLucido(W.doc, REV_LUCIDO);
    conto.chiuse = conto.tutte - conto.aperte;
    const visibili = tutte.filter(o => REVS.filtro === 'tutte' || (o.stato === 'aperta') === (REVS.filtro === 'aperte'));
    const firma = el('input.casella', { type: 'text', id: 'rev-firma', 'aria-label': 'La tua firma', placeholder: 'facoltativa', autocomplete: 'off', value: REV.firma(), onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') firma.blur(); }, onchange: () => { D.imp.firma = firma.value.trim(); salva(); } });
    return [el('div.rev-filtro', { role: 'group', 'aria-label': 'Quali revisioni' }, [['tutte', 'Tutte'], ['aperte', 'Aperte'], ['chiuse', 'Chiuse']].map(([id, titolo]) =>
        el('button.bo', { type: 'button', id: 'rev-filtro-' + id, 'aria-pressed': String(REVS.filtro === id), testo: titolo + ' ' + conto[id], onclick: () => { REVS.filtro = id; pannelliAggiorna('revisioni'); } }))),
      l && !l.visibile && tutte.length > 0 && el('p.pannello-nota', { id: 'rev-nascosto', testo: 'Il lucido REVISIONE è nascosto' }),
      visibili.length ? el('ul.rev-elenco', { id: 'rev-voci' }, visibili.map(revVoceElenco)) : el('p.pannello-nota', { id: 'rev-vuoto', testo: tutte.length ? 'Nessuna revisione ' + (REVS.filtro === 'aperte' ? 'aperta' : 'chiusa') : 'Nessuna revisione in questo disegno' }),
      el('label.rev-firma', {}, el('span', { testo: 'Firma' }), firma)];
  }
});
alla('revisioni', () => pannelliAggiorna('revisioni'));

// ---------- menu del computer ----------
voceMenu({ menu: 'Strumenti', id: 'revisione', titolo: 'Revisione', icona: 'revisione', raccoglie: true, ordine: 45 });
voceMenu({ menu: 'Strumenti', comando: 'nuvola', titolo: 'Nuvola di revisione', dentro: 'revisione', ordine: 46 });
voceMenu({ menu: 'Strumenti', comando: 'nota', titolo: 'Nota di revisione', dentro: 'revisione', ordine: 47 });
voceMenu({ menu: 'Strumenti', comando: 'revisioni', titolo: 'Elenco delle revisioni', dentro: 'revisione', ordine: 48 });

// i gesti nella tabella delle scorciatoie della Guida
scorcGesto({ gruppo: 'tocco', tasti: 'Un dito, con uno strumento', ordine: 30, guida: 'revMira', titolo: 'Mira: la lente segue il dito, il punto si mette quando si alza' });
scorcGesto({ gruppo: 'tocco', tasti: 'Tocco su una nuvola', ordine: 40, guida: 'revisioni', titolo: 'Mostra la nota, con i pulsanti per chiuderla o cambiarla' });
scorcGesto({ gruppo: 'tocco', tasti: 'Dito fermo a lungo', ordine: 50, guida: 'revisioni', titolo: 'Senza strumenti attivi apre il menu di quel punto: Nota qui, Misura da qui' });
