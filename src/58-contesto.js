// CLIC DESTRO: il menu delle cose che si possono fare a ciò che sta sotto il puntatore. Le voci si registrano con voceContesto()
// (54-registri.js), da qualunque file; qui si costruisce il menu e si dicono i luoghi dell'interfaccia. Vedi docs/contratti.md, G8.
//   sul disegno      a riposo il menu; durante un comando il tasto destro è Invio, con Maiusc sceglie un aggancio per un punto solo (56-area.js)
//   sull'interfaccia su lucidi, pulsanti, gruppi, testate dei pannelli, blocchi della Libreria, linguette, icone della barra di stato
// Da tastiera: il tasto Menu, o Maiusc+F10, sull'elemento che ha il fuoco.

// contestoVoci('selezione', dati) -> le voci di menu per quel luogo, con una riga di separazione fra un centinaio e l'altro
function contestoVoci(dove, dati) {
  const esito = [];
  let gruppo = null;
  for (const v of perOrdine(Object.fromEntries(Object.entries(VOCI_CONTESTO).filter(([chiave]) => chiave.startsWith(dove + '/'))))) {
    const def = v.comando && comandoTrova(v.comando);
    if ((v.comando && !def) || (v.quando && !v.quando(dati))) continue;
    const titolo = typeof v.titolo === 'function' ? v.titolo(dati) : v.titolo || (def && def.titolo), spenta = (v.attiva ? !v.attiva(dati) : false) || (!!def && !!comandoAmmesso(W, def, { fonte: 'menu' }));
    const voci = v.voci ? v.voci(dati).filter(Boolean) : [{ id: v.id, titolo, spenta, icona: v.icona || (def ? dispIcona(def) : null), tasti: v.tasti || (def && !v.argomenti ? scorciatoieDi(def.nome)[0] || def.sigla : ''), comando: def ? def.nome : null,
      sotto: v.sotto ? () => v.sotto(dati) : undefined, fai: def ? () => (v.argomenti ? faiComando(def.nome, v.argomenti(dati), 'menu') : avviaComando(def.nome, 'menu')) : () => v.fai(dati) }];
    if (!voci.length) continue;
    const suo = Math.floor(v.ordine / 100);
    if (gruppo !== null && suo !== gruppo) esito.push({ separatore: true });
    gruppo = suo;
    esito.push(...voci);
  }
  return esito;
}
// contestoApri('lucido', { lucido }, evento) -> true se il menu si è aperto. evento: quello del browser, o { clientX, clientY, target }
function contestoApri(dove, dati, evento) {
  if (!contestoVoci(dove, dati).length) return false;
  ctxMenu(() => contestoVoci(dove, dati), evento, CTX_TITOLI[dove] || 'Menu');
  return true;
}
const CTX_TITOLI = { selezione: 'Oggetti scelti', vuoto: 'Disegno', lucido: 'Lucido', pulsante: 'Pulsante', gruppo: 'Gruppo di pulsanti', pannello: 'Pannello', libreria: 'Blocco', linguetta: 'Tavola', tavola: 'Foglio', finestra: 'Finestra della tavola' };
function ctxMenu(voci, evento, titolo) {
  const sotto = evento.target instanceof Element ? evento.target : null, suo = sotto && sotto.closest('button, [tabindex]') || AREA.sopra, fuoco = document.activeElement;
  menuApri(suo, voci, { punto: [evento.clientX, evento.clientY], titolo, ritorno: fuoco && fuoco !== document.body ? fuoco : suo });
}

// ---------- sul disegno ----------
// ctxDisegno(evento del disegno): a riposo. Su un oggetto non scelto prima lo sceglie; con oggetti scelti vale per loro.
function ctxDisegno(e) {
  if (!dispDesktop()) return;
  const id = e.sotto();
  if (id && !W.selezione.elenco().includes(id)) W.selezione.solo([id]);
  const ids = W.selezione.elenco();
  contestoApri(ids.length ? 'selezione' : 'vuoto', ids.length ? { punto: e.punto, ids, oggetto: id } : { punto: e.punto }, e.originale);
}
// ctxAgganci(evento del disegno): mentre un comando chiede un punto, l'aggancio che vale solo per quello
const ctxVociAgganci = () => [...Object.keys(AGG_TITOLI).map(t => ({ titolo: AGG_TITOLI[t], icona: 'agg-' + t, fai: () => aggSoloPer(t) })), { separatore: true }, { titolo: 'Nessuno', fai: () => aggSoloPer(null) }];
function ctxAgganci(e) {
  const attiva = W.sessione.attiva();
  if (!attiva || !['punto', 'distanza', 'angolo'].includes(attiva.richiesta.tipo)) return W.sessione.invio();
  ctxMenu(ctxVociAgganci, e.originale, 'Aggancio per un punto solo');
}

// ---------- sull'interfaccia ----------
// ctxLuogo(elemento) -> [luogo, dati] di ciò che sta sotto il puntatore, o null se lì non c'è un menu
function ctxLuogo(n) {
  const trova = sel => n.closest(sel);
  let x;
  if ((x = trova('.lucido[data-lucido]'))) { const lucido = docLucido(W.doc, x.dataset.lucido); return lucido && ['lucido', { lucido }]; }
  if ((x = trova('.lib-voce[data-blocco]'))) return ['libreria', { blocco: x.dataset.blocco }];
  if ((x = trova('#linguette [role="tab"]'))) return ['linguetta', { tavola: W.doc.tavole.find(t => t.id === x.dataset.tavola) || null }];
  if ((x = trova('#tavolozza .strumento[data-comando]'))) return ['pulsante', { comando: x.dataset.comando, gruppo: x.closest('.gruppo-strumenti').dataset.gruppo }];
  if ((x = trova('#tavolozza .gruppo-strumenti'))) return ['gruppo', { gruppo: x.dataset.gruppo }];
  if (trova('#tavolozza')) return ['pannello', { pannello: 'tavolozza' }];
  if ((x = trova('.pannello-testa'))) return ['pannello', { pannello: x.closest('.pannello').id.slice(9) }];
  return null;
}
// il menu di un'icona della barra di stato: accesa o spenta, e le scelte che l'interruttore dichiara con opzioni
function ctxStato(id) {
  const s = STATI[id], altre = s.opzioni ? s.opzioni() : [], inRichiesta = id === 'aggancio' && W.sessione.attiva();
  return [{ titolo: s.titolo[0] + s.titolo.slice(1).toLowerCase(), spunta: statoAcceso(id), fai: () => statoCambia(id) }, ...(inRichiesta ? [{ titolo: 'Per un punto solo', sotto: ctxVociAgganci }] : []), ...(altre.length ? [{ separatore: true }, ...altre] : [])];
}
// ctxApri(elemento, x, y) -> true se lì c'è un menu e si è aperto
function ctxApri(nodo, x, y) {
  const evento = { target: nodo, clientX: x, clientY: y }, stato = nodo.closest('#stato [id^="stato-"]'), id = stato && stato.id.slice(6);
  if (stato && STATI[id]) { ctxMenu(() => ctxStato(id), evento, STATI[id].titolo); return true; }
  const luogo = ctxLuogo(nodo);
  return !!luogo && contestoApri(...luogo, evento);
}
const ctxAttivo = n => W && document.body.dataset.vista === 'lavoro' && dispDesktop() && n instanceof Element && !!n.closest('#lavoro') && !n.closest('input, textarea, select, dialog');
addEventListener('contextmenu', e => {
  if (menuAperto && e.button !== 2) { e.preventDefault(); e.stopPropagation(); return; }   // l'eco del tasto Menu: il menu è già aperto
  if (e.target instanceof Element && e.target.closest('.menu')) { e.preventDefault(); return; }
  if (!ctxAttivo(e.target) || e.target === AREA.sopra) return;   // sul disegno ci pensa l'area
  if (ctxApri(e.target, e.clientX, e.clientY)) e.preventDefault();
}, true);
addEventListener('keydown', e => {
  if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
  const n = document.activeElement;
  if (!ctxAttivo(n) || menuAperto) return;
  const r = n.getBoundingClientRect();
  if (n === AREA.sopra) {
    const [x, y] = AREA.schermo || [r.width / 2, r.height / 2];
    e.preventDefault(); e.stopPropagation();
    emetti('destro', { button: 2, shiftKey: false, clientX: r.left + x, clientY: r.top + y, target: n }, [x, y]);
  } else if (ctxApri(n, r.left + 8, r.bottom + 2)) { e.preventDefault(); e.stopPropagation(); }
}, true);

// chiediValore({ titolo, etichetta, valore, controlla, fai }): una finestra con un campo solo. controlla(testo) -> '' se va bene, o che cosa non va
function chiediValore({ titolo, etichetta, valore = '', controlla = t => (t ? '' : 'Manca il valore.'), fai }) {
  const campo = el('input.casella', { id: 'valore-campo', value: valore, maxlength: 80, autocomplete: 'off', 'aria-describedby': 'valore-errore' });
  const f = finestra(titolo, el('h2', { testo: titolo }), el('form.modulo', { novalidate: true, onsubmit: e => {
    e.preventDefault();
    const testo = campo.value.trim(), guasto = controlla(testo);
    if (guasto) { campo.setAttribute('aria-invalid', 'true'); document.getElementById('valore-errore').textContent = guasto; campo.focus(); return; }
    f.close(); fai(testo);
  } }, el('label.etichetta', { for: 'valore-campo', testo: etichetta }), campo, el('p.errore', { id: 'valore-errore', role: 'alert' }),
  el('div.azioni', {}, el('button.btn', { type: 'button', testo: 'Annulla', onclick: () => f.close() }), el('button.btn.principale', { type: 'submit', id: 'valore-ok', testo: 'Conferma' }))));
  campo.select();
}

// ---------- voci: nel modello ----------
const ctxPannello = (nome, argomenti) => () => faiComando(nome, argomenti, 'menu');
voceContesto({ dove: ['selezione', 'vuoto'], id: 'ultimo', titolo: () => 'Ripeti ' + (comandoTrova(W.sessione.ultimo) || {}).titolo, tasti: 'Invio', ordine: 10, quando: () => !!comandoTrova(W.sessione.ultimo || ''), fai: () => W.sessione.invio() });
[['sposta', 110], ['copia', 120], ['ruota', 130], ['specchia', 140], ['scala', 150], ['cancella', 160]].forEach(([comando, ordine]) => voceContesto({ dove: 'selezione', comando, ordine }));
[['taglia-appunti', 210], ['copia-appunti', 220]].forEach(([comando, ordine]) => voceContesto({ dove: 'selezione', comando, ordine }));
voceContesto({ dove: ['selezione', 'vuoto'], comando: 'incolla', ordine: 230 });
voceContesto({ dove: 'selezione', comando: 'seleziona-simili', ordine: 310 });
voceContesto({ dove: 'selezione', id: 'porta-su', titolo: 'Porta sul lucido', icona: 'lucido', ordine: 320, sotto: ({ ids }) => W.doc.lucidi.map(l => ({ titolo: l.nome, tinta: l.colore, segno: ids.every(id => docOggetto(W.doc, id).lucido === l.id), spenta: l.bloccato, fai: ctxPannello('proprieta', { oggetti: ids, lucido: l.nome }) })) });
voceContesto({ dove: 'selezione', id: 'isola', comando: 'isola', titolo: 'Isola i lucidi', ordine: 330, argomenti: ({ ids }) => ({ azione: 'isola', oggetti: ids }) });
voceContesto({ dove: 'selezione', id: 'nascondi', comando: 'isola', titolo: 'Nascondi i lucidi', icona: 'occhio', ordine: 340, argomenti: ({ ids }) => ({ azione: 'nascondi', oggetti: ids }) });
voceContesto({ dove: ['selezione', 'vuoto', 'lucido'], id: 'mostra', comando: 'isola', titolo: 'Mostra i lucidi nascosti', icona: 'occhio', ordine: 350, quando: () => W.doc.lucidi.some(l => !l.visibile), argomenti: () => ({ azione: 'mostra' }) });
voceContesto({ dove: 'selezione', comando: 'proprieta', ordine: 410 });
voceContesto({ dove: 'vuoto', id: 'tutto', titolo: 'Seleziona tutto', icona: 'selezionatutto', tasti: 'Ctrl+A', ordine: 310, attiva: () => W.doc.oggetti.length > 0, fai: () => SCORCIATOIE['Ctrl+A'].fai() });
voceContesto({ dove: 'vuoto', id: 'estensioni', titolo: 'Tutto il disegno', icona: 'tutto', tasti: 'Z E', ordine: 410, fai: ctxPannello('zoom', { modo: 'estensioni' }) });
voceContesto({ dove: 'vuoto', comando: 'zoom', titolo: 'Zoom a finestra', ordine: 420 });

// ---------- voci: lucidi, Libreria, linguette ----------
voceContesto({ dove: 'lucido', id: 'corrente', titolo: 'Rendi corrente', icona: 'lucido', ordine: 110, quando: ({ lucido: l }) => W.doc.corrente !== l.id, fai: ({ lucido: l }) => faiComando('lucido', { azione: 'corrente', nome: l.nome }) });
voceContesto({ dove: 'lucido', id: 'isola', comando: 'isola', ordine: 120, argomenti: ({ lucido: l }) => ({ azione: 'isola', lucido: l.nome }) });
voceContesto({ dove: 'lucido', id: 'blocca', titolo: ({ lucido: l }) => (l.bloccato ? 'Sblocca' : 'Blocca'), icona: 'lucchetto', ordine: 130, fai: ({ lucido: l }) => faiComando('lucido', { azione: 'imposta', nome: l.nome, bloccato: !l.bloccato }) });
voceContesto({ dove: 'lucido', id: 'suoi', titolo: 'Seleziona i suoi oggetti', icona: 'seleziona', ordine: 210, attiva: ({ lucido: l }) => l.visibile && W.doc.oggetti.some(o => o.lucido === l.id), fai: ({ lucido: l }) => W.selezione.solo(W.doc.oggetti.filter(o => o.lucido === l.id).map(o => o.id)) });
voceContesto({ dove: 'lucido', id: 'rinomina', titolo: 'Rinomina', icona: 'matita', ordine: 410, fai: ({ lucido: l }) => chiediValore({ titolo: 'Rinomina il lucido', etichetta: 'Nome', valore: l.nome,
  controlla: t => (!t ? 'Manca il nome.' : W.doc.lucidi.some(v => v.id !== l.id && v.nome.toLowerCase() === t.toLowerCase()) ? 'C\'è già un lucido con questo nome.' : ''), fai: t => { if (t !== l.nome) faiComando('lucido', { azione: 'imposta', nome: l.nome, rinomina: t }); } }) });
voceContesto({ dove: 'lucido', id: 'elimina', titolo: 'Elimina', icona: 'cestino', ordine: 420, attiva: ({ lucido: l }) => W.doc.corrente !== l.id, fai: ({ lucido: l }) => faiComando('lucido', { azione: 'elimina', nome: l.nome }) });
voceContesto({ dove: 'libreria', id: 'inserisci', titolo: 'Inserisci', icona: 'blocco', ordine: 110, fai: ({ blocco }) => libInserisci(blocco) });

// Su una linguetta compaiono solo le azioni che il comando TAVOLA sa fare: con il modulo delle tavole ne arrivano altre.
const ctxTavola = azione => ({ tavola }) => !!tavola && comandoTrova('tavola').parametri.azione.valori.includes(azione);
voceContesto({ dove: 'linguetta', id: 'rinomina', titolo: 'Rinomina', icona: 'matita', ordine: 110, quando: d => ctxTavola('cambia')(d) && !!comandoTrova('tavola').parametri.nuovo,
  fai: ({ tavola: t }) => chiediValore({ titolo: 'Rinomina la tavola', etichetta: 'Nome', valore: t.nome, fai: nuovo => { if (nuovo !== t.nome) faiComando('tavola', { azione: 'cambia', nome: t.nome, nuovo }); } }) });
voceContesto({ dove: 'linguetta', id: 'duplica', titolo: 'Duplica', icona: 'copia', ordine: 120, quando: ctxTavola('duplica'), fai: ({ tavola: t }) => faiComando('tavola', { azione: 'duplica', nome: t.nome }) });
[['prima', 'Sposta a sinistra', 0], ['dopo', 'Sposta a destra', 2]].forEach(([id, titolo, passo], i) => voceContesto({ dove: 'linguetta', id, titolo, ordine: 130 + i, quando: d => ctxTavola('sposta')(d) && !!comandoTrova('tavola').parametri.posto,
  attiva: ({ tavola: t }) => W.doc.tavole.indexOf(t) + passo >= 1 && W.doc.tavole.indexOf(t) + passo <= W.doc.tavole.length, fai: ({ tavola: t }) => faiComando('tavola', { azione: 'sposta', nome: t.nome, posto: W.doc.tavole.indexOf(t) + passo }) }));
voceContesto({ dove: 'linguetta', id: 'elimina', titolo: 'Elimina', icona: 'cestino', ordine: 210, quando: ctxTavola('elimina'), fai: ({ tavola: t }) => faiComando('tavola', { azione: 'elimina', nome: t.nome }) });
voceContesto({ dove: 'linguetta', id: 'nuova', titolo: 'Nuova tavola', icona: 'aggiungi', ordine: 220, fai: () => faiComando('tavola', { azione: 'nuova' }) });

// ---------- voci: pulsanti, gruppi, pannelli ----------
voceContesto({ dove: 'pulsante', id: 'avvia', titolo: ({ comando: c }) => comandoTrova(c).titolo, ordine: 10, fai: ({ comando: c }) => dispAvvia(c) });
voceContesto({ dove: 'pulsante', id: 'sposta', ordine: 110, voci: ({ comando: c }) => dispVociPulsante(c).filter(v => !v.separatore) });
voceContesto({ dove: 'gruppo', id: 'sposta', ordine: 110, voci: ({ gruppo }) => dispVociGruppo(gruppo) });
voceContesto({ dove: ['pulsante', 'gruppo'], id: 'aggiungi', titolo: 'Aggiungi un pulsante', ordine: 210, quando: ({ gruppo }) => !dispGruppo(gruppo).raccolto && ctxSenzaPulsante().length > 0,
  sotto: ({ gruppo }) => ctxSenzaPulsante().map(c => ({ titolo: c.titolo, icona: dispIcona(c), tasti: c.sigla, fai: () => dispCambia(dispPulsante(dispAttuale(), c.nome, { gruppo })) })) });
voceContesto({ dove: 'pannello', id: 'sposta', ordine: 110, voci: ({ pannello: id }) => (id === 'tavolozza' && dispASchede() ? [] : dispVociPannello(id)) });
voceContesto({ dove: ['pulsante', 'gruppo', 'pannello'], id: 'personalizza', titolo: 'Personalizza', icona: 'personalizza', ordine: 310, quando: () => !DISP.personalizza, fai: () => dispPersonalizza(true) });
// i comandi che adesso non hanno un pulsante, tolti a mano o nati senza
function ctxSenzaPulsante() { const messi = new Set(dispStrumenti(dispAttuale(), dispASchede() ? 'schede' : 'classica').flatMap(g => g.comandi.map(c => c.nome))); return comandiElenco().filter(c => !messi.has(c.nome)); }
