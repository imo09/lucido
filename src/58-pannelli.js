// PANNELLI: il contenuto dei pannelli registrati con pannello() (54-registri.js). Dove stanno lo decide la disposizione (55b-disposizione-bordi.js).
// Qui sono registrati i due pannelli del nucleo: Lucidi e Proprietà. Ogni gesto del pannello Lucidi è il comando LUCIDO:
// passa dal registro dei comandi come tutto il resto, quindi si annulla e si ritrova nella storia.

// campoTieni(nodo, attributo): prima di rifare il contenuto di nodo mette da parte il campo in cui si sta scrivendo; la funzione che dà,
// chiamata dopo, rimette fuoco, testo non ancora confermato e parte scelta. Lasciando il campo ripreso, la modifica si conferma come sempre.
const CAMPI_SCRITTI = new WeakSet(), CAMPI_RIPRESI = new WeakSet();
addEventListener('input', e => CAMPI_SCRITTI.add(e.target), true);
addEventListener('change', e => { CAMPI_SCRITTI.delete(e.target); CAMPI_RIPRESI.delete(e.target); }, true);
addEventListener('focusout', e => {
  const c = e.target;
  if (CAMPI_RIPRESI.delete(c) && c.isConnected && c.value !== c.defaultValue) c.dispatchEvent(new Event('change', { bubbles: true }));
}, true);
function campoTieni(nodo, attributo = 'id') {
  const c = document.activeElement, chiave = c && nodo.contains(c) && c.getAttribute(attributo);
  if (!chiave) return () => {};
  const testo = c.matches('textarea, input:not([type]), input[type="text"], input[type="search"]'), sospeso = testo && CAMPI_SCRITTI.has(c);
  const scelta = testo && [c.value, c.selectionStart, c.selectionEnd, c.selectionDirection];
  for (const nome of ['blur', 'focusout', 'change']) c.addEventListener(nome, e => e.stopImmediatePropagation(), true);   // tolto dalla pagina, non conferma un testo a metà
  return () => {
    const nuovo = nodo.querySelector(`[${attributo}="${CSS.escape(chiave)}"]`);
    if (!nuovo) return;
    if (sospeso) { nuovo.value = scelta[0]; CAMPI_SCRITTI.add(nuovo); CAMPI_RIPRESI.add(nuovo); }
    if (nuovo !== document.activeElement) nuovo.focus({ preventScroll: true });
    if (scelta && nuovo.value === scelta[0]) nuovo.setSelectionRange(...scelta.slice(1));
  };
}

// pannelliCostruisci('lucidi'): rifà da capo quel pannello (o tutti, senza argomento) e li mette ai loro posti.
// La chiama l'area di lavoro alla partenza, e pannello() quando se ne aggiunge uno dopo.
const NODI_PANNELLI = {};   // id -> il suo elemento: spostando un pannello l'elemento resta lo stesso, con ciò che c'è scritto dentro
function pannelliCostruisci(quale) {
  for (const { id, titolo, zona, aiuto: chiave } of Object.values(PANNELLI)) {
    if (quale && quale !== id && NODI_PANNELLI[id]) continue;
    const nodo = el('section.pannello', { id: 'pannello-' + id, 'aria-label': titolo, 'data-zona': zona },
      el('div.pannello-testa', {}, el('h2', { testo: titolo }), el('span.pannello-azioni', {}), chiave && info(chiave)), el('div.pannello-corpo', {}));
    if (NODI_PANNELLI[id]) NODI_PANNELLI[id].remove();
    NODI_PANNELLI[id] = nodo;
  }
  dispApplica();
  pannelliAggiorna();
}
// pannelliAggiorna('selezione'): ridisegna i pannelli che ascoltano quella notizia; senza argomento, tutti
function pannelliAggiorna(notiziaArrivata) {
  if (!W || document.body.dataset.vista !== 'lavoro') return;
  for (const p of Object.values(PANNELLI)) {
    const nodo = document.getElementById('pannello-' + p.id);
    if (!nodo || (notiziaArrivata && !p.ascolta.includes(notiziaArrivata))) continue;
    const riprendi = campoTieni(nodo);
    nodo.querySelector('.pannello-azioni').replaceChildren(...[p.azioni ? p.azioni() : []].flat().filter(Boolean));
    nodo.querySelector('.pannello-corpo').replaceChildren(...[p.disegna()].flat().filter(Boolean));
    riprendi();
  }
}
for (const nome of ['documento', 'selezione', 'aperto', 'proposta', 'stato', 'comando', 'vista', 'modo', 'indice', 'salvataggio']) alla(nome, () => pannelliAggiorna(nome));

// faiComando('lucido', { azione: 'corrente', nome }): un comando in un colpo chiesto da un pulsante; se non riesce lo dice con un avviso
function faiComando(nome, argomenti, fonte = 'pannello') {
  const esito = comandoEsegui(W, nome, argomenti, { fonte });
  if (!esito.ok) avviso(esito.errore, { durata: 5 });
  return esito;
}

// ---------- Lucidi ----------
pannello({
  id: 'lucidi', titolo: 'Lucidi', ordine: 10, aiuto: 'lucidi', ascolta: ['documento', 'aperto'],
  azioni: () => el('button.bq', { type: 'button', id: 'lucido-nuovo', 'aria-label': 'Nuovo lucido', title: 'Nuovo lucido (LA N)', 'data-comando': 'lucido', onclick: () => { avviaComando('lucido', 'pannello'); W.sessione.opzione('Nuovo'); } }, icona('aggiungi')),
  disegna: () => W.doc.lucidi.map(l => {
    const corrente = W.doc.corrente === l.id, imposta = campi => faiComando('lucido', { azione: 'imposta', nome: l.nome, ...campi });
    const tinta = el('button.bl', { type: 'button', id: 'lucido-colore-' + l.id, 'aria-label': `Colore di ${l.nome}: ${l.colore}`, title: 'Colore: ' + l.colore, 'aria-haspopup': 'menu',
      onclick: () => menuApri(tinta, INCHIOSTRI.map(nome => ({ titolo: nome, tinta: nome, segno: nome === l.colore, fai: () => imposta({ colore: nome }) }))) },
      el('span.tinta', { stile: { background: inchiostro(l.colore) } }));
    return el('div.lucido', { 'data-corrente': corrente ? 'si' : 'no', 'data-visibile': l.visibile ? 'si' : 'no', 'data-lucido': l.nome }, tinta,
      el('button.nome', { type: 'button', id: 'lucido-' + l.id, testo: l.nome, title: corrente ? 'Lucido corrente' : 'Rendi corrente', 'aria-pressed': String(corrente), 'aria-label': l.nome + (corrente ? ', lucido corrente' : ', rendi corrente'),
        onclick: () => faiComando('lucido', { azione: 'corrente', nome: l.nome }) }),
      el('button.bl', { type: 'button', id: 'lucido-visibile-' + l.id, 'aria-pressed': String(l.visibile), 'aria-label': l.nome + ' visibile', title: l.visibile ? 'Visibile: tocca per nascondere' : 'Nascosto: tocca per mostrare', onclick: () => imposta({ visibile: !l.visibile }) }, icona('occhio')),
      el('button.bl', { type: 'button', id: 'lucido-bloccato-' + l.id, 'aria-pressed': String(l.bloccato), 'aria-label': l.nome + ' bloccato', title: l.bloccato ? 'Bloccato: tocca per sbloccare' : 'Libero: tocca per bloccare', onclick: () => imposta({ bloccato: !l.bloccato }) }, icona('lucchetto')));
  })
});

// ---------- Proprietà: per ora in sola lettura ----------
pannello({
  id: 'proprieta', titolo: 'Proprietà', ordine: 20, aiuto: 'proprieta', ascolta: ['documento', 'selezione', 'aperto', 'proposta'],
  disegna: () => {
    const scelti = W.selezione.elenco().map(id => docOggetto(W.doc, id)).filter(Boolean);
    const righe = coppie => el('dl', {}, coppie.map(([k, v]) => el('div.prop', {}, el('dt', { testo: k }), el('dd', { testo: v, title: v }))));
    if (!scelti.length) return [el('p.pannello-nota', { testo: 'Nessun oggetto selezionato' }),
      righe([['Disegno', W.doc.nome], ['Oggetti', String(W.doc.oggetti.length)], ['Scala', '1:' + W.doc.scala], ['Unità', 'metri']])];
    if (scelti.length === 1) { const o = scelti[0]; return [el('p.pannello-nota', { testo: oggettoDescrivi(W.doc, o) }), righe([['Id', o.id], ...oggettoProprieta(W.doc, o).map(r => [r.titolo, r.testo])])]; }
    const perTipo = {}, lucidi = new Set(scelti.map(o => o.lucido));
    for (const o of scelti) perTipo[o.tipo] = (perTipo[o.tipo] || 0) + 1;
    return [el('p.pannello-nota', { testo: conta(scelti.length, 'oggetto selezionato', 'oggetti selezionati') }),
      righe([...Object.entries(perTipo).map(([tipo, n]) => [TIPI[tipo] ? TIPI[tipo].titolo : tipo, String(n)]), ['Lucido', lucidi.size === 1 ? docLucido(W.doc, [...lucidi][0]).nome : 'vari']])];
  }
});

// ---------- menu a comparsa ----------
// menuApri(pulsante, voci, { punto, titolo }): voci = [{ titolo, fai, tasti, icona, segno, tinta, spenta, comando, spunta, sotto } | { separatore: true }].
// Uno alla volta; si chiude con Esc, con un clic fuori o scegliendo. Le frecce su e giù passano da una voce all'altra.
//   spunta: true o false   una voce che si accende e si spegne: il menu resta aperto e si aggiorna (voci deve essere una funzione che le dà daccapo)
//   sotto: () -> voci      apre un secondo menu al posto di questo
//   punto: [x, y]          il menu si apre lì (clic destro) e non sotto il pulsante
//   ritorno: elemento      dove torna il fuoco alla chiusura, se non al pulsante
let menuAperto = null;
function menuChiudi() {
  if (!menuAperto) return false;
  const { nodo, pulsante, ritorno } = menuAperto;
  menuAperto = null;
  const dentro = nodo.contains(document.activeElement);
  nodo.remove();
  if (pulsante.hasAttribute('aria-expanded')) pulsante.setAttribute('aria-expanded', 'false');
  if (dentro) { const meta = ritorno || pulsante, viva = meta.isConnected ? meta : meta.id && document.getElementById(meta.id); if (viva) viva.focus({ preventScroll: true }); }
  return true;
}
function menuApri(pulsante, voci, { punto = null, titolo = '', ritorno = null } = {}) {
  const eraSuo = !punto && menuAperto && menuAperto.pulsante === pulsante;
  menuChiudi();
  if (eraSuo) return;
  const nodo = el('div.menu', { role: 'menu', 'aria-label': titolo || pulsante.getAttribute('aria-label') || pulsante.textContent,
    onkeydown: e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const tutte = [...nodo.querySelectorAll('button:not(:disabled)')], qui = tutte.indexOf(document.activeElement);
      (tutte[(qui + (e.key === 'ArrowDown' ? 1 : tutte.length - 1)) % tutte.length] || tutte[0]).focus();
    } });
  const scegli = v => {
    if (v.spunta !== undefined) { v.fai(); if (nodo.isConnected) riempi(); return; }
    if (v.sotto) { const r = nodo.getBoundingClientRect(); menuChiudi(); return void menuApri(pulsante, v.sotto, { punto: [r.left, r.top], titolo: v.titolo, ritorno }); }
    menuChiudi(); v.fai();
  };
  const riempi = () => {
    const tutti = [...nodo.querySelectorAll('button')], fuoco = tutti.indexOf(document.activeElement);
    nodo.replaceChildren(...(typeof voci === 'function' ? voci() : voci).map(v => v.separatore ? el('hr')
      : el('button', { type: 'button', role: v.spunta === undefined ? 'menuitem' : 'menuitemcheckbox', 'aria-checked': v.spunta === undefined ? false : String(!!v.spunta), disabled: !!v.spenta, 'data-comando': v.comando || false,
        'data-voce': v.id || false, 'aria-haspopup': v.sotto ? 'menu' : false, 'aria-current': v.segno ? 'true' : false, onclick: () => scegli(v) },
      v.spunta !== undefined && el('span.menu-spunta', {}, v.spunta && icona('fatto')), v.icona && icona(v.icona),
      v.tinta && el('span.tinta', { stile: { background: inchiostro(v.tinta) } }), el('span.cresce', { testo: v.titolo + (v.segno ? ' (attuale)' : '') }), v.tasti && el('kbd', { testo: v.tasti }), v.sotto && icona('avanti'))));
    if (fuoco >= 0) nodo.querySelectorAll('button')[fuoco].focus();
  };
  riempi();
  document.body.append(nodo);
  const r = pulsante.getBoundingClientRect(), m = nodo.getBoundingClientRect(), [x, y] = punto || [r.left, 0];
  nodo.style.left = Math.max(4, Math.min(x, innerWidth - m.width - 4)) + 'px';
  nodo.style.top = (punto ? Math.max(4, Math.min(y, innerHeight - m.height - 4)) : r.bottom + m.height + 4 <= innerHeight ? r.bottom + 2 : Math.max(4, r.top - m.height - 2)) + 'px';
  if (pulsante.hasAttribute('aria-expanded') || !punto) pulsante.setAttribute('aria-expanded', 'true');
  menuAperto = { nodo, pulsante, punto, ritorno };
  const prima = nodo.querySelector('button:not(:disabled)');
  if (prima) prima.focus({ preventScroll: true });
}
// Un clic fuori chiude il menu. Se era il menu di un clic destro sul disegno il clic si ferma lì: non deve anche cambiare la selezione.
addEventListener('pointerdown', e => {
  if (!menuAperto || menuAperto.nodo.contains(e.target)) return;
  if (menuAperto.punto) { menuChiudi(); if (e.button === 0 && AREA.sopra && AREA.sopra.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }
  else if (!menuAperto.pulsante.contains(e.target)) menuChiudi();
}, true);
addEventListener('resize', menuChiudi);
