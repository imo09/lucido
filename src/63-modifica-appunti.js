// APPUNTI: copiare oggetti e incollarli, anche in un altro disegno. Comandi: copia-appunti, taglia-appunti, incolla.
// Non toccano la pagina: si provano con node (prove/maniglie-comandi.test.mjs). Ciò che è stato copiato sta nella memoria dell'app, quindi passa
// da un disegno all'altro della stessa scheda; gli appunti del sistema, per passare da una scheda all'altra, li tratta 63-modifica-schermo.js.

const MOD_APPUNTI = { dati: null, scrivi: null };   // scrivi: la pagina ci mette la funzione che porta il testo negli appunti del sistema
// modAppuntiMetti(dati): li tiene l'app e, se può, anche il sistema
function modAppuntiMetti(dati) { MOD_APPUNTI.dati = dati; if (MOD_APPUNTI.scrivi) MOD_APPUNTI.scrivi(JSON.stringify(dati)); return dati; }
// modAngoloBasso(doc, oggetti) -> l'angolo in basso a sinistra del riquadro che li contiene: il punto base se non se ne sceglie uno
const modAngoloBasso = (doc, oggetti) => { const r = oggetti.reduce((x, o) => rqUnisci(x, oggettoIngombro(doc, o)), rqVuoto()); return rqEVuoto(r) ? [0, 0] : [r.x1, r.y1]; };
// modCopiaAppunti(ctx, ids, base) -> { quanti, dati }
function modCopiaAppunti(ctx, ids, base) {
  const oggetti = ids.map(id => docOggetto(ctx.doc, id)).filter(o => o && TIPI[o.tipo]);
  if (!oggetti.length) throw erroreUtente('Nulla da copiare: gli oggetti scelti sono di un tipo che questa versione non conosce');
  return modAppuntiMetti(modPrendi(ctx.doc, oggetti.map(o => o.id), base || modAngoloBasso(ctx.doc, oggetti)));
}
const MOD_BASE = { tipo: 'punto', facoltativo: true, descrizione: 'Il punto che poi andrà sul punto di inserimento; se manca, l\'angolo in basso a sinistra' };

comando({
  nome: 'copia-appunti', sigla: 'CAP', alias: ['COPYCLIP', 'COPYBASE'], titolo: 'Copia negli appunti', gruppo: 'modifica', icona: 'copiaappunti', ordine: 70, tavolozza: 'altri', solaLettura: true, assistente: false,
  parametri: { oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da copiare', invito: 'Seleziona gli oggetti da copiare' }, base: MOD_BASE },
  aiuto: {
    breve: 'Copia gli oggetti selezionati per incollarli altrove, anche in un altro disegno.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica il punto base, quello che poi andrà sul punto di inserimento. Invio a vuoto prende l\'angolo in basso a sinistra.'],
    esempio: 'CAP tutto Invio 0;0',
    attenzione: 'Ctrl+C fa lo stesso con la selezione, senza chiedere il punto base. Con gli oggetti si copiano i loro lucidi e i loro blocchi. Per una copia nello stesso disegno è più diretto Copia.'
  },
  esegui(ctx, { oggetti, base }) {
    const dati = modCopiaAppunti(ctx, oggetti, base);
    return { quanti: dati.oggetti.length, messaggio: conta(dati.oggetti.length, 'oggetto copiato', 'oggetti copiati') + ' negli appunti' };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da copiare'), base = yield chiedi.punto('Punto base, oppure Invio per l\'angolo in basso a sinistra', { facoltativo: true });
    ctx.esegui({ oggetti, ...(base ? { base } : {}) });
  }
});

comando({
  nome: 'taglia-appunti', sigla: 'TAP', alias: ['CUTCLIP'], titolo: 'Taglia negli appunti', gruppo: 'modifica', icona: 'tagliaappunti', ordine: 71, tavolozza: 'altri', assistente: false,
  parametri: { oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da portare via', invito: 'Seleziona gli oggetti da portare via' }, base: MOD_BASE },
  aiuto: {
    breve: 'Toglie gli oggetti selezionati dal disegno e li tiene pronti da incollare, anche in un altro disegno.',
    passi: ['Seleziona gli oggetti e premi Invio.'],
    esempio: 'TAP tutto Invio',
    attenzione: 'Ctrl+X fa lo stesso. Il punto base è l\'angolo in basso a sinistra. Annulla rimette gli oggetti nel disegno. Per togliere un tratto fra due incroci il comando è Taglia.'
  },
  esegui(ctx, { oggetti, base }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'tagliare'), ids = buoni.map(o => o.id), dati = modCopiaAppunti(ctx, ids, base);
    for (const id of ids) ctx.t.togli(id);
    return { tolti: ids, messaggio: conta(dati.oggetti.length, 'oggetto portato', 'oggetti portati') + ' negli appunti' + coda };
  },
  *guida(ctx) { ctx.esegui({ oggetti: yield* modScelta(ctx, 'Seleziona gli oggetti da portare via') }); }
});

comando({
  nome: 'incolla', sigla: 'INC', alias: ['PASTECLIP'], titolo: 'Incolla', gruppo: 'modifica', icona: 'incolla', ordine: 72, tavolozza: 'altri', assistente: false,
  parametri: { punto: { tipo: 'punto', facoltativo: true, descrizione: 'Dove va il punto base; se manca, nello stesso posto che gli oggetti avevano nel disegno da cui vengono' } },
  aiuto: {
    breve: 'Mette nel disegno gli oggetti copiati, anche da un altro disegno, con i lucidi e i blocchi che servono.',
    passi: ['Copia gli oggetti con Ctrl+C o con Copia negli appunti; se serve, apri un altro disegno.', 'Avvia Incolla: gli oggetti seguono il cursore.', 'Indica il punto di inserimento.'],
    opzioni: 'Originale: nello stesso posto che avevano nel disegno da cui vengono.',
    esempio: 'INC 3;2',
    attenzione: 'Ctrl+V fa lo stesso. Un lucido che c\'è già si usa com\'è, gli altri nascono. Un blocco con lo stesso nome ma disegnato in un altro modo entra con un nome nuovo, e il comando lo dice. Ctrl+V di un\'immagine la mette fra i sottofondi. Da menu e riga di comando si incolla ciò che è stato copiato in questa scheda; con Ctrl+V anche da un\'altra.'
  },
  esegui(ctx, { punto }) {
    const dati = MOD_APPUNTI.dati;
    if (!dati) throw erroreUtente('Non c\'è nulla da incollare: prima copia degli oggetti con Ctrl+C');
    const r = modPosa(ctx, dati, punto || dati.base);
    return { creati: r.creati, messaggio: conta(r.creati.length, 'oggetto incollato', 'oggetti incollati') + (r.lucidi.length ? ', ' + conta(r.lucidi.length, 'lucido nuovo', 'lucidi nuovi') + ' (' + r.lucidi.join(', ') + ')' : '')
      + (r.blocchi ? ', ' + conta(r.blocchi, 'blocco nuovo', 'blocchi nuovi') : '') + (r.rinominati.length ? '. Con un nome nuovo, perché qui quello vecchio è un altro blocco: ' + r.rinominati.join(', ') : '')
      + (r.stili.length ? '. Stili di quota con un nome nuovo, perché qui quello vecchio è diverso: ' + r.stili.join(', ') : '') };
  },
  *guida(ctx) {
    const dati = MOD_APPUNTI.dati;
    if (!dati) throw erroreUtente('Non c\'è nulla da incollare: prima copia degli oggetti con Ctrl+C');
    // l'anteprima disegna gli oggetti come verranno; un blocco che qui ancora non c'è si vede con i suoi oggetti
    const mostra = o => (o.tipo === 'inserimento' && dati.blocchi[o.blocco] ? modEsplodi({ blocchi: dati.blocchi, lucidi: dati.lucidi }, o) || [] : [o]), pochi = dati.oggetti.slice(0, 80).flatMap(mostra).slice(0, 400);
    const p = yield chiedi.punto('Punto di inserimento', { opzioni: ['Originale'], anteprima: q => pochi.map(o => oggettoTrasformato(ctx.doc, o, matTrasla(q[0] - dati.base[0], q[1] - dati.base[1]))) });
    ctx.esegui(p.opzione ? {} : { punto: p });
  }
});
