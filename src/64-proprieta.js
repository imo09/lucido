// PANNELLO PROPRIETÀ, modificabile, con il filtro della selezione. Sostituisce il pannello di sola lettura del nucleo (stesso id).
// Ogni valore è un pulsante: un clic lo apre per scriverci, oppure apre l'elenco delle scelte. Ogni modifica è il comando PROPRIETA
// (64-filtro-comandi.js), quindi passa dal registro: si annulla e si ritrova nella storia. Il filtro è il comando FILTRO.
// Con più oggetti selezionati: conteggio per tipo e per lucido, Tieni e Togli per ognuno, e una riga per filtrare per proprietà.

Object.assign(ICONE, {
  filtro: 'M4 5h16l-6 7.5V19l-4-2v-4.5z',
  simili: 'M4 4h7v7H4zM13 13h7v7h-7zM15 6h4M6 17h4',
  proprieta: 'M4 6h3M11 6h9M4 12h9M17 12h3M4 18h5M13 18h7M9 4v4M15 10v4M11 16v4'
});

const FILTRO_PANNELLO = { cosa: 'colore', valore: '' };   // la riga "per proprietà": resta com'è quando il pannello si ridisegna
const FILTRO_COSE = [['colore', 'Colore'], ['lunghezzaOltre', 'Lunghezza oltre'], ['lunghezzaSotto', 'Lunghezza sotto'], ['raggioOltre', 'Raggio oltre'], ['raggioSotto', 'Raggio sotto'], ['testo', 'Scritta che contiene']];

// propScrivi(ids, argomenti) -> true se il comando è riuscito. Un errore diventa un avviso e il pannello torna com'era.
function propScrivi(ids, argomenti) {
  const esito = faiComando('proprieta', { oggetti: ids, ...argomenti }, 'pannello');
  if (!esito.ok) pannelliAggiorna('selezione');
  return esito.ok;
}
// propApri(pulsante, riga, ids): al posto del pulsante un campo con il valore di adesso. Invio scrive, Esc lascia, uscire dal campo scrive se è cambiato.
function propApri(pulsante, riga, ids) {
  const prima = riga.vari ? '' : riga.testo;
  let chiuso = false;
  const chiudi = (scrivi, conFuoco) => {
    if (chiuso) return;
    chiuso = true;
    const testo = campo.value.trim();
    if (scrivi && testo !== prima.trim() && (testo || riga.tipo === 'testo')) propScrivi(ids, { campo: riga.chiave, valore: campo.value });
    else if (campo.isConnected) campo.replaceWith(pulsante);
    const nuovo = document.getElementById(pulsante.id);
    if (conFuoco && nuovo) nuovo.focus();
  };
  const lungo = riga.tipo === 'testo' && ids.every(id => ['paragrafo', 'direttrice'].includes((docOggetto(W.doc, id) || {}).tipo));   // più righe: Maiusc+Invio va a capo
  const campo = el(lungo ? 'textarea.prop-campo.prop-lungo' : 'input.prop-campo', { ...(lungo ? { rows: '4', testo: prima } : { type: 'text', value: prima }), id: 'prop-campo-' + riga.chiave, placeholder: riga.vari ? 'vari' : '', autocomplete: 'off', spellcheck: 'false', 'aria-label': riga.titolo,
    onkeydown: e => { if (e.key === 'Enter' && !(lungo && e.shiftKey)) { e.preventDefault(); chiudi(true, true); } else if (e.key === 'Escape') { e.stopPropagation(); chiudi(false, true); } },
    onblur: () => chiudi(true, false) });
  pulsante.replaceWith(campo);
  campo.focus(); campo.select();
}
// propScelte(riga, doc) -> le voci del menu per i dati che si scelgono da un elenco, o null se il dato si scrive
function propScelte(riga, doc) {
  const voce = (titolo, argomenti, altro = {}) => ({ titolo, argomenti, ...altro });
  if (riga.chiave === 'lucido') return doc.lucidi.map(l => voce(l.nome, { lucido: l.id }, { tinta: l.colore, segno: riga.valore === l.id, spenta: l.bloccato }));
  if (riga.chiave === 'colore') return [voce('da lucido', { colore: PROP_DA_LUCIDO }, { segno: !riga.vari && !riga.valore }), ...INCHIOSTRI.map(nome => voce(nome, { colore: nome }, { tinta: nome, segno: riga.valore === nome }))];
  if (riga.chiave === 'tipoLinea') return [voce('da lucido', { tipoLinea: PROP_DA_LUCIDO }, { segno: !riga.vari && !riga.valore }), ...TIPI_LINEA.map(nome => voce(nome, { tipoLinea: nome }, { segno: riga.valore === nome }))];
  if (riga.chiave === 'penna') return [voce('da lucido', { penna: 0 }, { segno: !riga.vari && !riga.valore }), ...PENNE.map(mm => voce(misura(mm) + ' mm', { penna: mm }, { segno: riga.valore === mm }))];
  if (riga.scelte) return riga.scelte.map(v => voce(v, { campo: riga.chiave, valore: v }, { segno: riga.valore === v }));
  if (riga.tipo === 'scelta') return riga.valori.map(v => voce(String(v), { campo: riga.chiave, valore: String(v) }, { segno: riga.valore === v }));
  if (riga.tipo === 'booleano') return [true, false].map(v => voce(v ? 'sì' : 'no', { campo: riga.chiave, valore: v ? 'sì' : 'no' }, { segno: riga.valore === v }));
  return null;
}
// propRiga(riga, ids, doc) -> la riga del pannello: nome e valore. Il valore si legge nel testo del pulsante, come prima si leggeva nella riga.
function propRiga(riga, ids, doc) {
  if (!riga.modificabile) return el('div.prop', { 'data-prop': riga.chiave }, el('dt', { testo: riga.titolo }), el('dd', { testo: riga.testo, title: riga.testo }));
  const scelte = riga.chiave === 'texture' || riga.chiave === 'superficie' ? texMenuScelte(ids) : propScelte(riga, doc);
  const pulsante = el('button.prop-valore', { type: 'button', id: 'prop-' + riga.chiave, testo: riga.testo, title: riga.testo, 'aria-label': riga.titolo + ': ' + (riga.testo || 'vuoto') + ', cambia', 'aria-haspopup': scelte ? 'menu' : false, 'data-vari': riga.vari ? 'si' : false,
    onclick: () => (scelte ? menuApri(pulsante, scelte.map(s => (s.argomenti ? { ...s, fai: () => propScrivi(ids, s.argomenti) } : s))) : propApri(pulsante, riga, ids)) });
  return el('div.prop', { 'data-prop': riga.chiave }, el('dt', { testo: riga.titolo }), el('dd', {}, pulsante));
}

// filtroFai(azione, criteri): il comando FILTRO sulla selezione di adesso, da un pulsante del pannello
const filtroFai = (azione, criteri) => faiComando('filtro', { azione, ...criteri }, 'pannello');
// filtroPannello(conto): il filtro della selezione. Le righe per tipo e per lucido ci sono solo quando ce n'è più d'uno.
function filtroPannello(conto) {
  const riga = (genere, chiave, nome, quanti, criteri) => el('div.filtro-riga', { 'data-filtro': genere + '-' + chiave }, el('span.filtro-nome', { testo: quanti + ' ' + nome, title: quanti + ' ' + nome }),
    el('button.bo', { type: 'button', id: `filtro-tieni-${genere}-${chiave}`, testo: 'Tieni', 'aria-label': 'Tieni solo ' + nome, title: 'Tieni solo ' + nome, onclick: () => filtroFai('tieni', criteri) }),
    el('button.bo', { type: 'button', id: `filtro-escludi-${genere}-${chiave}`, testo: 'Togli', 'aria-label': 'Togli ' + nome, title: 'Togli ' + nome + ' dalla selezione', onclick: () => filtroFai('escludi', criteri) }));
  const colori = conto.colori.map(c => c.nome), stato = FILTRO_PANNELLO, eColore = stato.cosa === 'colore';
  const valore = () => (eColore ? (colori.includes(stato.valore) ? stato.valore : colori[0]) : stato.valore.trim());
  const perProprieta = azione => { if (valore() === '') return void avviso('Scrivi il valore con cui filtrare'); filtroFai(azione, { [stato.cosa]: valore() }); };
  return el('div.filtro', { role: 'group', 'aria-label': 'Filtro della selezione' },
    conto.tipi.length > 1 && [el('h3', { testo: 'Per tipo' }), ...conto.tipi.map(v => riga('tipo', v.tipo, v.nome, v.quanti, { tipo: v.tipo }))],
    conto.lucidi.length > 1 && [el('h3', { testo: 'Per lucido' }), ...conto.lucidi.map(v => riga('lucido', v.id, 'su ' + v.nome, v.quanti, { lucido: v.id }))],
    el('h3', { testo: 'Per proprietà' }),
    el('div.filtro-riga', {},
      el('select.filtro-scelta', { id: 'filtro-cosa', 'aria-label': 'Proprietà con cui filtrare', onchange: e => { stato.cosa = e.target.value; stato.valore = ''; pannelliAggiorna('selezione'); } },
        FILTRO_COSE.map(([v, titolo]) => el('option', { value: v, testo: titolo, selected: v === stato.cosa }))),
      eColore ? el('select.filtro-valore', { id: 'filtro-valore', 'aria-label': 'Colore', onchange: e => { stato.valore = e.target.value; } }, colori.map(c => el('option', { value: c, testo: c, selected: c === valore() })))
        : el('input.filtro-valore', { id: 'filtro-valore', type: 'text', value: stato.valore, autocomplete: 'off', spellcheck: 'false', placeholder: stato.cosa === 'testo' ? 'parole' : '0,10', 'aria-label': stato.cosa === 'testo' ? 'Parole contenute' : 'Misura in metri',
          oninput: e => { stato.valore = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); perProprieta('tieni'); } } }),
      el('button.bo', { type: 'button', id: 'filtro-tieni', testo: 'Tieni', 'aria-label': 'Tieni solo gli oggetti con questa proprietà', title: 'Tieni solo gli oggetti con questa proprietà', onclick: () => perProprieta('tieni') }),
      el('button.bo', { type: 'button', id: 'filtro-escludi', testo: 'Togli', 'aria-label': 'Togli gli oggetti con questa proprietà', title: 'Togli gli oggetti con questa proprietà', onclick: () => perProprieta('escludi') })));
}

// propFinestra(tavola, finestra): la finestra scelta sul foglio è ciò che è selezionato. La scala si cambia qui; il resto sta nel pannello Tavola.
function propFinestra(t, f) {
  const riga = (k, v) => el('div.prop', {}, el('dt', { testo: k }), el('dd', {}, v)), scala = el('button.prop-valore', { type: 'button', id: 'prop-finestra-scala', testo: '1:' + tavNumero(f.scala), 'aria-haspopup': 'menu', 'aria-label': 'Scala 1:' + tavNumero(f.scala) + ', cambia', disabled: f.bloccata || !!comandoAmmesso(W, comandoTrova('finestratavola'), { fonte: 'pannello' }),
    onclick: () => menuApri(scala, tavVociScala(() => f, s => faiComando('finestratavola', { azione: 'cambia', tavola: t.id, finestra: f.id, scala: s }, 'pannello'))) });
  return [el('p.pannello-nota', { testo: t.nome + ', ' + tavNomeFinestra(t, f) }), el('dl', {}, riga('Scala', scala), riga('Misure', misura(f.largo) + ' x ' + misura(f.alto) + ' mm'), riga('Posizione', coppia([f.x, f.y]) + ' mm'),
    riga('Rotazione', gradi(f.angolo)), riga('Inquadratura', f.bloccata ? 'bloccata' : 'libera'))];
}

pannello({
  id: 'proprieta', titolo: 'Proprietà', ordine: 20, aiuto: 'proprieta', ascolta: ['documento', 'selezione', 'aperto', 'proposta', 'tavola'],
  azioni: () => W.selezione.quanti() > 0 && [
    el('button.bq', { type: 'button', id: 'prop-simili', 'aria-label': 'Seleziona simili (SS)', title: 'Seleziona simili (SS)', 'data-comando': 'seleziona-simili', onclick: () => avviaComando('seleziona-simili', 'pannello') }, icona('simili')),
    el('button.bq', { type: 'button', id: 'prop-filtro', 'aria-label': 'Filtro (FI)', title: 'Filtro (FI)', 'data-comando': 'filtro', onclick: () => avviaComando('filtro', 'pannello') }, icona('filtro'))],
  disegna: () => {
    const doc = W.doc, scelti = W.selezione.elenco().map(id => docOggetto(doc, id)).filter(Boolean), ids = scelti.map(o => o.id);
    const dato = (k, v) => el('div.prop', {}, el('dt', { testo: k }), el('dd', { testo: v, title: v }));
    const fin = W.tavola && !W.finestra && W.scelta && tavFinestra(tavAperta(W), W.scelta);
    if (fin) return propFinestra(tavAperta(W), fin);
    if (!scelti.length) return [el('p.pannello-nota', { testo: 'Nessun oggetto selezionato' }),
      el('dl', {}, dato('Disegno', doc.nome), dato('Oggetti', String(doc.oggetti.length)), dato('Scala', '1:' + doc.scala), dato('Unità', 'metri'))];
    const righe = el('dl', {}, scelti.length === 1 && dato('Id', ids[0]), ...propRighe(doc, scelti).map(r => propRiga(r, ids, doc)));
    if (scelti.length === 1) return [el('p.pannello-nota', { testo: oggettoDescrivi(doc, scelti[0]) }), righe];
    const conto = filtroConteggio(doc, ids);
    return [el('p.pannello-nota', { testo: conta(scelti.length, 'oggetto selezionato', 'oggetti selezionati') }),
      el('p.filtro-conteggio', { id: 'filtro-conteggio', testo: conto.testo }), filtroPannello(conto), righe];
  }
});

voceMenu({ menu: 'Modifica', comando: 'seleziona', titolo: 'Seleziona con un riquadro', dentro: 'selezione', ordine: 62 });
voceMenu({ menu: 'Modifica', comando: 'filtro', titolo: 'Filtra la selezione', dentro: 'selezione', ordine: 64 });
voceMenu({ menu: 'Modifica', comando: 'seleziona-simili', dentro: 'selezione', ordine: 66 });
voceMenu({ menu: 'Modifica', comando: 'proprieta', titolo: 'Cambia le proprietà', ordine: 68 });
