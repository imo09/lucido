// COMANDI DI SELEZIONE E PROPRIETÀ: seleziona (riquadro), filtro, seleziona-simili, proprieta. Non toccano la pagina: si provano con node.
// La logica sta in 34-filtro.js; qui ci sono le registrazioni, nei tre modi: guidato, in un colpo con gli argomenti, descritto per l'assistente.
// I primi tre non cambiano il disegno ma solo la selezione: sono di sola lettura, quindi passano sopra a un comando in corso
// (per esempio mentre CANCELLA chiede che cosa cancellare) e poi lo lasciano riprendere.

gruppoComandi({ id: 'selezione', titolo: 'Selezione', ordine: 25 });

// filtroEsito(ctx, ids, come): scrive la selezione e prepara l'esito comune ai comandi di selezione
function filtroEsito(ctx, ids, come) {
  ctx.selezione.solo(ids);
  const conto = filtroConteggio(ctx.doc, ids);
  return { selezionati: ids, quanti: ids.length, conteggio: conto.testo,
    messaggio: (come ? come + ': ' : '') + (ids.length ? conta(ids.length, 'oggetto selezionato', 'oggetti selezionati') + ' (' + conto.testo + ')' : 'nessun oggetto selezionato') };
}

// ---------- SELEZIONA: il riquadro fra due angoli, come con il mouse ----------
comando({
  nome: 'seleziona', sigla: 'SE', alias: ['SELECT', 'RIQUADRO'], titolo: 'Seleziona', gruppo: 'selezione', ordine: 10, solaLettura: true,
  parametri: {
    da: { tipo: 'punto', descrizione: 'Primo angolo del riquadro' },
    a: { tipo: 'punto', descrizione: 'Angolo opposto del riquadro' },
    modo: { tipo: 'scelta', valori: ['verso', 'finestra', 'interseca'], predefinito: 'verso', descrizione: 'finestra: solo gli oggetti tutti dentro; interseca: tutti quelli toccati; verso: finestra se il secondo angolo sta a destra del primo, interseca se sta a sinistra' },
    azione: { tipo: 'scelta', valori: ['sostituisci', 'aggiungi', 'togli'], predefinito: 'sostituisci', descrizione: 'sostituisci: i pescati diventano la selezione; aggiungi: si uniscono alla selezione; togli: escono dalla selezione' }
  },
  aiuto: {
    breve: 'Seleziona gli oggetti con un riquadro fra due angoli. Da sinistra a destra prende solo quelli tutti dentro, da destra a sinistra tutti quelli toccati.',
    passi: ['Indica il primo angolo, con un clic o scrivendo le coordinate.', 'Indica l\'angolo opposto: a destra del primo per la finestra, a sinistra per interseca.'],
    opzioni: 'Finestra e Interseca fissano il modo qualunque sia il verso. Aggiungi e Togli lavorano sulla selezione che c\'è già.',
    esempio: 'SE 0;0 5;4 Invio',
    attenzione: 'Con il mouse non serve il comando: basta trascinare, o fare due clic, in un punto vuoto del disegno. Gli oggetti dei lucidi nascosti o bloccati non si prendono.'
  },
  esegui(ctx, { da, a, modo, azione }) {
    if (pUguali(da, a)) throw erroreUtente('Seleziona: servono due angoli diversi');
    const pesca = riqPesca(ctx.doc, da, a, { modo }), prima = ctx.selezione.elenco(), via = new Set(pesca.ids);
    const ids = azione === 'aggiungi' ? [...new Set([...prima, ...pesca.ids])] : azione === 'togli' ? prima.filter(id => !via.has(id)) : pesca.ids;
    return { ...filtroEsito(ctx, ids, pesca.modo === 'finestra' ? 'Finestra' : 'Interseca'), modo: pesca.modo, pescati: pesca.ids };
  },
  *guida(ctx) {
    let modo = 'verso', azione = 'sostituisci', da;
    for (;;) {
      da = yield chiedi.punto('Primo angolo', { opzioni: ['Finestra', 'Interseca', 'Aggiungi', 'Togli'] });
      if (!da.opzione) break;
      if (da.opzione === 'Finestra' || da.opzione === 'Interseca') modo = da.opzione.toLowerCase(); else azione = da.opzione.toLowerCase();
    }
    const a = yield chiedi.punto('Angolo opposto', { anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
    ctx.esegui({ da, a, modo, azione });
  }
});

// ---------- FILTRO: tiene, toglie o cerca per tipo, lucido e proprietà ----------
comando({
  nome: 'filtro', sigla: 'FI', alias: ['FILTER', 'FILTRA'], titolo: 'Filtro', gruppo: 'selezione', icona: 'filtro', ordine: 20, solaLettura: true,
  parametri: {
    azione: { tipo: 'scelta', valori: FILTRO_AZIONI, predefinito: 'seleziona', descrizione: 'seleziona: cerca in tutto il disegno e sostituisce la selezione; aggiungi: cerca e aggiunge alla selezione; tieni: della selezione restano solo gli oggetti che corrispondono; escludi: dalla selezione escono gli oggetti che corrispondono' },
    tipo: { tipo: 'testo', facoltativo: true, descrizione: 'Il tipo di oggetto, per esempio cerchio; più tipi si separano con una virgola' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui stanno gli oggetti' },
    colore: { tipo: 'scelta', valori: INCHIOSTRI, facoltativo: true, descrizione: 'L\'inchiostro con cui l\'oggetto si disegna: il suo, altrimenti quello del lucido' },
    lunghezzaOltre: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Solo gli oggetti più lunghi di questa misura (metri)' },
    lunghezzaSotto: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Solo gli oggetti più corti di questa misura (metri)' },
    raggioOltre: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Solo cerchi e archi con il raggio maggiore di questa misura (metri)' },
    raggioSotto: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Solo cerchi e archi con il raggio minore di questa misura (metri)' },
    testo: { tipo: 'testo', facoltativo: true, descrizione: 'Solo gli oggetti la cui scritta contiene queste parole' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti fra cui cercare; se mancano, tutto il disegno (seleziona, aggiungi) o la selezione (tieni, escludi)' }
  },
  aiuto: {
    breve: 'Sceglie gli oggetti per tipo, lucido, colore, lunghezza, raggio o scritta. Cerca in tutto il disegno, oppure restringe la selezione che c\'è già.',
    passi: ['Scegli l\'azione: Seleziona, Aggiungi, Tieni, Escludi.', 'Scegli un criterio e dai il suo valore: Tipo, Lucido, Colore, Misura (la lunghezza), Raggio, Scritta.', 'Aggiungi altri criteri, poi Invio a vuoto per applicare.'],
    opzioni: 'Seleziona e Aggiungi cercano fra tutti gli oggetti dei lucidi visibili e non bloccati. Tieni ed Escludi lavorano sulla selezione. Misura e Raggio chiedono Oltre o Sotto e poi la misura.',
    esempio: 'FI S T cerchio L IMPIANTI R S 0,10 Invio',
    attenzione: 'I criteri valgono tutti insieme. Un oggetto che non ha la misura chiesta, per esempio un testo quando si filtra per raggio, non corrisponde.'
  },
  esegui(ctx, { azione, oggetti, ...grezzi }) {
    const criteri = filtroCriteri(ctx.doc, grezzi), scelta = filtroScegli(ctx.doc, ctx.selezione, azione, criteri, oggetti || null);
    const come = { seleziona: 'Filtro', tieni: 'Filtro', aggiungi: 'Filtro, aggiunti ' + scelta.trovati.length, escludi: 'Filtro, tolti ' + scelta.trovati.length }[azione];
    return { ...filtroEsito(ctx, scelta.ids, come), trovati: scelta.trovati, criteri: filtroDescrivi(ctx.doc, criteri) };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Azione', ['Seleziona', 'Aggiungi', 'Tieni', 'Escludi'], { predefinito: ctx.selezione.quanti() ? 'Tieni' : 'Seleziona' })).toLowerCase();
    const argomenti = { azione }, presenti = [...new Set(ctx.doc.oggetti.map(o => o.tipo))].filter(t => TIPI[t]);
    for (let dati = 0; ; dati++) {
      const cosa = yield chiedi.opzione('Criterio', ['Tipo', 'Lucido', 'Colore', 'Misura', 'Raggio', 'Scritta'], { facoltativo: dati > 0 || azione === 'seleziona' });
      if (cosa === null) break;
      if (cosa === 'Tipo') argomenti.tipo = yield chiedi.opzione('Tipo', presenti.length ? presenti : Object.keys(TIPI));
      else if (cosa === 'Lucido') argomenti.lucido = yield chiedi.testo('Nome del lucido');
      else if (cosa === 'Colore') argomenti.colore = yield chiedi.opzione('Colore', INCHIOSTRI);
      else if (cosa === 'Scritta') argomenti.testo = yield chiedi.testo('Parole contenute');
      else {
        const verso = yield chiedi.opzione(cosa === 'Raggio' ? 'Raggio' : 'Lunghezza', ['Oltre', 'Sotto']);
        argomenti[(cosa === 'Raggio' ? 'raggio' : 'lunghezza') + verso] = yield chiedi.numero('Misura in metri', { min: 0 });
      }
    }
    ctx.esegui(argomenti);
  }
});

// ---------- SELEZIONA-SIMILI: tutti gli oggetti dello stesso tipo e dello stesso lucido dei campioni ----------
comando({
  nome: 'seleziona-simili', sigla: 'SS', alias: ['SIMILI', 'SELECTSIMILAR'], titolo: 'Seleziona simili', gruppo: 'selezione', icona: 'simili', ordine: 30, solaLettura: true,
  parametri: {
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti campione; se mancano, quelli selezionati', invito: 'Seleziona gli oggetti campione' },
    criterio: { tipo: 'scelta', valori: FILTRO_SIMILI, predefinito: 'tipo-e-lucido', descrizione: 'tipo-e-lucido: stesso tipo sullo stesso lucido; tipo: stesso tipo su qualsiasi lucido; lucido: qualsiasi oggetto dello stesso lucido' }
  },
  aiuto: {
    breve: 'Seleziona tutti gli oggetti dello stesso tipo e dello stesso lucido di quelli già scelti.',
    passi: ['Seleziona uno o più oggetti campione.', 'Scrivi SS e Invio: si aggiungono tutti gli oggetti simili.'],
    opzioni: 'In un colpo, criterio vale tipo-e-lucido, tipo oppure lucido.',
    esempio: 'SS Invio',
    attenzione: 'Se nulla è selezionato il comando chiede i campioni: fai clic sugli oggetti, poi Invio. Gli oggetti dei lucidi nascosti o bloccati non si prendono.'
  },
  esegui(ctx, { oggetti, criterio }) {
    const campioni = oggetti || ctx.selezione.elenco();
    if (!campioni.length) throw erroreUtente('Seleziona simili: prima scegli almeno un oggetto campione', 'vuoto');
    return filtroEsito(ctx, filtroSimili(ctx.doc, campioni, criterio), 'Simili');
  },
  *guida(ctx) {
    const campioni = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona gli oggetti campione');
    ctx.esegui({ oggetti: campioni });
  }
});

// ---------- PROPRIETA: cambia lucido, colore e i dati propri degli oggetti. È il comando che usa il pannello Proprietà ----------
// propTesto('{"raggio":0.5}') -> { raggio: 0.5 }: il parametro campi, che arriva come testo JSON
function propTesto(testo) {
  let dati;
  try { dati = JSON.parse(testo); } catch (e) { dati = null; }
  if (!dati || typeof dati !== 'object' || Array.isArray(dati)) throw erroreUtente('"campi": serve un oggetto JSON scritto come testo, per esempio {"raggio": 0.5}', 'argomento');
  return dati;
}
const PROP_DA_LUCIDO = 'da-lucido';
comando({
  nome: 'proprieta', sigla: 'PR', alias: ['CH', 'CAMBIA', 'PROPS'], titolo: 'Proprietà', gruppo: 'modifica', icona: 'proprieta', ordine: 90,
  parametri: {
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti da cambiare; se mancano, quelli selezionati', invito: 'Seleziona gli oggetti da cambiare' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui portare gli oggetti' },
    colore: { tipo: 'scelta', valori: [...INCHIOSTRI, PROP_DA_LUCIDO], facoltativo: true, descrizione: 'L\'inchiostro degli oggetti; da-lucido: tornano a prendere il colore dal loro lucido' },
    tipoLinea: { tipo: 'scelta', valori: [...TIPI_LINEA, PROP_DA_LUCIDO], facoltativo: true, descrizione: 'Il tipo di linea; da-lucido: quello del lucido' },
    penna: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Lo spessore della penna sulla carta, in millimetri; 0: quello del lucido' },
    campo: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome di un dato proprio del tipo: da, a, centro, raggio, testo, altezza, angolo, pos, spessore e così via' },
    valore: { tipo: 'testo', facoltativo: true, descrizione: 'Il nuovo valore di campo, scritto come testo: una misura (0,50), un punto (4,40;2, oppure @0;1 per spostarlo da dov\'è), un angolo (45), un testo' },
    campi: { tipo: 'testo', facoltativo: true, descrizione: 'Più dati insieme, come oggetto JSON scritto in un testo: {"centro": [2, 2], "raggio": 0.5}' }
  },
  aiuto: {
    breve: 'Cambia lucido, colore, tipo di linea, penna e i dati propri degli oggetti scelti: estremi, centro, raggio, testo, altezza.',
    passi: ['Seleziona gli oggetti, se non lo sono già, e premi Invio.', 'Scegli che cosa cambiare: i dati comuni a tutti gli oggetti scelti sono le opzioni.', 'Dai il nuovo valore, scrivendo o con un clic sul disegno.', 'Cambia altro, oppure Invio a vuoto per finire.'],
    opzioni: 'lucido, colore, tipoLinea e penna valgono per ogni oggetto. Gli altri dati dipendono dal tipo: per una linea da e a, per un cerchio centro e raggio, per un testo pos, testo, altezza, angolo.',
    esempio: 'PR raggio 0,50 Invio',
    attenzione: 'Tutte le modifiche di un comando sono un solo passo di Annulla. Gli oggetti dei lucidi bloccati restano come sono. Nel pannello Proprietà si fa lo stesso con un clic sul valore.'
  },
  esegui(ctx, { oggetti, lucido, colore, tipoLinea, penna, campo, valore, campi }) {
    const scelti = oggetti || ctx.selezione.elenco();
    if (!scelti.length) throw erroreUtente('Proprietà: nessun oggetto scelto', 'vuoto');
    if ((campo === undefined) !== (valore === undefined)) throw erroreUtente('Proprietà: campo e valore vanno dati insieme', 'argomento');
    const dati = { ...(campi !== undefined ? propTesto(campi) : {}), ...(campo !== undefined ? { [campo.trim()]: valore } : {}) };
    const esito = propCambia(ctx.doc, ctx.t, scelti, { lucido, colore, tipoLinea, penna, campi: dati });
    return { cambiati: esito.cambiati, bloccati: esito.bloccati, senza: esito.senza,
      messaggio: conta(esito.cambiati.length, 'oggetto cambiato', 'oggetti cambiati') + ': ' + esito.cosa.join(', ')
        + (esito.bloccati ? ', ' + esito.bloccati + ' su lucidi bloccati' : '') + (esito.senza ? ', ' + esito.senza + ' senza quel dato' : '') };
  },
  *guida(ctx) {
    const scelti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona gli oggetti da cambiare');
    for (let fatte = 0; ;) {
      const righe = propRighe(ctx.doc, scelti.map(id => docOggetto(ctx.doc, id)).filter(Boolean)).filter(r => r.modificabile);
      const cosa = yield chiedi.opzione('Che cosa cambiare', righe.map(r => r.chiave), { facoltativo: fatte > 0 });
      if (cosa === null) return;
      const riga = righe.find(r => r.chiave === cosa), da = riga.tipo === 'punto' && !riga.vari ? riga.valore : undefined;
      let argomenti;
      if (cosa === 'lucido') argomenti = { lucido: yield chiedi.testo('Nome del lucido') };
      else if (cosa === 'colore') argomenti = { colore: yield chiedi.opzione('Colore', [...INCHIOSTRI, PROP_DA_LUCIDO]) };
      else if (cosa === 'tipoLinea') argomenti = { tipoLinea: yield chiedi.opzione('Tipo di linea', [...TIPI_LINEA, PROP_DA_LUCIDO]) };
      else if (cosa === 'penna') argomenti = { penna: yield chiedi.numero('Penna in millimetri (0: quella del lucido)', { min: 0 }) };
      else {
        const v = riga.tipo === 'punto' ? yield chiedi.punto(riga.titolo, { da })
          : riga.tipo === 'lunghezza' ? yield chiedi.distanza(riga.titolo)
          : riga.tipo === 'angolo' ? yield chiedi.angolo(riga.titolo)
          : riga.tipo === 'numero' ? yield chiedi.numero(riga.titolo)
          : riga.scelte ? yield chiedi.opzione(riga.titolo, riga.scelte)
          : riga.tipo === 'scelta' ? yield chiedi.opzione(riga.titolo, riga.valori)
          : riga.tipo === 'booleano' ? yield chiedi.opzione(riga.titolo, ['Sì', 'No'])
          : yield chiedi.testo(riga.titolo);
        argomenti = { campi: JSON.stringify({ [cosa]: v }) };
      }
      if (ctx.esegui({ oggetti: scelti, ...argomenti })) fatte++;
    }
  }
});
