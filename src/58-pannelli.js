// PANNELLI: la colonna a destra dell'area di lavoro e le colonne laterali, costruite dal registro dei pannelli (54-registri.js).
// Qui sono registrati i due pannelli del nucleo: Lucidi e Proprietà. Ogni gesto del pannello Lucidi è il comando LUCIDO:
// passa dal registro dei comandi come tutto il resto, quindi si annulla e si ritrova nella storia.

// pannelliCostruisci(): rifà le colonne. La chiama l'area di lavoro alla partenza, e pannello() quando se ne aggiunge uno dopo.
function pannelliCostruisci() {
  const destra = document.getElementById('pannelli'), laterali = document.getElementById('laterali');
  const fai = ({ id, titolo, zona, larghezza, aiuto: chiave }) => el('section.pannello', { id: 'pannello-' + id, 'aria-label': titolo, stile: zona === 'laterale' ? { width: larghezza + 'px' } : false },
    el('div.pannello-testa', {}, el('h2', { testo: titolo }), el('span.pannello-azioni', {}), chiave && info(chiave)), el('div.pannello-corpo', {}));
  destra.replaceChildren(...perOrdine(PANNELLI).filter(p => p.zona === 'destra').map(fai));
  laterali.replaceChildren(...perOrdine(PANNELLI).filter(p => p.zona === 'laterale').map(fai));
  pannelliAggiorna();
}
// pannelliAggiorna('selezione'): ridisegna i pannelli che ascoltano quella notizia; senza argomento, tutti
function pannelliAggiorna(notiziaArrivata) {
  if (!W || document.body.dataset.vista !== 'lavoro') return;
  for (const p of Object.values(PANNELLI)) {
    const nodo = document.getElementById('pannello-' + p.id);
    if (!nodo || (notiziaArrivata && !p.ascolta.includes(notiziaArrivata))) continue;
    const fuoco = document.activeElement && nodo.contains(document.activeElement) && document.activeElement.id;
    nodo.querySelector('.pannello-azioni').replaceChildren(...[p.azioni ? p.azioni() : []].flat().filter(Boolean));
    nodo.querySelector('.pannello-corpo').replaceChildren(...[p.disegna()].flat().filter(Boolean));
    if (fuoco && document.getElementById(fuoco)) document.getElementById(fuoco).focus();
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
// menuApri(pulsante, voci): voci = [{ titolo, fai, tasti, segno, tinta, spenta } | { separatore: true }]. Uno alla volta; si chiude con Esc,
// con un clic fuori o scegliendo. Le frecce su e giù passano da una voce all'altra.
let menuAperto = null;
function menuChiudi() {
  if (!menuAperto) return false;
  const { nodo, pulsante } = menuAperto;
  menuAperto = null;
  const dentro = nodo.contains(document.activeElement);
  nodo.remove();
  pulsante.setAttribute('aria-expanded', 'false');
  if (dentro) pulsante.focus();
  return true;
}
function menuApri(pulsante, voci) {
  const eraSuo = menuAperto && menuAperto.pulsante === pulsante;
  menuChiudi();
  if (eraSuo) return;
  const nodo = el('div.menu', { role: 'menu', 'aria-label': pulsante.getAttribute('aria-label') || pulsante.textContent,
    onkeydown: e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const tutte = [...nodo.querySelectorAll('button:not(:disabled)')], qui = tutte.indexOf(document.activeElement);
      (tutte[(qui + (e.key === 'ArrowDown' ? 1 : tutte.length - 1)) % tutte.length] || tutte[0]).focus();
    } },
    voci.map(v => v.separatore ? el('hr') : el('button', { type: 'button', role: 'menuitem', disabled: !!v.spenta, 'data-comando': v.comando || false, 'aria-current': v.segno ? 'true' : false, onclick: () => { menuChiudi(); v.fai(); } },
      v.tinta && el('span.tinta', { stile: { background: inchiostro(v.tinta) } }), el('span.cresce', { testo: v.titolo + (v.segno ? ' (attuale)' : '') }), v.tasti && el('kbd', { testo: v.tasti }))));
  document.body.append(nodo);
  const r = pulsante.getBoundingClientRect(), m = nodo.getBoundingClientRect();
  nodo.style.left = Math.max(4, Math.min(r.left, innerWidth - m.width - 4)) + 'px';
  nodo.style.top = (r.bottom + m.height + 4 <= innerHeight ? r.bottom + 2 : Math.max(4, r.top - m.height - 2)) + 'px';
  pulsante.setAttribute('aria-expanded', 'true');
  menuAperto = { nodo, pulsante };
  const prima = nodo.querySelector('button:not(:disabled)');
  if (prima) prima.focus();
}
addEventListener('pointerdown', e => { if (menuAperto && !menuAperto.nodo.contains(e.target) && !menuAperto.pulsante.contains(e.target)) menuChiudi(); }, true);
addEventListener('resize', menuChiudi);
