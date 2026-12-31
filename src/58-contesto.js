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
    if (W.lettura && !v.tocco && !(def && def.tocco && !comandoAmmesso(W, def, { fonte: 'menu' }))) continue;   // con il dito: solo ciò che lì si può fare davvero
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
const CTX_TITOLI = { selezione: 'Oggetti scelti', vuoto: 'Disegno', lucido: 'Lucido', pulsante: 'Pulsante', gruppo: 'Gruppo di pulsanti', pannello: 'Pannello', libreria: 'Blocco', texture: 'Texture', linguetta: 'Tavola', tavola: 'Foglio', finestra: 'Finestra della tavola' };
function ctxMenu(voci, evento, titolo) {
  const sotto = evento.target instanceof Element ? evento.target : null, suo = sotto && sotto.closest('button, [tabindex]') || AREA.sopra, fuoco = document.activeElement;
  menuApri(suo, voci, { punto: [evento.clientX, evento.clientY], titolo, ritorno: fuoco && fuoco !== document.body ? fuoco : suo });
}

// ---------- sul disegno ----------
// ctxDisegno(evento del disegno): a riposo. Su un oggetto non scelto prima lo sceglie; con oggetti scelti vale per loro.
function ctxDisegno(e) {
  if (!dispDesktop()) return;
  if (W.tavola && !W.finestra) return ctxFoglio(e);
  if (W.finestra && !rqContienePunto(tavRq(tavDentro(W)), vistaMondo(tavVistaFoglio(W), e.schermo))) { tavEntra(W, null); return ctxFoglio(e); }   // fuori dalla finestra in cui si è: si torna al foglio
  const id = e.sotto();
  if (id && !W.selezione.elenco().includes(id)) W.selezione.solo([id]);
  const ids = W.selezione.elenco();
  contestoApri(ids.length ? 'selezione' : 'vuoto', ids.length ? { punto: e.punto, ids, oggetto: id, maniglia: manQui(e.mondo) } : { punto: e.punto }, e.originale);
}
// ctxFoglio(evento): sul foglio di una tavola, una finestra (che si sceglie) o il foglio
function ctxFoglio(e) {
  const tavola = tavAperta(W), punto = vistaMondo(tavVistaFoglio(W), e.schermo), sotto = tavola && tavSopra(tavola, punto);
  if (!tavola) return;
  tavScegli(W, sotto ? sotto.id : null);
  if (sotto) contestoApri('finestra', { tavola, finestra: sotto, punto }, e.originale); else contestoApri('tavola', { tavola, punto }, e.originale);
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
  if ((x = trova('.tex-voce[data-texture]'))) return ['texture', { texture: x.dataset.texture }];
  if ((x = trova('#linguette [role="tab"]'))) return ['linguetta', { tavola: W.doc.tavole.find(t => t.id === x.dataset.tavola) || null }];
  if ((x = trova('.tavolo-carta[data-tavola]'))) return ['linguetta', { tavola: W.doc.tavole.find(t => t.id === x.dataset.tavola) || null }];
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
[['taglia-appunti', 210, 'Ctrl+X'], ['copia-appunti', 220, 'Ctrl+C']].forEach(([comando, ordine, tasti]) => voceContesto({ dove: 'selezione', comando, ordine, tasti, argomenti: ({ ids }) => ({ oggetti: ids }) }));
voceContesto({ dove: ['selezione', 'vuoto'], comando: 'incolla', ordine: 230, attiva: () => !!MOD_APPUNTI.dati });
voceContesto({ dove: 'selezione', comando: 'seleziona-simili', ordine: 310 });
voceContesto({ dove: 'selezione', id: 'porta-su', titolo: 'Porta sul lucido', icona: 'lucido', ordine: 320, sotto: ({ ids }) => W.doc.lucidi.map(l => ({ titolo: l.nome, tinta: l.colore, segno: ids.every(id => docOggetto(W.doc, id).lucido === l.id), spenta: l.bloccato, fai: ctxPannello('proprieta', { oggetti: ids, lucido: l.nome }) })) });
voceContesto({ dove: 'selezione', id: 'isola', comando: 'isola', titolo: 'Isola i lucidi', ordine: 330, argomenti: ({ ids }) => ({ azione: 'isola', oggetti: ids }) });
voceContesto({ dove: 'selezione', id: 'nascondi', comando: 'isola', titolo: 'Nascondi i lucidi', icona: 'occhio', ordine: 340, argomenti: ({ ids }) => ({ azione: 'nascondi', oggetti: ids }) });
voceContesto({ dove: ['selezione', 'vuoto', 'lucido'], id: 'mostra', comando: 'isola', titolo: 'Mostra i lucidi nascosti', icona: 'occhio', ordine: 350, quando: () => W.doc.lucidi.some(l => !l.visibile), argomenti: () => ({ azione: 'mostra' }) });
voceContesto({ dove: 'selezione', comando: 'proprieta', ordine: 410 });
// sotto il puntatore c'è un quadratino: i vertici si aggiungono e si tolgono da qui
voceContesto({ dove: 'selezione', id: 'vertice-togli', comando: 'maniglia', titolo: 'Togli questo vertice', icona: 'vertice', ordine: 20, quando: ({ maniglia }) => !!maniglia && !!maniglia.m.togli, argomenti: ({ ids, maniglia }) => ({ oggetti: ids, da: maniglia.m.p, modo: 'togli' }) });
voceContesto({ dove: 'selezione', id: 'vertice-aggiungi', titolo: 'Aggiungi un vertice', icona: 'vertice', ordine: 21, quando: ({ maniglia }) => !!maniglia && MAN_SI_AGGIUNGE(maniglia.m), attiva: () => !W.registro.proposta, fai: ({ maniglia }) => manPrendi(maniglia, true, true) });
// è scelta una legenda sola
[['legenda-aggiungi', 'Aggiungi una voce'], ['legenda-voce', 'Correggi una voce'], ['legenda-imposta', 'Imposta la legenda']].forEach(([comando, titolo], i) => voceContesto({ dove: 'selezione', comando, titolo, ordine: 30 + i, quando: () => !!legScelta() }));
// si disegna dentro la finestra di una tavola
voceContesto({ dove: 'selezione', id: 'nascondi-qui', comando: 'oggettifinestra', titolo: 'Nascondi in questa finestra', icona: 'occhio', ordine: 510, quando: () => !!W.finestra, argomenti: ({ ids }) => ({ azione: 'nascondi', oggetti: ids }) });
voceContesto({ dove: ['selezione', 'vuoto'], id: 'mostra-qui', comando: 'oggettifinestra', titolo: 'Mostra gli oggetti nascosti qui', icona: 'occhio', ordine: 520, quando: () => !!W.finestra && tavDentro(W).nascosti.length > 0, argomenti: () => ({ azione: 'tutti' }) });
voceContesto({ dove: ['selezione', 'vuoto'], id: 'foglio', comando: 'vai', titolo: 'Torna al foglio', icona: 'tavola', ordine: 530, quando: () => !!W.finestra, argomenti: () => ({ dove: 'foglio' }) });
voceContesto({ dove: 'vuoto', id: 'tutto', titolo: 'Seleziona tutto', icona: 'selezionatutto', tasti: 'Ctrl+A', ordine: 310, attiva: () => W.doc.oggetti.length > 0, fai: () => SCORCIATOIE['Ctrl+A'].fai() });
voceContesto({ dove: 'vuoto', id: 'estensioni', tocco: true, titolo: 'Tutto il disegno', icona: 'tutto', tasti: 'Z E', ordine: 410, fai: ctxPannello('zoom', { modo: 'estensioni' }) });
voceContesto({ dove: 'vuoto', comando: 'zoom', titolo: 'Zoom a finestra', ordine: 420 });

// ---------- voci: lucidi, Libreria, linguette ----------
voceContesto({ dove: 'lucido', id: 'corrente', titolo: 'Rendi corrente', icona: 'lucido', ordine: 110, quando: ({ lucido: l }) => W.doc.corrente !== l.id, fai: ({ lucido: l }) => faiComando('lucido', { azione: 'corrente', nome: l.nome }) });
voceContesto({ dove: 'lucido', id: 'isola', comando: 'isola', ordine: 120, argomenti: ({ lucido: l }) => ({ azione: 'isola', lucido: l.nome }) });
voceContesto({ dove: 'lucido', id: 'blocca', titolo: ({ lucido: l }) => (l.bloccato ? 'Sblocca' : 'Blocca'), icona: 'lucchetto', ordine: 130, fai: ({ lucido: l }) => faiComando('lucido', { azione: 'imposta', nome: l.nome, bloccato: !l.bloccato }) });
voceContesto({ dove: 'lucido', id: 'suoi', titolo: 'Seleziona i suoi oggetti', icona: 'seleziona', ordine: 210, attiva: ({ lucido: l }) => l.visibile && W.doc.oggetti.some(o => o.lucido === l.id), fai: ({ lucido: l }) => W.selezione.solo(W.doc.oggetti.filter(o => o.lucido === l.id).map(o => o.id)) });
voceContesto({ dove: 'lucido', id: 'rinomina', titolo: 'Rinomina', icona: 'matita', ordine: 410, fai: ({ lucido: l }) => chiediValore({ titolo: 'Rinomina il lucido', etichetta: 'Nome', valore: l.nome,
  controlla: t => (!t ? 'Manca il nome.' : W.doc.lucidi.some(v => v.id !== l.id && v.nome.toLowerCase() === t.toLowerCase()) ? 'C\'è già un lucido con questo nome.' : ''), fai: t => { if (t !== l.nome) faiComando('lucido', { azione: 'imposta', nome: l.nome, rinomina: t }); } }) });
voceContesto({ dove: 'lucido', id: 'elimina', titolo: 'Elimina', icona: 'cestino', ordine: 420, attiva: ({ lucido: l }) => W.doc.corrente !== l.id, fai: ({ lucido: l }) => faiComando('lucido', { azione: 'elimina', nome: l.nome }) });
// blocco è la chiave della voce nel pannello: il nome di un blocco, oppure linea:siepe, superficie:prato
const ctxSegno = ({ blocco }) => blocco.includes(':'), ctxVoce = ({ blocco }) => libVoceDi(blocco), ctxAltriBlocchi = ({ blocco }) => W.selezione.elenco().map(id => docOggetto(W.doc, id)).filter(o => o && o.tipo === 'inserimento' && o.blocco !== blocco).map(o => o.id);
voceContesto({ dove: 'libreria', id: 'inserisci', titolo: d => (ctxSegno(d) ? 'Disegna' : 'Inserisci'), icona: 'blocco', ordine: 110, quando: d => !!ctxVoce(d), fai: d => libScegli(ctxVoce(d)) });
voceContesto({ dove: 'libreria', id: 'varianti', titolo: 'Varianti', icona: 'libreria', ordine: 120, quando: d => !!ctxVoce(d) && libFratelli(ctxVoce(d)).length > 1, sotto: d => libFratelli(ctxVoce(d)).map(v => ({ titolo: libVarianteTesto(v), segno: v.chiave === d.blocco, fai: () => libScegli(v) })) });
voceContesto({ dove: 'libreria', id: 'sostituisci', comando: 'sostituisciblocco', titolo: 'Al posto dei selezionati', ordine: 130, quando: d => !ctxSegno(d) && ctxAltriBlocchi(d).length > 0, argomenti: d => ({ oggetti: ctxAltriBlocchi(d), blocco: d.blocco }) });
voceContesto({ dove: 'libreria', id: 'preferito', titolo: ({ blocco }) => (libMiei().preferiti.includes(blocco) ? 'Togli dai preferiti' : 'Metti fra i preferiti'), icona: 'stella', ordine: 210, fai: ({ blocco }) => libPreferito(blocco) });
voceContesto({ dove: 'libreria', id: 'tieni', titolo: 'Tieni fra i personali', icona: 'libreriapersonale', ordine: 220, quando: d => !!ctxVoce(d) && ctxVoce(d).categoria === 'disegno', fai: ({ blocco }) => libPersonale({ azione: 'salva', blocco }) });
voceContesto({ dove: 'libreria', id: 'togli', titolo: 'Togli dai personali', icona: 'cestino', ordine: 230, quando: d => !!ctxVoce(d) && ctxVoce(d).categoria === 'personali', fai: ({ blocco }) => { if (LIB_STATO.scelta === blocco) LIB_STATO.scelta = ''; libPersonale({ azione: 'togli', blocco }); } });
// sul disegno, con un solo blocco scelto: le altre misure e gli altri tipi della sua famiglia
const ctxFamiglia = ids => { const o = ids.length === 1 && docOggetto(W.doc, ids[0]), v = o && o.tipo === 'inserimento' && libVoceDi(o.blocco); return v ? libFratelli(v) : []; };
voceContesto({ dove: 'selezione', id: 'variante', titolo: 'Cambia variante', icona: 'sostituisciblocco', ordine: 40, quando: ({ ids }) => ctxFamiglia(ids).length > 1, attiva: () => !ctxSpenta('sostituisciblocco'),
  sotto: ({ ids }) => ctxFamiglia(ids).map(v => ({ titolo: libVarianteTesto(v), segno: docOggetto(W.doc, ids[0]).blocco === v.nome, fai: () => faiComando('sostituisciblocco', { oggetti: ids, blocco: v.nome }, 'menu') })) });

// ---------- voci: linguette e carte del Tavolo ----------
const ctxPosto = t => W.doc.tavole.indexOf(t), ctxTavola = (azione, altro = {}) => ({ tavola: t }) => ({ azione, nome: t.id, ...altro });
const ctxChiediNome = ({ tavola: t }) => chiediValore({ titolo: 'Rinomina la tavola', etichetta: 'Nome', valore: t.nome, controlla: n => (!n ? 'Manca il nome.' : W.doc.tavole.some(v => v.id !== t.id && v.nome.toLowerCase() === n.toLowerCase()) ? 'C\'è già una tavola con questo nome.' : ''),
  fai: nuovo => { if (nuovo !== t.nome) faiComando('tavola', { azione: 'cambia', nome: t.id, nuovo }, 'menu'); } });
const ctxTavolaNuova = () => { const esito = faiComando('tavola', { azione: 'nuova' }, 'menu'); if (esito.ok) tavApri(esito.esito.tavola); };
const ctxSpenta = nome => !!comandoAmmesso(W, comandoTrova(nome), { fonte: 'menu' });   // i comandi che cambiano il disegno, quando è in lettura o con una proposta in attesa
const ctxCe = ({ tavola }) => !!tavola;
voceContesto({ dove: 'linguetta', id: 'apri', titolo: 'Apri', icona: 'tavola', ordine: 10, quando: d => ctxCe(d) && (W.tavola !== d.tavola.id || TAVOLO.aperto), fai: ({ tavola: t }) => tavApri(t.id) });
voceContesto({ dove: ['linguetta', 'tavola'], id: 'rinomina', titolo: 'Rinomina', icona: 'matita', ordine: 410, quando: ctxCe, attiva: () => !ctxSpenta('tavola'), fai: ctxChiediNome });
voceContesto({ dove: ['linguetta', 'tavola'], id: 'duplica', comando: 'tavola', titolo: 'Duplica', icona: 'copia', ordine: 420, quando: ctxCe, argomenti: ctxTavola('duplica') });
[['prima', 'Sposta a sinistra', 0], ['dopo', 'Sposta a destra', 2]].forEach(([id, titolo, passo], i) => voceContesto({ dove: 'linguetta', id, comando: 'tavola', titolo, icona: id === 'dopo' ? 'avanti' : 'indietro', ordine: 430 + i, quando: d => ctxCe(d) && W.doc.tavole.length > 1,
  attiva: ({ tavola: t }) => ctxPosto(t) + passo >= 1 && ctxPosto(t) + passo <= W.doc.tavole.length, argomenti: ({ tavola: t }) => ({ azione: 'sposta', nome: t.id, posto: ctxPosto(t) + passo }) }));
voceContesto({ dove: ['linguetta', 'tavola'], id: 'elimina', comando: 'tavola', titolo: ({ tavola }) => 'Elimina ' + tavola.nome, icona: 'cestino', ordine: 440, quando: ctxCe, argomenti: ctxTavola('elimina') });
voceContesto({ dove: 'linguetta', id: 'nuova', titolo: 'Nuova tavola', icona: 'aggiungi', ordine: 510, attiva: () => !ctxSpenta('tavola'), fai: ctxTavolaNuova });
voceContesto({ dove: ['linguetta', 'tavola'], id: 'stampa', comando: 'stampa', titolo: 'Stampa questa tavola', icona: 'stampa', ordine: 520, quando: ctxCe, argomenti: ({ tavola }) => ({ tavole: tavola.nome }) });
voceContesto({ dove: ['linguetta', 'tavola'], comando: 'tavolo', ordine: 530, quando: () => W.doc.tavole.length > 0 && !TAVOLO.aperto });
voceContesto({ dove: 'tavola', id: 'modello', comando: 'vai', titolo: 'Vai al Modello', icona: 'indietro', ordine: 540, argomenti: () => ({ dove: 'modello' }) });

// ---------- voci: il foglio di una tavola ----------
const ctxCambiaTavola = campi => faiComando('tavola', { azione: 'cambia', ...campi }, 'menu');
voceContesto({ dove: 'tavola', id: 'finestra', titolo: 'Nuova finestra', icona: 'finestra-tavola', ordine: 110, attiva: () => !ctxSpenta('finestratavola'), fai: () => { avviaComando('finestratavola', 'menu'); W.sessione.opzione('Nuova'); } });
voceContesto({ dove: 'tavola', id: 'disposizione', titolo: 'Disponi le finestre', icona: 'disposizione', ordine: 120, attiva: () => !ctxSpenta('tavola'), sotto: ({ tavola: t }) => Object.entries(TAV_DISPOSIZIONI).map(([k, d]) => ({ titolo: d.titolo, segno: t.disposizione === k, fai: () => ctxCambiaTavola({ disposizione: k }) })) });
voceContesto({ dove: 'tavola', id: 'formato', titolo: 'Formato', icona: 'tavola', ordine: 210, attiva: () => !ctxSpenta('tavola'), sotto: ({ tavola: t }) => [...Object.keys(FOGLI).map(n => ({ titolo: n, segno: t.formato === n, fai: () => ctxCambiaTavola({ formato: n }) })), { separatore: true },
  ...['orizzontale', 'verticale'].map(o => ({ titolo: o[0].toUpperCase() + o.slice(1), segno: t.orientamento === o, fai: () => ctxCambiaTavola({ orientamento: o }) }))] });
voceContesto({ dove: 'tavola', id: 'cartiglio', titolo: 'Cartiglio', icona: 'proprieta', ordine: 310, attiva: () => !ctxSpenta('tavola'), sotto: ({ tavola: t }) => [['nessuno', 'Nessuno'], ...tavCartigli(W.doc).map(c => [c.nome, c.titolo])].map(([n, titolo]) => ({ titolo, segno: (t.cartiglio || 'nessuno') === n, fai: () => ctxCambiaTavola({ cartiglio: n }) })) });
voceContesto({ dove: ['tavola', 'linguetta'], id: 'dati', titolo: 'Dati del cartiglio', icona: 'testo', tasti: 'DT', ordine: 320, quando: ctxCe, attiva: () => !ctxSpenta('datitavola'), fai: ({ tavola }) => tavDatiFinestra(tavola.id) });
voceContesto({ dove: 'tavola', comando: 'revisione', titolo: 'Aggiungi una revisione', ordine: 330 });
voceContesto({ dove: 'tavola', id: 'modifica-cartiglio', titolo: 'Modifica il cartiglio', icona: 'matita', ordine: 340, attiva: ({ tavola: t }) => !!t.cartiglio && !ctxSpenta('tavola'), fai: ({ tavola }) => { location.hash = '#cartiglio/' + tavola.id; } });
voceContesto({ dove: 'tavola', comando: 'salvacartiglio', titolo: 'Salva il cartiglio con un nome', ordine: 350, attiva: ({ tavola: t }) => !!t.cartiglio });

// ---------- voci: una finestra della tavola ----------
// I dati dicono quale finestra; com'è adesso si rilegge ogni volta, perché con le spunte il menu resta aperto.
const ctxFin = d => tavFinestra(W.doc.tavole.find(t => t.id === d.tavola.id), d.finestra.id);
const ctxCambiaFin = (d, campi) => faiComando('finestratavola', { azione: 'cambia', tavola: d.tavola.id, finestra: d.finestra.id, ...campi }, 'menu');
const ctxFinArg = (azione, altro = {}) => d => ({ azione, tavola: d.tavola.id, finestra: d.finestra.id, ...altro }), ctxLibera = d => !ctxFin(d).bloccata && !ctxSpenta('finestratavola');
voceContesto({ dove: 'finestra', id: 'entra', comando: 'vai', titolo: 'Entra nella finestra', icona: 'matita', ordine: 110, argomenti: d => ({ dove: 'finestra', tavola: d.tavola.id, finestra: d.finestra.id }) });
voceContesto({ dove: 'finestra', id: 'scala', titolo: d => 'Scala 1:' + tavNumero(ctxFin(d).scala), icona: 'scala', ordine: 210, attiva: ctxLibera, sotto: d => [...TAV_SCALE_COMUNI.map(s => ({ titolo: '1:' + s, segno: ctxFin(d).scala === s, fai: () => ctxCambiaFin(d, { scala: s }) })), { separatore: true },
  { titolo: 'Altra scala', fai: () => chiediValore({ titolo: 'Scala della finestra', etichetta: 'Denominatore: 75 per 1:75', valore: tavNumero(ctxFin(d).scala), controlla: t => (leggiMisura(t) >= 0.1 ? '' : 'Serve un numero da 0,10 in su.'), fai: t => ctxCambiaFin(d, { scala: leggiMisura(t) }) }) }] });
voceContesto({ dove: 'finestra', id: 'adatta', comando: 'finestratavola', titolo: 'Adatta al disegno', icona: 'tutto', ordine: 220, attiva: d => !ctxFin(d).bloccata, argomenti: ctxFinArg('adatta') });
voceContesto({ dove: 'finestra', id: 'angolo', titolo: 'Ruota il disegno', icona: 'ruota', ordine: 230, attiva: ctxLibera, sotto: d => [...[0, 90, 180, 270].map(a => ({ titolo: passoGradi(a), segno: ctxFin(d).angolo === a, fai: () => ctxCambiaFin(d, { angolo: a }) })), { separatore: true },
  { titolo: 'Altro angolo', fai: () => chiediValore({ titolo: 'Rotazione nella finestra', etichetta: 'Gradi', valore: tavNumero(ctxFin(d).angolo), controlla: t => (Number.isFinite(leggiAngolo(t)) ? '' : 'Serve un numero, per esempio 12,50.'), fai: t => ctxCambiaFin(d, { angolo: leggiAngolo(t) }) }) }] });
voceContesto({ dove: 'finestra', id: 'spunte', ordine: 310, voci: d => [['bordo', 'Bordo'], ['bloccata', 'Inquadratura bloccata'], ['sottofondi', 'Sottofondi']].map(([campo, titolo]) => ({ titolo, spunta: !!ctxFin(d)[campo], spenta: ctxSpenta('finestratavola'), fai: () => ctxCambiaFin(d, { [campo]: !ctxFin(d)[campo] }) })) });
voceContesto({ dove: 'finestra', id: 'lucidi', titolo: 'Lucidi in questa finestra', icona: 'lucido', ordine: 410, attiva: () => !ctxSpenta('lucidifinestra'), sotto: d => [
  ...W.doc.lucidi.map(l => { const spento = ctxFin(d).spenti.includes(l.id); return { titolo: l.nome, tinta: l.colore, spunta: !spento && l.visibile, spenta: !l.visibile, fai: () => faiComando('lucidifinestra', { ...ctxFinArg(spento ? 'accendi' : 'spegni')(d), lucidi: l.nome }, 'menu') }; }), { separatore: true },
  { titolo: 'Accendi tutti', spenta: !ctxFin(d).spenti.length, fai: () => faiComando('lucidifinestra', ctxFinArg('tutti')(d), 'menu') }] });
voceContesto({ dove: 'finestra', id: 'nascosti', comando: 'oggettifinestra', titolo: 'Mostra gli oggetti nascosti', icona: 'occhio', ordine: 420, quando: d => ctxFin(d).nascosti.length > 0, argomenti: ctxFinArg('tutti') });
voceContesto({ dove: 'finestra', id: 'rinomina', titolo: 'Rinomina', icona: 'matita', ordine: 510, attiva: () => !ctxSpenta('finestratavola'), fai: d => chiediValore({ titolo: 'Rinomina la finestra', etichetta: 'Nome', valore: ctxFin(d).nome, fai: nome => ctxCambiaFin(d, { nome }) }) });
voceContesto({ dove: 'finestra', id: 'duplica', comando: 'finestratavola', titolo: 'Duplica', icona: 'copia', ordine: 520, argomenti: ctxFinArg('duplica') });
voceContesto({ dove: 'finestra', id: 'elimina', comando: 'finestratavola', titolo: 'Elimina', icona: 'cestino', tasti: 'Canc', ordine: 530, argomenti: ctxFinArg('elimina') });

// ---------- voci: pulsanti, gruppi, pannelli ----------
voceContesto({ dove: 'pulsante', id: 'avvia', titolo: ({ comando: c }) => comandoTrova(c).titolo, ordine: 10, fai: ({ comando: c }) => dispAvvia(c) });
voceContesto({ dove: 'pulsante', id: 'sposta', ordine: 110, voci: ({ comando: c }) => dispVociPulsante(c).filter(v => !v.separatore) });
voceContesto({ dove: 'gruppo', id: 'sposta', ordine: 110, voci: ({ gruppo }) => dispVociGruppo(gruppo) });
voceContesto({ dove: ['pulsante', 'gruppo'], id: 'aggiungi', titolo: 'Aggiungi un pulsante', ordine: 210, quando: ({ gruppo }) => !dispGruppo(gruppo).raccolto && ctxSenzaPulsante().length > 0,
  sotto: ({ gruppo }) => ctxSenzaPulsante().map(c => ({ titolo: c.titolo, icona: dispIcona(c), tasti: c.sigla, fai: () => dispCambia(dispPulsante(dispAttuale(), c.nome, { gruppo })) })) });
voceContesto({ dove: 'pannello', id: 'sposta', ordine: 110, voci: ({ pannello: id }) => (id === 'tavolozza' && dispASchede() ? [] : dispVociPannello(id)) });
voceContesto({ dove: ['pulsante', 'gruppo', 'pannello'], id: 'personalizza', titolo: 'Personalizza', icona: 'personalizza', ordine: 310, quando: () => !DISP.personalizza, fai: () => dispPersonalizza(true) });
// i comandi che adesso non hanno un pulsante, tolti a mano o nati senza
function ctxSenzaPulsante() { const messi = new Set(dispStrumenti(dispAttuale(), dispASchede() ? 'schede' : 'classica').flatMap(g => g.comandi.map(c => c.nome).filter(n => !g.altri.includes(n)))); return comandiElenco().filter(c => !messi.has(c.nome)); }
