// COMANDI DELLE LEGENDE: legenda, legenda-imposta, legenda-voce, legenda-aggiungi. Non toccano la pagina: si provano con node
// (prove/legende.test.mjs). Le voci e il disegno stanno in 37-legende.js; il pannello in 67-legende-pannello.js.

// ciò che il comando guidato ricorda fra una volta e l'altra, finché l'app resta aperta
const LEG_ULTIMI = { fonti: null, titolo: 'Legenda', colonne: 1, conteggio: false };
const legParole = testo => String(testo).split(/[,;]/).map(p => p.trim()).filter(Boolean);
// legFontiDaTesto('aree, simboli') -> ['aree', 'simboli']; vale anche il titolo, e "tutte"
function legFontiDaTesto(testo) {
  if (/^tutte$/i.test(testo.trim())) return legFonti().map(f => f.nome);
  const nomi = legParole(testo).map(p => { const f = legFonti().find(f => [f.nome, f.titolo].some(n => n.toLowerCase() === p.toLowerCase())); if (!f) throw erroreUtente(`"${p}" non si può elencare. Si possono elencare: ${legFonti().map(f => f.nome).join(', ')}`, 'argomento'); return f.nome; });
  if (!nomi.length) throw erroreUtente('Serve almeno una cosa da elencare: ' + legFonti().map(f => f.nome).join(', '), 'argomento');
  return [...new Set(nomi)];
}
// legFinestraDaTesto(doc, 'Pianta/2') -> { tavola: 't31', finestra: 'f2' }: la finestra per numero, nome o id; solo 'Pianta' vale per tutte le sue finestre
function legFinestraDaTesto(doc, testo) {
  const tutta = tavTrova(doc, testo.trim()), taglio = testo.lastIndexOf('/');
  if (tutta) return { tavola: tutta.id };
  const t = taglio > 0 && tavTrova(doc, testo.slice(0, taglio).trim()), f = t && tavFinestra(t, testo.slice(taglio + 1));
  if (!t) throw erroreUtente('La tavola ' + (taglio > 0 ? testo.slice(0, taglio) : testo).trim() + ' non esiste', 'argomento');
  if (!f) throw erroreUtente('La tavola ' + t.nome + ' non ha la finestra ' + testo.slice(taglio + 1).trim(), 'argomento');
  return { tavola: t.id, finestra: f.id };
}
// legFinestraTesto(doc, da) -> 'Pianta, Finestra 2': il nome di ciò che la legenda legge, '' se non legge una finestra
function legFinestraTesto(doc, da) {
  if (!da || !da.tavola) return '';
  const t = doc.tavole.find(t => t.id === da.tavola), f = t && da.finestra && t.finestre.find(f => f.id === da.finestra);
  return !t || (da.finestra && !f) ? 'finestra che non c\'è più' : t.nome + (f ? ', ' + tavNomeFinestra(t, f) : '');
}
// legImpostazioni(doc, argomenti, da) -> i campi della legenda scritti dagli argomenti; da è la provenienza che la legenda ha adesso
function legImpostazioni(doc, a, da = {}) {
  const campi = {};
  for (const c of ['titolo', 'colonne', 'larghezza', 'testo', 'campione', 'conteggio', 'superficie', 'lunghezza', 'cornice', 'simboli']) if (a[c] !== undefined) campi[c] = c === 'colonne' ? Math.round(a[c]) : a[c];
  if (a.fonti !== undefined) campi.fonti = legFontiDaTesto(a.fonti);
  if (a.lucidi !== undefined || a.zona !== undefined || a.finestra !== undefined || a.tutto) {
    const nuovo = a.tutto ? {} : { ...da };
    if (a.lucidi !== undefined) nuovo.lucidi = legParole(a.lucidi).map(n => { const l = docLucido(doc, n); if (!l) throw erroreUtente('Il lucido ' + n + ' non esiste', 'argomento'); return l.id; });
    if (a.zona !== undefined) nuovo.zona = [a.zona[0], a.zona[a.zona.length - 1]];
    if (a.finestra !== undefined) { delete nuovo.tavola; delete nuovo.finestra; if (a.finestra.trim()) Object.assign(nuovo, legFinestraDaTesto(doc, a.finestra)); }
    campi.da = nuovo;
  }
  return campi;
}
// legDi(ctx, id) -> la legenda su cui lavorare: quella detta, quella selezionata, o l'unica del disegno
function legDi(ctx, id) {
  const una = id && docOggetto(ctx.doc, id), tutte = ctx.doc.oggetti.filter(o => o.tipo === 'legenda');
  if (id) { if (!una || una.tipo !== 'legenda') throw erroreUtente('L\'oggetto ' + id + ' non è una legenda', 'argomento'); return una; }
  const scelte = tutte.filter(o => ctx.selezione.ha(o.id));
  if (scelte.length === 1) return scelte[0];
  if (tutte.length === 1) return tutte[0];
  throw erroreUtente(tutte.length ? 'Il disegno ha più legende: seleziona quella da cambiare' : 'Nel disegno non c\'è una legenda', 'argomento');
}
// legTrova(doc, legenda, '3') -> { gruppo, voce }: per numero nell'elenco, per chiave o per descrizione. Conta anche le voci nascoste.
function legTrova(doc, legenda, cerca) {
  const gruppi = legGruppi(doc, legenda, { nascoste: true }), tutte = gruppi.flatMap(gruppo => gruppo.voci.map(voce => ({ gruppo, voce }))), testo = String(cerca).trim().toLowerCase();
  const trovata = tutte.find(x => x.voce.chiave.toLowerCase() === testo) || (/^\d+$/.test(testo) && tutte[Number(testo) - 1]) || tutte.find(x => x.voce.descrizione.toLowerCase() === testo) || tutte.find(x => x.voce.letta.toLowerCase() === testo);
  if (!trovata) throw erroreUtente(`La voce "${cerca}" non c'è nella legenda`, 'argomento');
  return trovata;
}
const LEG_PARAMETRI = {
  fonti: { tipo: 'testo', facoltativo: true, descrizione: 'Che cosa elencare, separato da virgole e nell\'ordine voluto: muri, aperture, aree, tracciati, vani, simboli, linee, lucidi. Oppure tutte. Se manca: muri, aree, tracciati, simboli' },
  titolo: { tipo: 'testo', facoltativo: true, descrizione: 'Il titolo in alto; vuoto per non averlo' },
  colonne: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'In quante colonne dividere le voci' },
  larghezza: { tipo: 'numero', min: 10, facoltativo: true, descrizione: 'Larghezza di una colonna, in millimetri di carta' },
  testo: { tipo: 'numero', min: 0.5, facoltativo: true, descrizione: 'Altezza dei testi, in millimetri di carta' },
  campione: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Larghezza dei campioni, in millimetri di carta' },
  conteggio: { tipo: 'booleano', facoltativo: true, descrizione: 'Scrive quanti sono gli oggetti di ogni voce' },
  superficie: { tipo: 'booleano', facoltativo: true, descrizione: 'Scrive la superficie totale di aree e vani' },
  lunghezza: { tipo: 'booleano', facoltativo: true, descrizione: 'Scrive la lunghezza totale di muri e linee, e il perimetro dei vani' },
  cornice: { tipo: 'booleano', facoltativo: true, descrizione: 'Un riquadro intorno alla legenda' },
  simboli: { tipo: 'scelta', valori: ['blocco', 'categoria'], facoltativo: true, descrizione: 'blocco: una voce per ogni blocco; categoria: una voce per ogni categoria della libreria' },
  lucidi: { tipo: 'testo', facoltativo: true, descrizione: 'Conta solo gli oggetti di questi lucidi, separati da virgole; vuoto per contarli tutti' },
  zona: { tipo: 'punti', min: 2, facoltativo: true, descrizione: 'Conta solo gli oggetti toccati dal rettangolo fra questi due angoli' },
  finestra: { tipo: 'testo', facoltativo: true, descrizione: 'Conta solo ciò che si vede in una finestra di tavola, alla sua scala: tavola e finestra, per esempio Pianta/1. Con la sola tavola, tutte le sue finestre; vuoto per tornare al disegno' }
};

comando({
  nome: 'legenda', sigla: 'LEG', titolo: 'Legenda', gruppo: 'annota', icona: 'legenda', ordine: 40,
  parametri: { punto: { tipo: 'punto', descrizione: 'L\'angolo in alto a sinistra' }, ...LEG_PARAMETRI, lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui mettere la legenda; se manca, TESTI' } },
  aiuto: {
    breve: 'Mette nel disegno una legenda che elenca da sola muri, aree, siepi e strade, simboli, vani, linee o lucidi, e si aggiorna quando il disegno cambia.',
    passi: ['Se serve, scegli prima che cosa elencare, il titolo, le colonne e i conteggi.', 'Indica l\'angolo in alto a sinistra.'],
    opzioni: 'Elenca: che cosa mettere nella legenda, separato da virgole. Titolo: il testo in alto. Colonne: in quante colonne dividere le voci. Conteggi: accende o spegne il numero degli oggetti.',
    esempio: 'LEG 12;8',
    attenzione: 'Le misure della legenda sono in millimetri di carta e seguono la scala del disegno. Gli oggetti dei lucidi nascosti, e quelli che a questa scala non si disegnano, non si contano.'
  },
  esegui(ctx, { punto, lucido, ...altro }) {
    const id = ctx.t.aggiungi({ tipo: 'legenda', pos: punto, fonti: LEG_FONTI_DI_PARTENZA, ...legImpostazioni(ctx.doc, altro), ...edilSuLucido(ctx.doc, lucido, 'TESTI') });
    const voci = legSomma(legGruppi(ctx.doc, docOggetto(ctx.doc, id)), g => g.voci.length);
    return { creati: [id], messaggio: voci ? 'Legenda con ' + conta(voci, 'voce', 'voci') : 'Legenda ancora vuota: si riempie quando il disegno ha qualcosa da elencare' };
  },
  *guida(ctx) {
    const u = LEG_ULTIMI, argomenti = p => ({ punto: p, titolo: u.titolo, colonne: u.colonne, conteggio: u.conteggio, ...(u.fonti ? { fonti: u.fonti } : {}) });
    for (;;) {
      const r = yield chiedi.punto('Angolo in alto a sinistra', { opzioni: ['Elenca', 'Titolo', 'Colonne', 'Conteggi'], anteprima: p => [oggettoControlla({ tipo: 'legenda', pos: p, ...legImpostazioni(ctx.doc, argomenti(p)) })] });
      if (r.opzione === 'Elenca') { const t = yield chiedi.testo('Che cosa elencare: ' + legFonti().map(f => f.nome).join(', '), { predefinito: u.fonti || LEG_FONTI_DI_PARTENZA.join(', ') }); try { legFontiDaTesto(t); u.fonti = t; } catch (e) { if (!e.utente) throw e; ctx.di(e.message); } }
      else if (r.opzione === 'Titolo') u.titolo = yield chiedi.testo('Titolo', { predefinito: u.titolo });
      else if (r.opzione === 'Colonne') u.colonne = Math.max(1, Math.min(12, Math.round(yield chiedi.numero('Colonne', { predefinito: u.colonne }))));
      else if (r.opzione === 'Conteggi') { u.conteggio = !u.conteggio; ctx.di('Conteggi: ' + (u.conteggio ? 'sì' : 'no')); }
      else { const esito = ctx.esegui(argomenti(r)); if (esito) ctx.selezione.solo(esito.creati); return; }
    }
  }
});

comando({
  nome: 'legenda-imposta', sigla: 'LEI', titolo: 'Imposta legenda', gruppo: 'annota', ordine: 41, tavolozza: 'altri',
  parametri: { legenda: { tipo: 'oggetto', facoltativo: true, descrizione: 'La legenda; se manca, quella selezionata o l\'unica del disegno' }, ...LEG_PARAMETRI,
    tutto: { tipo: 'booleano', facoltativo: true, descrizione: 'Torna a contare tutto il disegno, senza limiti di lucidi, di zona e di finestra' },
    gruppo: { tipo: 'testo', facoltativo: true, descrizione: 'Il gruppo a cui cambiare titolo: muri, aree, tracciati, vani, simboli, linee, lucidi o il nome di un gruppo aggiunto a mano' },
    titoloGruppo: { tipo: 'testo', facoltativo: true, descrizione: 'Il nuovo titolo di quel gruppo; vuoto per tornare a quello di partenza' } },
  aiuto: {
    breve: 'Cambia ciò che una legenda elenca, da dove lo legge e come si presenta.',
    passi: ['Seleziona la legenda, se nel disegno ce n\'è più d\'una.', 'Scegli che cosa cambiare e dai il valore.', 'Invio per finire.'],
    opzioni: 'Elenca: che cosa mettere nella legenda. Lucidi: solo gli oggetti di quei lucidi. Zona: solo ciò che sta in un rettangolo. Finestra: solo ciò che si vede in una finestra di tavola, alla sua scala. Tutto: tutto il disegno. Conteggi, Superfici, Lunghezze e Cornice: accendono e spengono. Titolo, Colonne, Larghezza e Altezza: l\'aspetto. Gruppo: il titolo di un gruppo.',
    esempio: 'LEI Conteggi Invio',
    attenzione: 'Larghezza e altezza dei testi sono in millimetri di carta.'
  },
  esegui(ctx, { legenda, gruppo, titoloGruppo, ...altro }) {
    const o = legDi(ctx, legenda), campi = legImpostazioni(ctx.doc, altro, o.da);
    if (gruppo !== undefined && titoloGruppo !== undefined) {
      const trovato = legGruppi(ctx.doc, o, { nascoste: true }).find(g => [g.fonte, g.titolo].some(n => n.toLowerCase() === gruppo.trim().toLowerCase())), { [trovato ? trovato.fonte : '']: _, ...titoli } = o.titoli || {};
      if (!trovato) throw erroreUtente('Il gruppo ' + gruppo + ' non c\'è nella legenda', 'argomento');
      campi.titoli = titoloGruppo.trim() ? { ...titoli, [trovato.fonte]: titoloGruppo.trim() } : titoli;
    }
    if (!Object.keys(campi).length) throw erroreUtente('Che cosa cambiare della legenda? Manca almeno un valore', 'argomento');
    ctx.t.cambia(o.id, campi);
    return { messaggio: 'Legenda aggiornata: ' + conta(legSomma(legGruppi(ctx.doc, docOggetto(ctx.doc, o.id)), g => g.voci.length), 'voce', 'voci') };
  },
  *guida(ctx) {
    const o = yield* legScegli(ctx), dai = altro => ctx.esegui({ legenda: o.id, ...altro }), adesso = () => docOggetto(ctx.doc, o.id), accendi = { Conteggi: 'conteggio', Superfici: 'superficie', Lunghezze: 'lunghezza', Cornice: 'cornice' };
    for (;;) {
      const r = yield chiedi.opzione('Che cosa cambiare', ['Elenca', 'Lucidi', 'Zona', 'Finestra', 'Tutto', 'Conteggi', 'Superfici', 'Lunghezze', 'Cornice', 'Titolo', 'Colonne', 'Larghezza', 'Altezza', 'Gruppo'], { facoltativo: true });
      if (r === null) return;
      if (accendi[r]) dai({ [accendi[r]]: !adesso()[accendi[r]] });
      else if (r === 'Elenca') dai({ fonti: yield chiedi.testo('Che cosa elencare: ' + legFonti().map(f => f.nome).join(', '), { predefinito: legFontiDi(adesso()).join(', ') }) });
      else if (r === 'Lucidi') { const t = yield chiedi.testo('Lucidi da contare, separati da virgole; Invio per tutti', { facoltativo: true }); dai({ lucidi: t || '' }); }
      else if (r === 'Zona') { const a = yield chiedi.punto('Primo angolo della zona'), b = yield chiedi.punto('Angolo opposto', { da: a, anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: rqAngoli(rqDaPunti([a, p])) }] }); dai({ zona: [a, b] }); }
      else if (r === 'Finestra') { const t = yield chiedi.testo('Tavola e finestra, per esempio ' + (ctx.doc.tavole.length ? ctx.doc.tavole[0].nome : 'Pianta') + '/1; Invio per il disegno', { facoltativo: true }); dai({ finestra: t || '' }); }
      else if (r === 'Tutto') dai({ tutto: true });
      else if (r === 'Titolo') { const t = yield chiedi.testo('Titolo; Invio per non averlo', { facoltativo: true }); dai({ titolo: t || '' }); }
      else if (r === 'Gruppo') { const gruppo = yield chiedi.testo('Quale gruppo: ' + legGruppi(ctx.doc, adesso()).map(g => g.titolo).join(', ')), t = yield chiedi.testo('Nuovo titolo; Invio per quello di partenza', { facoltativo: true }); dai({ gruppo, titoloGruppo: t || '' }); }
      else { const campo = { Colonne: 'colonne', Larghezza: 'larghezza', Altezza: 'testo' }[r]; dai({ [campo]: yield chiedi.numero(r + (r === 'Colonne' ? '' : ', in millimetri di carta'), { predefinito: adesso()[campo] }) }); }
    }
  }
});
// legScegli(ctx): dentro una guida, la legenda su cui lavorare; se non è chiaro quale, la chiede
function* legScegli(ctx) {
  for (;;) {
    try { return legDi(ctx); } catch (e) { if (!e.utente || !ctx.doc.oggetti.some(o => o.tipo === 'legenda')) throw e; }
    const r = yield chiedi.oggetto('Seleziona la legenda');
    if (docOggetto(ctx.doc, r.id).tipo === 'legenda') return docOggetto(ctx.doc, r.id);
    ctx.di('Non è una legenda');
  }
}

comando({
  nome: 'legenda-voce', sigla: 'LEV', titolo: 'Correggi voce di legenda', gruppo: 'annota', ordine: 42, tavolozza: 'altri',
  parametri: {
    legenda: { tipo: 'oggetto', facoltativo: true, descrizione: 'La legenda; se manca, quella selezionata o l\'unica del disegno' },
    voce: { tipo: 'testo', descrizione: 'La voce: il suo numero nell\'elenco, la sua chiave o la sua descrizione. Senza altro valore elenca tutte le voci con le loro chiavi', facoltativo: true },
    descrizione: { tipo: 'testo', facoltativo: true, descrizione: 'La descrizione da mostrare; vuota per tornare a quella letta dal disegno' },
    nascosta: { tipo: 'booleano', facoltativo: true, descrizione: 'true la nasconde, false la mostra di nuovo' },
    posto: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Il posto nel suo gruppo: 1 è il primo' },
    togli: { tipo: 'booleano', facoltativo: true, descrizione: 'Toglie una voce aggiunta a mano; per le altre toglie le correzioni' }
  },
  aiuto: {
    breve: 'Riscrive, sposta o nasconde una voce della legenda. La correzione resta anche quando la legenda si aggiorna.',
    passi: ['Scrivi il numero della voce: l\'elenco compare nella riga di comando.', 'Scegli che cosa cambiare.', 'Dai il valore; Invio per finire.'],
    opzioni: 'Descrizione: il testo da mostrare. Nascondi e Mostra. Posto: la posizione nel suo gruppo. Togli: leva una voce aggiunta a mano, o le correzioni di una voce letta dal disegno.',
    esempio: 'LEV 2 Nascondi',
    attenzione: 'Le correzioni restano legate al blocco, al lucido o allo stile della voce, non alla sua posizione: se quella voce sparisce dal disegno e poi torna, le ritrova.'
  },
  esegui(ctx, { legenda, voce, descrizione, nascosta, posto, togli }) {
    const o = legDi(ctx, legenda);
    if (voce === undefined) return { voci: legGruppi(ctx.doc, o, { nascoste: true }).flatMap(g => g.voci.map(v => ({ gruppo: g.fonte, chiave: v.chiave, descrizione: v.descrizione, nascosta: v.nascosta }))), messaggio: legElenco(ctx.doc, o).join('; ') || 'La legenda non ha voci' };
    const { gruppo, voce: v } = legTrova(ctx.doc, o, voce), { [v.chiave]: prima = {}, ...altre } = o.correzioni || {}, campi = {};
    if (togli) {
      campi.correzioni = altre;
      if (v.mano) campi.aggiunte = o.aggiunte.filter(a => 'mano:' + a.id !== v.chiave);
      if (o.ordine) campi.ordine = o.ordine.filter(k => k !== v.chiave);
    } else {
      const { descrizione: d0, nascosta: n0 } = prima, d = descrizione === undefined ? d0 : descrizione.trim() === v.letta ? '' : descrizione.trim(), n = nascosta === undefined ? n0 : nascosta;
      if (descrizione !== undefined && v.mano) { if (!descrizione.trim()) throw erroreUtente('Una voce aggiunta a mano ha bisogno di una descrizione', 'argomento'); campi.aggiunte = o.aggiunte.map(a => 'mano:' + a.id === v.chiave ? { ...a, descrizione: descrizione.trim() } : a); }
      if (descrizione !== undefined || nascosta !== undefined) { const c = { ...(d && !v.mano ? { descrizione: d } : {}), ...(n ? { nascosta: true } : {}) }; campi.correzioni = Object.keys(c).length ? { ...altre, [v.chiave]: c } : altre; }
      if (posto !== undefined) {
        const fila = gruppo.voci.map(x => x.chiave).filter(k => k !== v.chiave);
        fila.splice(Math.round(posto) - 1, 0, v.chiave);
        campi.ordine = [...(o.ordine || []).filter(k => !fila.includes(k)), ...fila];
      }
      if (!Object.keys(campi).length) throw erroreUtente('Che cosa cambiare della voce? Manca descrizione, nascosta, posto o togli', 'argomento');
    }
    ctx.t.cambia(o.id, campi);
    return { messaggio: 'Voce "' + v.descrizione + '": ' + (togli ? (v.mano ? 'tolta' : 'correzioni tolte') : [descrizione !== undefined && 'descrizione cambiata', nascosta !== undefined && (nascosta ? 'nascosta' : 'mostrata'), posto !== undefined && 'spostata'].filter(Boolean).join(', ')) };
  },
  *guida(ctx) {
    const o = yield* legScegli(ctx), righe = legElenco(ctx.doc, o);
    if (!righe.length) return ctx.di('La legenda non ha voci');
    righe.forEach(ctx.di);
    let trovata = null;
    while (!trovata) { const t = yield chiedi.testo('Numero della voce'); try { trovata = legTrova(ctx.doc, o, t).voce; } catch (e) { if (!e.utente) throw e; ctx.di(e.message); } }
    const dai = altro => ctx.esegui({ legenda: o.id, voce: trovata.chiave, ...altro }), r = yield chiedi.opzione('"' + trovata.descrizione + '"', ['Descrizione', trovata.nascosta ? 'Mostra' : 'Nascondi', 'Posto', 'Togli']);
    if (r === 'Descrizione') { const t = yield chiedi.testo('Nuova descrizione; Invio per quella letta dal disegno', { facoltativo: true }); dai({ descrizione: t || '' }); }
    else if (r === 'Posto') dai({ posto: yield chiedi.numero('Posto nel gruppo', { predefinito: 1 }) });
    else dai(r === 'Togli' ? { togli: true } : { nascosta: r === 'Nascondi' });
  }
});
// legElenco(doc, legenda) -> ['1. Muri', '2. Lavabo (nascosta)']: le voci numerate come le vuole il comando
const legElenco = (doc, legenda) => legGruppi(doc, legenda, { nascoste: true }).flatMap(g => g.voci).map((v, i) => (i + 1) + '. ' + v.descrizione + (v.nascosta ? ' (nascosta)' : ''));

comando({
  nome: 'legenda-aggiungi', sigla: 'LEA', titolo: 'Aggiungi voce alla legenda', gruppo: 'annota', ordine: 43, tavolozza: 'altri',
  parametri: {
    legenda: { tipo: 'oggetto', facoltativo: true, descrizione: 'La legenda; se manca, quella selezionata o l\'unica del disegno' },
    descrizione: { tipo: 'testo', descrizione: 'Il testo della voce' },
    campione: { tipo: 'scelta', valori: ['nessuno', 'area', 'linea', 'blocco'], predefinito: 'nessuno', descrizione: 'Che cosa mostrare nella casella' },
    blocco: { tipo: 'testo', facoltativo: true, descrizione: 'Per il campione blocco: il nome di un blocco che c\'è nel disegno' },
    motivo: { tipo: 'scelta', valori: legMotivi(), facoltativo: true, descrizione: 'Per il campione area: il motivo' },
    passo: { tipo: 'distanza', facoltativo: true, descrizione: 'Per il campione area: il passo del tratteggio' },
    colore: { tipo: 'scelta', valori: INCHIOSTRI, facoltativo: true, descrizione: 'Il colore del campione; se manca, quello del lucido della legenda' },
    tipoLinea: { tipo: 'scelta', valori: TIPI_LINEA, facoltativo: true, descrizione: 'Il tipo di linea del campione' },
    gruppo: { tipo: 'testo', facoltativo: true, descrizione: 'In quale gruppo: muri, aree, tracciati, vani, simboli, linee, lucidi, oppure il titolo di un gruppo a parte' },
    valore: { tipo: 'testo', facoltativo: true, descrizione: 'Un testo da scrivere a destra, per esempio una quantità' }
  },
  aiuto: {
    breve: 'Aggiunge alla legenda una voce scritta a mano, per ciò che il disegno non dice da solo.',
    passi: ['Scrivi la descrizione.', 'Scegli il campione: nessuno, un\'area, una linea o un blocco del disegno.', 'Se serve, scegli il colore.'],
    opzioni: 'Campione: Nessuno, Area, Linea, Blocco.',
    esempio: 'LEA Zona da demolire, poi Area e rosso',
    attenzione: 'Una voce aggiunta a mano non si aggiorna da sola: se il disegno cambia, va corretta o tolta a mano (LEV).'
  },
  esegui(ctx, { legenda, campione, ...altro }) {
    const o = legDi(ctx, legenda), aggiunte = o.aggiunte || [], id = 'v' + (1 + Math.max(0, ...aggiunte.map(a => Number(String(a.id).slice(1)) || 0)));
    if (campione === 'blocco') {
      const nome = Object.keys(ctx.doc.blocchi).find(n => n.toLowerCase() === String(altro.blocco || '').trim().toLowerCase());
      if (!nome) throw erroreUtente(altro.blocco ? 'Il blocco ' + altro.blocco + ' non è in questo disegno' : 'Per il campione serve il nome di un blocco', 'argomento');
      altro.blocco = nome;
    }
    if (altro.gruppo) { const f = legFonti().find(f => [f.nome, f.titolo].some(n => n.toLowerCase() === altro.gruppo.trim().toLowerCase())); altro.gruppo = f ? f.nome : altro.gruppo.trim(); }
    else altro.gruppo = campione === 'area' ? 'aree' : campione === 'linea' ? 'linee' : campione === 'blocco' ? 'simboli' : undefined;
    const voce = { id, campione, ...altro, descrizione: altro.descrizione.trim() };
    ctx.t.cambia(o.id, { aggiunte: [...aggiunte, Object.fromEntries(Object.entries(voce).filter(([, v]) => v !== undefined && v !== ''))] });
    return { voce: 'mano:' + id, messaggio: 'Voce "' + voce.descrizione + '" aggiunta alla legenda' };
  },
  *guida(ctx) {
    const o = yield* legScegli(ctx), argomenti = { legenda: o.id, descrizione: yield chiedi.testo('Descrizione della voce') };
    argomenti.campione = (yield chiedi.opzione('Campione', ['Nessuno', 'Area', 'Linea', 'Blocco'], { predefinito: 'Nessuno' })).toLowerCase();
    if (argomenti.campione === 'blocco') argomenti.blocco = yield chiedi.testo('Nome del blocco');
    if (argomenti.campione === 'area') argomenti.motivo = (yield chiedi.opzione('Motivo', legMotivi().map(v => v[0].toUpperCase() + v.slice(1)), { predefinito: 'Linee' })).toLowerCase();
    if (argomenti.campione === 'linea') argomenti.tipoLinea = yield chiedi.opzione('Tipo di linea', TIPI_LINEA, { predefinito: 'continua' });
    if (argomenti.campione !== 'nessuno') { const c = yield chiedi.opzione('Colore', INCHIOSTRI, { facoltativo: true }); if (c) argomenti.colore = c; }
    ctx.esegui(argomenti);
  }
});
