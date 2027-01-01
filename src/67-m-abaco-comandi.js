// COMANDI DELL'ABACO: abaco, abaco-imposta, abaco-riga, abaco-esporta. Non toccano la pagina: si provano con node (prove/abaco.test.mjs).
// Le righe e il disegno stanno in 37-m-abaco.js; il pannello in 67-m-abaco-pannello.js. Zona, lucidi e finestra si leggono come nelle legende.

const ABA_ULTIMI = { generi: null, titolo: 'Abaco' };   // ciò che il comando guidato ricorda finché l'app resta aperta
const ABA_PAGINA = {};   // scarica(nome, contenuto): lo mette il pannello
const abaNomi = (voci, testo, cosa) => {
  const nomi = legParole(testo).map(p => { const v = voci.find(v => v.some(n => libChiave(n) === libChiave(p))); if (!v) throw erroreUtente(`"${p}" non è ${cosa}. Ci sono: ${voci.map(v => v[0]).join(', ')}`, 'argomento'); return v[0]; });
  if (!nomi.length) throw erroreUtente('Serve almeno ' + cosa + ': ' + voci.map(v => v[0]).join(', '), 'argomento');
  return [...new Set(nomi)];
};
const abaPresenti = (doc, o = {}) => { const visto = abaOggetti(doc, o), ci = new Set(visto.oggetti.map(x => abaGenere(visto.doc, x))); return ABA_GENERI.filter(g => ci.has(g[0])); };   // i generi che ciò che l'abaco legge ha davvero
// abaColonneDaTesto('+lucido, -note', { ... }) -> le scelte: con + e - cambiano solo quelle; senza, si vedono solo quelle dette; vuoto torna alla partenza
function abaColonneDaTesto(testo, prima = {}) {
  const voci = Object.entries(ABA_COLONNE).map(([c, [t]]) => [c, t]), parole = legParole(testo), segni = parole.filter(p => /^[+-]/.test(p));
  if (!parole.length) return undefined;
  if (segni.length && segni.length < parole.length) throw erroreUtente('Le colonne si scrivono o tutte con + o - davanti, o tutte senza', 'argomento');
  if (segni.length) return { ...prima, ...Object.fromEntries(parole.map(p => [abaNomi(voci, p.slice(1), 'una colonna')[0], p[0] === '+'])) };
  const volute = abaNomi(voci, testo, 'una colonna');
  return Object.fromEntries(voci.map(([c]) => [c, volute.includes(c)]));
}
function abaImpostazioni(doc, { elenca, colonne, ordina, figura, totali, larghezza, titolo, testo, lucidi, zona, finestra, tutto }, prima = {}) {
  const campi = legImpostazioni(doc, { titolo, testo, lucidi, zona, finestra, tutto }, prima.da);
  for (const [k, v] of Object.entries({ ordina, figura, totali, larghezza })) if (v !== undefined) campi[k] = v;
  if (elenca !== undefined) campi.generi = /^tutt[eio]$/i.test(elenca.trim()) ? abaPresenti(doc, prima).map(g => g[0]) : abaNomi(ABA_GENERI, elenca, 'una cosa da elencare');
  if (colonne !== undefined) campi.colonne = abaColonneDaTesto(colonne, prima.colonne);
  return campi;
}
// abaDi(ctx, id) -> l'abaco su cui lavorare: quello detto, quello selezionato, o l'unico del disegno
function abaDi(ctx, id) {
  const tutti = ctx.doc.oggetti.filter(o => o.tipo === 'abaco'), uno = id && tutti.find(o => o.id === id), scelti = tutti.filter(o => ctx.selezione.ha(o.id));
  if (id && !uno) throw erroreUtente('L\'oggetto ' + id + ' non è un abaco', 'argomento');
  const o = uno || (scelti.length === 1 ? scelti[0] : tutti.length === 1 ? tutti[0] : null);
  if (!o) throw erroreUtente(tutti.length ? 'Il disegno ha più abachi: seleziona quello giusto' : 'Nel disegno non c\'è un abaco', 'argomento');
  return o;
}
// abaRighe(doc, abaco) -> tutte le righe, anche nascoste, numerate come le vuole il comando
const abaRighe = (doc, o) => abaTabelle(doc, o, { nascoste: true }).tabelle.flatMap(t => t.righe.map(r => ({ ...r, genere: t.genere })));
const abaRigaTesto = r => [r.codice && r.codice + (r.diverso ? ' *' : ''), r.descrizione, r.misure].filter(Boolean).join(', ');
const abaQuante = (doc, o) => { const { tabelle } = abaTabelle(doc, o), righe = legSomma(tabelle, t => t.righe.length), senza = legSomma(tabelle, t => t.senza); return (righe ? conta(righe, 'riga', 'righe') + ', ' + conta(legSomma(tabelle, t => legSomma(t.righe, r => r.quantita)), 'pezzo', 'pezzi') : 'ancora vuoto: si riempie quando il disegno ha qualcosa da elencare') + (senza ? '. Senza codice: ' + senza + ', lo dà TP Ricava' : ''); };
// che cosa e da dove: lo sa anche ABACO. Aspetto e ordine li cambia ABACO-IMPOSTA; per l'assistente sono campi come gli altri, li scrive PROPRIETA
const ABA_LEGGE = {
  elenca: { tipo: 'testo', facoltativo: true, descrizione: 'I generi, separati da virgole, nell\'ordine voluto: porte, finestre, muri, pilastri, scale o categorie di blocchi (sanitari, cucina, arredi, ...). Oppure tutti' },
  titolo: LEG_PARAMETRI.titolo,
  colonne: { tipo: 'testo', facoltativo: true, descrizione: 'Quali: ' + Object.keys(ABA_COLONNE).join(', ') + '. Con + o - davanti ne aggiunge o toglie; vuoto per quelle di partenza' },
  lucidi: LEG_PARAMETRI.lucidi, zona: LEG_PARAMETRI.zona, finestra: LEG_PARAMETRI.finestra
};
const ABA_ASPETTO = {
  ordina: { tipo: 'scelta', valori: ABA_ORDINI, facoltativo: true, descrizione: 'L\'ordine delle righe' },
  totali: { tipo: 'booleano', facoltativo: true, descrizione: 'La riga dei totali di ogni genere' },
  testo: LEG_PARAMETRI.testo,
  figura: { tipo: 'numero', min: 5, facoltativo: true, descrizione: 'Altezza massima delle figure, in millimetri di carta: la scala la sceglie l\'abaco' },
  larghezza: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Larghezza della tabella, in millimetri di carta; 0 quanto serve' }
};

function abaCambia(ctx, id, altro) {
  const o = abaDi(ctx, id), campi = abaImpostazioni(ctx.doc, altro, o);
  if (!Object.keys(campi).length) throw erroreUtente('Che cosa cambiare dell\'abaco? Manca almeno un valore', 'argomento');
  ctx.t.cambia(o.id, campi);
  return { cambiati: [o.id], messaggio: 'Abaco aggiornato: ' + abaQuante(ctx.doc, docOggetto(ctx.doc, o.id)) };
}
comando({
  nome: 'abaco', sigla: 'ABA', titolo: 'Abaco', gruppo: 'annota', icona: 'abaco', ordine: 45,
  parametri: { punto: { tipo: 'punto', facoltativo: true, descrizione: 'L\'angolo in alto a sinistra; senza, cambia l\'abaco che c\'è' }, abaco: { tipo: 'oggetto', facoltativo: true, descrizione: 'Quale cambiare, se sono più d\'uno' }, ...ABA_LEGGE, lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, TESTI' } },
  aiuto: {
    breve: 'Mette nel disegno la tabella dei pezzi usati (infissi, muri, pilastri, sanitari, arredi) con figura, codice, misure e quantità. Si aggiorna da sola.',
    passi: ['Se serve, scegli prima che cosa elencare e il titolo.', 'Indica l\'angolo in alto a sinistra.'],
    opzioni: 'Elenca: i generi, separati da virgole. Titolo: il testo in alto.',
    esempio: 'ABA Elenca porte, finestre Invio, poi un clic',
    attenzione: 'I codici vengono dalle tipologie: TP Ricava li dà a tutto il disegno. Senza l\'altezza, di porte e finestre si vede solo la pianta.'
  },
  esegui(ctx, { punto, abaco, lucido, ...altro }) {
    if (!punto) return abaCambia(ctx, abaco, altro);
    const id = ctx.t.aggiungi({ tipo: 'abaco', pos: punto, generi: ABA_DI_PARTENZA, ...tplPieni(abaImpostazioni(ctx.doc, altro)), ...edilSuLucido(ctx.doc, lucido, 'TESTI') });
    return { creati: [id], messaggio: 'Abaco, ' + abaQuante(ctx.doc, docOggetto(ctx.doc, id)) };
  },
  *guida(ctx) {
    const u = ABA_ULTIMI, argomenti = p => ({ punto: p, titolo: u.titolo, ...(u.generi ? { elenca: u.generi } : {}) });
    for (;;) {
      const r = yield chiedi.punto('Angolo in alto a sinistra', { opzioni: ['Elenca', 'Titolo'], anteprima: p => [oggettoControlla({ tipo: 'abaco', pos: p, generi: ABA_DI_PARTENZA, ...abaImpostazioni(ctx.doc, argomenti(p)) })] });
      if (r.opzione === 'Elenca') { const ci = abaPresenti(ctx.doc), t = yield chiedi.testo('Che cosa elencare' + (ci.length ? ', nel disegno ci sono ' + ci.map(g => g[0]).join(', ') : ''), { predefinito: u.generi || ABA_DI_PARTENZA.join(', ') }); try { abaImpostazioni(ctx.doc, { elenca: t }); u.generi = t; } catch (e) { if (!e.utente) throw e; ctx.di(e.message); } }
      else if (r.opzione === 'Titolo') u.titolo = yield chiedi.testo('Titolo', { predefinito: u.titolo });
      else { const esito = ctx.esegui(argomenti(r)); if (esito) ctx.selezione.solo(esito.creati); return; }
    }
  }
});

comando({
  nome: 'abaco-imposta', sigla: 'ABI', titolo: 'Imposta abaco', gruppo: 'annota', ordine: 46, tavolozza: 'altri', assistente: false,
  parametri: { abaco: { tipo: 'oggetto', facoltativo: true, descrizione: 'L\'abaco; se manca, quello selezionato o l\'unico del disegno' }, ...ABA_LEGGE, ...ABA_ASPETTO, tutto: { tipo: 'booleano', facoltativo: true, descrizione: 'Torna a contare tutto il disegno, senza limiti di lucidi, di zona e di finestra' } },
  aiuto: {
    breve: 'Cambia ciò che un abaco elenca, le sue colonne, l\'ordine e da dove legge.',
    passi: ['Seleziona l\'abaco, se nel disegno ce n\'è più d\'uno.', 'Scegli che cosa cambiare e dai il valore.', 'Invio per finire.'],
    opzioni: 'Elenca: i generi. Colonne: +lucido aggiunge, -figura toglie, vuoto torna alla partenza. Ordina: per codice o per misura. Totali: accende e spegne. Lucidi, Zona, Finestra, Tutto: che cosa contare. Titolo, Altezza dei testi, Figure, Larghezza: l\'aspetto.',
    esempio: 'ABI Colonne +lucido Invio',
    attenzione: 'Le misure sono in millimetri di carta.'
  },
  esegui: (ctx, { abaco, ...altro }) => abaCambia(ctx, abaco, altro),
  *guida(ctx) {
    const o = yield* abaScegli(ctx), dai = altro => ctx.esegui({ abaco: o.id, ...altro }), adesso = () => docOggetto(ctx.doc, o.id);
    for (;;) {
      const r = yield chiedi.opzione('Che cosa cambiare', ['Elenca', 'Colonne', 'Ordina', 'Totali', 'Lucidi', 'Zona', 'Finestra', 'Tutto', 'Titolo', 'Altezza', 'Figure', 'Larghezza'], { facoltativo: true });
      if (r === null) return;
      if (r === 'Elenca') dai({ elenca: yield chiedi.testo('Che cosa elencare', { predefinito: abaGeneriDi(adesso()).join(', ') }) });
      else if (r === 'Colonne') { const t = yield chiedi.testo('Colonne: ' + Object.keys(ABA_COLONNE).join(', ') + '; Invio per quelle di partenza', { facoltativo: true }); dai({ colonne: t || '' }); }
      else if (r === 'Ordina') dai({ ordina: (yield chiedi.opzione('Ordine', ['Codice', 'Misura'], { predefinito: 'Codice' })).toLowerCase() });
      else if (r === 'Totali') dai({ totali: !adesso().totali });
      else if (r === 'Lucidi') { const t = yield chiedi.testo('Lucidi da contare, separati da virgole; Invio per tutti', { facoltativo: true }); dai({ lucidi: t || '' }); }
      else if (r === 'Zona') { const a = yield chiedi.punto('Primo angolo della zona'), b = yield chiedi.punto('Angolo opposto', { da: a, anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: rqAngoli(rqDaPunti([a, p])) }] }); dai({ zona: [a, b] }); }
      else if (r === 'Finestra') { const t = yield chiedi.testo('Tavola e finestra, per esempio ' + (ctx.doc.tavole.length ? ctx.doc.tavole[0].nome : 'Pianta') + '/1; Invio per il disegno', { facoltativo: true }); dai({ finestra: t || '' }); }
      else if (r === 'Tutto') dai({ tutto: true });
      else if (r === 'Titolo') { const t = yield chiedi.testo('Titolo; Invio per non averlo', { facoltativo: true }); dai({ titolo: t || '' }); }
      else { const campo = { Altezza: 'testo', Figure: 'figura', Larghezza: 'larghezza' }[r]; dai({ [campo]: yield chiedi.numero(r + ', in millimetri di carta', { predefinito: adesso()[campo] }) }); }
    }
  }
});
// abaScegli(ctx): dentro una guida, l'abaco su cui lavorare; se non è chiaro quale, lo chiede
function* abaScegli(ctx) {
  for (;;) {
    try { return abaDi(ctx); } catch (e) { if (!e.utente || !ctx.doc.oggetti.some(o => o.tipo === 'abaco')) throw e; }
    const r = yield chiedi.oggetto('Seleziona l\'abaco'), o = docOggetto(ctx.doc, r.id);
    if (o && o.tipo === 'abaco') return o;
    ctx.di('Non è un abaco');
  }
}

comando({
  nome: 'abaco-riga', sigla: 'ABR', titolo: 'Correggi riga di abaco', gruppo: 'annota', ordine: 47, tavolozza: 'altri', assistente: false,
  parametri: {
    abaco: { tipo: 'oggetto', facoltativo: true, descrizione: 'L\'abaco; se manca, quello selezionato o l\'unico del disegno' },
    riga: { tipo: 'testo', facoltativo: true, descrizione: 'Il suo numero, la sua chiave o il suo codice. Senza altro valore elenca le righe' },
    descrizione: { tipo: 'testo', facoltativo: true, descrizione: 'La descrizione da mostrare; vuota per tornare a quella letta dal disegno' },
    note: { tipo: 'testo', facoltativo: true, descrizione: 'La nota; vuota per toglierla' },
    nascosta: { tipo: 'booleano', facoltativo: true, descrizione: 'true la nasconde, false la mostra di nuovo' }
  },
  aiuto: {
    breve: 'Scrive una nota in una riga dell\'abaco, ne cambia la descrizione o la nasconde. Resta anche quando l\'abaco si aggiorna.',
    passi: ['Scrivi il numero della riga: l\'elenco compare nella riga di comando.', 'Scegli Nota, Descrizione o Nascondi e dai il valore.'],
    opzioni: 'Nota, Descrizione, Nascondi e Mostra.',
    esempio: 'ABR 2 Nota',
    attenzione: 'Una riga nascosta esce anche dai totali. Nota e descrizione restano legate alla tipologia, al blocco o alle misure della riga. Una nota che vale in ogni abaco si dà alla tipologia: TP Modifica, note REI 60.'
  },
  esegui(ctx, { abaco, riga, descrizione, note, nascosta }) {
    const o = abaDi(ctx, abaco), righe = abaRighe(ctx.doc, o);
    if (riga === undefined) return { righe: righe.map(r => ({ genere: r.genere, chiave: r.chiave, codice: r.codice, descrizione: r.descrizione, misure: r.misure, quantita: r.quantita, note: r.note, nascosta: r.nascosta })), messaggio: righe.map((r, i) => (i + 1) + '. ' + abaRigaTesto(r)).join('; ') || 'L\'abaco non ha righe' };
    const t = libChiave(riga), r = righe.find(r => r.chiave === riga) || righe.find(r => r.codice && !r.diverso && libChiave(r.codice) === t) || (/^\d+$/.test(riga.trim()) && righe[Number(riga) - 1]) || righe.find(r => libChiave(r.descrizione) === t);
    if (!r) throw erroreUtente(`La riga "${riga}" non c'è nell'abaco`, 'argomento');
    if (descrizione === undefined && note === undefined && nascosta === undefined) throw erroreUtente('Che cosa cambiare della riga? Manca descrizione, note o nascosta', 'argomento');
    const { [r.chiave]: prima = {}, ...altre } = o.correzioni || {}, letta = r.letta, d = descrizione === undefined ? prima.descrizione : [letta, ''].includes(descrizione.trim()) ? undefined : descrizione.trim();
    const c = tplPieni({ descrizione: d, note: note === undefined ? prima.note : note.trim() || (r.note && prima.note === undefined ? '' : undefined), nascosta: (nascosta === undefined ? prima.nascosta : nascosta) || undefined });
    ctx.t.cambia(o.id, { correzioni: Object.keys(c).length ? { ...altre, [r.chiave]: c } : altre });
    return { chiave: r.chiave, messaggio: 'Riga "' + abaRigaTesto(r) + '": ' + [descrizione !== undefined && 'descrizione cambiata', note !== undefined && (note.trim() ? 'nota scritta' : 'nota tolta'), nascosta !== undefined && (nascosta ? 'nascosta' : 'mostrata')].filter(Boolean).join(', ') };
  },
  *guida(ctx) {
    const o = yield* abaScegli(ctx), righe = abaRighe(ctx.doc, o);
    if (!righe.length) return ctx.di('L\'abaco non ha righe');
    righe.forEach((r, i) => ctx.di((i + 1) + '. ' + abaRigaTesto(r) + (r.nascosta ? ' (nascosta)' : '')));
    const n = yield chiedi.testo('Numero della riga'), r = righe[Number(n) - 1];
    if (!r) throw erroreUtente('La riga ' + n + ' non c\'è');
    const dai = altro => ctx.esegui({ abaco: o.id, riga: r.chiave, ...altro }), cosa = yield chiedi.opzione('"' + abaRigaTesto(r) + '"', ['Nota', 'Descrizione', r.nascosta ? 'Mostra' : 'Nascondi'], { predefinito: 'Nota' });
    if (cosa === 'Nota' || cosa === 'Descrizione') { const t = yield chiedi.testo(cosa === 'Nota' ? 'Nota; Invio per toglierla' : 'Nuova descrizione; Invio per quella letta dal disegno', { facoltativo: true }); dai(cosa === 'Nota' ? { note: t || '' } : { descrizione: t || '' }); }
    else dai({ nascosta: cosa === 'Nascondi' });
  }
});

comando({
  nome: 'abaco-esporta', sigla: 'ABE', titolo: 'Esporta abaco', gruppo: 'annota', ordine: 48, tavolozza: 'altri', solaLettura: true, subito: true, assistente: false,
  parametri: { abaco: { tipo: 'oggetto', facoltativo: true, descrizione: 'L\'abaco; se manca, quello selezionato o l\'unico del disegno' } },
  aiuto: {
    breve: 'Salva un abaco in un file CSV che Excel in italiano apre con le colonne già divise.',
    passi: ['Seleziona l\'abaco, se nel disegno ce n\'è più d\'uno.', 'Scrivi ABE: il file finisce fra quelli scaricati.'],
    esempio: 'ABE Invio',
    attenzione: 'Ci sono tutte le misure, anche delle colonne spente; non ci sono le figure, i totali e le righe nascoste.'
  },
  esegui(ctx, { abaco }) {
    const o = abaDi(ctx, abaco), contenuto = abaCsv(ctx.doc, o), righe = contenuto.trim().split('\r\n').length - 1;
    if (!righe) throw erroreUtente('L\'abaco è vuoto: non c\'è nulla da esportare', 'vuoto');
    const file = { nome: [ctx.doc.nome, o.titolo || 'Abaco'].join(' - ').replace(/[\\/:*?"<>|]+/g, ' ').replace(/ +/g, ' ') + '.csv', contenuto };
    if (ABA_PAGINA.scarica) ABA_PAGINA.scarica(file.nome, file.contenuto);
    return { file, messaggio: conta(righe, 'riga esportata', 'righe esportate') + ' in ' + file.nome };
  }
});
