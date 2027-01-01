// AREA DI LAVORO: la schermata principale. Barra alta con menu e nome del disegno, tavolozza degli strumenti generata dal registro
// dei comandi, area di disegno, linguette, pannelli, riga di comando, barra di stato. Ogni parte si aggiorna da sola quando
// arriva la notizia che la riguarda (29-lavoro.js): nessuno ridisegna tutto.

function lavoroCostruisci() {
  const area = el('div', { id: 'area' });
  document.getElementById('lavoro').replaceChildren(
    el('div', { id: 'bordo-alto' }), el('div', { id: 'bordo-sinistra' }, el('aside', { id: 'tavolozza', 'aria-label': 'Strumenti' })),
    el('section', { id: 'centro', 'aria-label': 'Disegno' }, area, el('div', { id: 'linguette', role: 'tablist', 'aria-label': 'Modello e tavole' })),
    el('div', { id: 'bordo-destra' }), el('div', { id: 'bordo-basso' }), el('div', { id: 'laterali' }),   // ci mette tutto la disposizione (55b-disposizione-bordi.js)
    rigaCostruisci(),
    el('footer', { id: 'stato', 'aria-label': 'Barra di stato' }));
  areaCostruisci(area);
  area.append(el('div.sopra-area', { id: 'etichetta-vista' }), el('div.sopra-area', { id: 'proposta', role: 'region', 'aria-label': 'Proposta in attesa', hidden: true }),
    el('button.btn.sopra-area', { type: 'button', id: 'tutto', 'aria-label': 'Mostra tutto il disegno', onclick: () => faiComando('zoom', { modo: 'estensioni' }, 'tocco') }, icona('tutto')));
  document.getElementById('disegno').replaceChildren(el('span', { id: 'disegno-nome' }), el('span.targa', { testo: FORMATO_DOC.toUpperCase() }), el('span', { id: 'disegno-esito' }));
  document.getElementById('ingranaggio').before(el('a.bi', { id: 'apri-disegni', href: '#disegni', 'aria-label': 'Disegni' }, icona('cartella')));
  pannelliCostruisci(); barraCostruisci(); tavolozzaCostruisci();
  const parti = { aperto: [barraAggiorna, tavolozzaAggiorna, linguetteAggiorna, statoAggiorna, propostaAggiorna], documento: [barraAggiorna, linguetteAggiorna, statoAggiorna], comando: [tavolozzaAggiorna, barraAggiorna],
    proposta: [propostaAggiorna, barraAggiorna], selezione: [statoAggiorna], stato: [statoAggiorna], salvataggio: [barraAggiorna], modo: [statoAggiorna, linguetteAggiorna], puntatore: [coordinateAggiorna], tavola: [linguetteAggiorna, statoAggiorna] };
  for (const [nome, funzioni] of Object.entries(parti)) for (const fn of funzioni) alla(nome, dato => { if (W && document.body.dataset.vista === 'lavoro') fn(dato); });
}
// lavoroAggiorna(): rifà tutte le parti. Serve quando si torna all'area di lavoro da un'altra schermata.
function lavoroAggiorna() {
  if (!W) return;
  dispRifai(); linguetteAggiorna(); statoAggiorna(); propostaAggiorna(); rigaAggiorna(); pannelliAggiorna();
  areaMisura();
}

// vociMenu('Modifica') -> le voci di quel menu, come le vuole menuApri; vociMenu('Modifica', 'altre') -> quelle raccolte dentro la voce "altre"
function vociMenu(menu, dentro) {
  return perOrdine(VOCI_MENU).filter(v => v.menu === menu && v.dentro === dentro).map(v => {
    if (v.separatore) return v;
    const def = v.comando && comandoTrova(v.comando);
    return def ? { titolo: v.titolo || def.titolo, icona: voceIcona(v), comando: def.nome, tasti: scorciatoieDi(def.nome)[0] || def.sigla, spenta: !!comandoAmmesso(W, def, { fonte: 'menu' }), fai: () => avviaComando(def.nome, 'menu') }
      : { titolo: v.titolo, icona: voceIcona(v), tasti: v.tasti, spenta: v.attiva ? !v.attiva() : false, fai: v.fai, sotto: v.raccoglie ? () => vociMenu(menu, v.id) : v.sotto };
  });
}

// ---------- barra alta: menu, nome del disegno con l'esito del salvataggio, pulsanti ----------
// Nella disposizione a schede resta il menu File, e al posto degli altri ci sono le linguette delle schede (dispSchede, 55c-disposizione-pulsanti.js).
function barraCostruisci() {
  const schede = dispASchede();
  document.getElementById('menu').replaceChildren(...MENU.filter(m => (!schede || m === 'File') && Object.values(VOCI_MENU).some(v => v.menu === m)).map(m => {
    const b = el('button', { type: 'button', id: 'menu-' + m.toLowerCase(), testo: m, 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => menuApri(b, () => vociMenu(m)) });
    return b;
  }), ...(schede ? [el('div', { id: 'schede', role: 'tablist', 'aria-label': 'Schede degli strumenti' })] : []));
  document.getElementById('barra-azioni').replaceChildren(...perOrdine(AZIONI_BARRA).map(a => {
    const def = a.comando && comandoTrova(a.comando), titolo = a.titolo || def.titolo, tasti = def && (scorciatoieDi(def.nome)[0] || def.sigla);
    return el('button.bq', { type: 'button', id: 'azione-' + a.id, 'aria-label': titolo, title: titolo + (tasti ? ' (' + tasti + ')' : ''), 'data-comando': def ? def.nome : false, onclick: () => (def ? avviaComando(def.nome, 'barra') : a.fai()) }, icona(a.icona));
  }));
}
function barraAggiorna() {
  document.getElementById('disegno-nome').textContent = W.doc.nome;
  document.getElementById('disegno-esito').textContent = esitoDisegno();
  document.title = W.doc.nome + ' - {{NOME}}';
  for (const a of Object.values(AZIONI_BARRA)) {
    const b = document.getElementById('azione-' + a.id);
    if (!b) continue;
    b.disabled = a.attiva ? !a.attiva() : false;
    if (a.premuto) b.setAttribute('aria-pressed', String(!!a.premuto()));
  }
}
azioneBarra({ id: 'annulla', comando: 'annulla', icona: 'annulla', ordine: 10, attiva: () => W.registro.fatti.length > 0 && !W.registro.proposta });
azioneBarra({ id: 'ripeti', comando: 'ripeti', icona: 'ripeti', ordine: 20, attiva: () => W.registro.rifare.length > 0 && !W.registro.proposta });

// ---------- linguette: il Modello e le tavole ----------
function linguetteAggiorna() {
  const scegli = id => tavApri(id);   // 65-tavole-schermo.js
  if (W.tavola && !tavAperta(W)) return tavAllinea(W);   // la tavola aperta non c'è più: si torna al Modello, e la notizia riporta qui
  document.getElementById('linguette').replaceChildren(
    el('button', { type: 'button', role: 'tab', id: 'linguetta-modello', 'aria-selected': String(!W.tavola), testo: 'Modello', onclick: () => scegli(null) }),
    ...W.doc.tavole.map(t => el('button', { type: 'button', role: 'tab', id: 'linguetta-' + t.id, 'data-tavola': t.id, 'aria-selected': String(W.tavola === t.id), testo: t.nome, onclick: () => scegli(t.id) })),
    el('button.nuova', { type: 'button', id: 'tavola-nuova', 'aria-label': 'Nuova tavola', title: 'Nuova tavola (TV)', 'data-comando': 'tavola', onclick: () => { const esito = faiComando('tavola', { azione: 'nuova' }, 'linguette'); if (esito.ok) scegli(esito.esito.tavola); } }, icona('aggiungi')),
    W.doc.tavole.length > 0 && el('button.tavolo', { type: 'button', id: 'apri-tavolo', 'aria-pressed': String(TAVOLO.aperto), title: 'Tutte le tavole (TAVOLO)', 'data-comando': 'tavolo', onclick: () => faiComando('tavolo', {}, 'linguette') }, icona('tavolo'), 'Tavolo') || '');
  document.getElementById('etichetta-vista').textContent = tavEtichetta(W) || 'Modello, scala 1:' + W.doc.scala;
}

// ---------- barra di stato: coordinate vive, interruttori, lucido corrente ----------
function statoAggiorna() { dispConFuoco(statoRifai); }
function statoRifai() {
  const corrente = docLucido(W.doc, W.doc.corrente), scelti = W.selezione.quanti();
  document.getElementById('stato').replaceChildren(...[
    el('span', { id: 'coordinate', 'aria-label': 'Coordinate del puntatore', testo: 'X 0,00  Y 0,00  m' }),
    ...perOrdine(STATI).map(s => { const segno = s.icona || (ICONE[s.id] ? s.id : null); return el('button.bs', { type: 'button', id: 'stato-' + s.id, 'aria-pressed': String(statoAcceso(s.id)), 'aria-label': segno ? s.titolo : false,
      title: s.descrizione + (s.tasto ? ' (' + s.tasto + ')' : '') + (s.daCollegare ? '. Non ancora attivo in questa versione' : ''), onclick: () => statoCambia(s.id) }, segno ? icona(segno) : s.titolo); }),
    el('span.cresce'),
    scelti > 0 && el('span', { id: 'stato-selezione', testo: conta(scelti, 'selezionato', 'selezionati') }), scelti > 0 && el('span.sep'),
    el('span', { id: 'stato-lucido', testo: 'Lucido corrente ' + (corrente ? corrente.nome : '') }), el('span.sep'), el('span', { testo: 'Unità m' }),
    (W.lettura || dispForzati() && dispPiccola()) && el('span.sep'), (W.lettura || dispForzati() && dispPiccola()) && el('button.bs', { type: 'button', id: 'stato-lettura', testo: W.lettura ? 'Lettura' : 'Finestra piccola',
      title: W.lettura ? 'Perché mancano gli strumenti, e come riaverli' : 'Gli strumenti restano a schermo anche in una finestra piccola', onclick: dispLettura })].filter(Boolean));
  coordinateAggiorna(AREA.punto);
}
function coordinateAggiorna(p) { const c = document.getElementById('coordinate'); if (c && p) c.textContent = `X ${misura(p[0])}  Y ${misura(p[1])}  ${W.tavola && !W.finestra ? 'mm' : 'm'}`; }

// ---------- proposta in attesa: la striscia sopra il disegno, con Accetta e Rifiuta ----------
// Il pannello dell'assistente avrà i suoi pulsanti: chiamano le stesse due funzioni.
function propostaAggiorna() {
  const p = W.registro.proposta, nodo = document.getElementById('proposta');
  nodo.hidden = !p;
  if (!p) return;
  nodo.replaceChildren(el('span', { id: 'proposta-testo', testo: `${p.titolo}, ${conta(p.operazioni(), 'operazione', 'operazioni')}` }),
    el('button.bp.piena', { type: 'button', id: 'proposta-accetta', testo: 'Accetta', onclick: propostaAccetta }),
    el('button.bp', { type: 'button', id: 'proposta-rifiuta', testo: 'Rifiuta', onclick: propostaRifiuta }), info('proposta'));
}
function propostaAccetta() {
  const p = W.registro.proposta;
  if (!p) return;
  try { p.accetta(); } catch (e) { if (!e.utente) throw e; return void avviso(e.message, { durata: 6 }); }
  W.sessione.scrivi('esito', 'Proposta accettata: un solo passo da annullare');
  avviso('Proposta accettata: un solo passo', { azione: { testo: 'Annulla', fai: () => faiComando('annulla', {}, 'avviso') } });
}
function propostaRifiuta() {
  const p = W.registro.proposta;
  if (!p) return;
  p.rifiuta();
  W.sessione.scrivi('nota', 'Proposta rifiutata: il disegno non è cambiato');
  avviso('Proposta rifiutata: nulla è cambiato');
}

// ---------- voci dei menu del nucleo ----------
voceMenu({ menu: 'File', id: 'nuovo', titolo: 'Nuovo disegno', icona: 'nuovo', ordine: 10, fai: () => nuovoDisegno().then(() => avviso('Nuovo disegno: ' + W.doc.nome)) });
voceMenu({ menu: 'File', id: 'disegni', titolo: 'Disegni', icona: 'disegni', ordine: 20, fai: () => { location.hash = '#disegni'; } });
voceMenu({ menu: 'File', id: 'apri-file', titolo: 'Apri un file', icona: 'cartella', ordine: 30, fai: () => apriFile() });
voceMenu({ menu: 'File', id: 'sep-1', separatore: true, ordine: 40 });
voceMenu({ menu: 'File', id: 'rinomina', titolo: 'Rinomina', icona: 'matita', ordine: 50, fai: () => rinominaDisegno(W.doc.id, W.doc.nome) });
voceMenu({ menu: 'File', id: 'scarica', titolo: 'Scarica il disegno', icona: 'scarica', ordine: 60, fai: () => scaricaDisegno(FORMATO_DOC) });
voceMenu({ menu: 'Modifica', comando: 'annulla', ordine: 10 });
voceMenu({ menu: 'Modifica', comando: 'ripeti', ordine: 20 });
voceMenu({ menu: 'Modifica', id: 'sep-1', separatore: true, ordine: 30 });
voceMenu({ menu: 'Modifica', comando: 'cancella', ordine: 40 });
voceMenu({ menu: 'Modifica', id: 'sep-scelta', separatore: true, ordine: 60 });
voceMenu({ menu: 'Modifica', id: 'selezione', titolo: 'Selezione', icona: 'seleziona', raccoglie: true, ordine: 62 });
voceMenu({ menu: 'Modifica', id: 'altre', titolo: 'Altre modifiche', icona: 'altremodifiche', raccoglie: true, ordine: 290 });
voceMenu({ menu: 'Inserisci', id: 'figure', titolo: 'Altre figure', icona: 'poligono', raccoglie: true, ordine: 55 });
voceMenu({ menu: 'Inserisci', id: 'edilizia', titolo: 'Edilizia', icona: 'muro', raccoglie: true, ordine: 110 });
voceMenu({ menu: 'Inserisci', id: 'esterni', titolo: 'Esterni', icona: 'esterni', raccoglie: true, ordine: 112 });
voceMenu({ menu: 'Inserisci', id: 'gestione-blocchi', titolo: 'Gestione dei blocchi', icona: 'sostituisciblocco', raccoglie: true, ordine: 221 });
voceMenu({ menu: 'Modifica', id: 'tutto', titolo: 'Seleziona tutto', icona: 'selezionatutto', tasti: 'Ctrl+A', dentro: 'selezione', ordine: 50, fai: () => SCORCIATOIE['Ctrl+A'].fai() });
voceMenu({ menu: 'Vista', id: 'estensioni', titolo: 'Tutto il disegno', icona: 'tutto', tasti: 'Z E', ordine: 10, fai: () => faiComando('zoom', { modo: 'estensioni' }, 'menu') });
voceMenu({ menu: 'Vista', comando: 'zoom', titolo: 'Zoom a finestra', ordine: 20 });
voceMenu({ menu: 'Formato', comando: 'lucido', ordine: 10 });
voceMenu({ menu: 'Formato', comando: 'tavola', titolo: 'Nuova tavola', ordine: 20 });
voceMenu({ menu: 'Aiuto', id: 'guida', titolo: 'Guida', icona: 'guida', ordine: 10, fai: () => { location.hash = '#guida'; } });
