// COMANDI DELL'ELENCO: elenco, istruzioni, proposta-togli, proposta-sposta. Non toccano la pagina: si provano con node (prove/elenco.test.mjs).
// Non cambiano il disegno: preparano o correggono una proposta. Perciò sono di sola lettura e funzionano anche con una proposta in attesa.
// Il lavoro sta in 34-elenco.js; la finestra e il pannello in 64-elenco-schermo.js, che riempie i ganci qui sotto.

const ELC = { testo: '', conErrori: false, apri: null, consegna: null };   // testo: l'elenco già letto dalla finestra, in attesa del punto
const elcProposta = ctx => { const p = ctx.proposta || ctx.registro.proposta; if (!p) throw erroreUtente('Non c\'è una proposta in attesa'); return p; };

comando({
  nome: 'elenco', sigla: 'EC', alias: ['IMPORTA-ELENCO'], titolo: 'Importa un elenco di comandi', gruppo: 'file', ordine: 12, solaLettura: true, assistente: false,
  parametri: {
    testo: { tipo: 'testo', facoltativo: true, descrizione: 'L\'elenco in JSON; se manca si apre la finestra in cui incollarlo o scegliere un file' },
    punto: { tipo: 'punto', predefinito: [0, 0], descrizione: 'Il punto in cui va lo 0;0 dell\'elenco' },
    conErrori: { tipo: 'booleano', predefinito: false, descrizione: 'true inserisce i comandi riusciti anche se altri hanno errori' }
  },
  aiuto: {
    breve: 'Legge un disegno scritto come elenco di comandi, controlla ogni comando e lo mostra come proposta da accettare.',
    passi: ['Incolla l\'elenco nella finestra, o scegli il file.', 'Se ci sono errori, copiali e rimandali a chi ha preparato l\'elenco.', 'Scegli 0;0, oppure il punto con un clic.', 'Guarda la proposta: Invio la accetta, Esc la rifiuta.'],
    opzioni: 'Origine: mette lo 0;0 dell\'elenco nello 0;0 del disegno.',
    esempio: 'EC Invio',
    attenzione: 'I lucidi che ci sono già restano come sono e ricevono gli oggetti. Tutto l\'elenco è un solo passo di Annulla.'
  },
  esegui(ctx, { testo, punto, conErrori }) {
    if (ctx.registro.proposta) throw erroreUtente('C\'è già una proposta in attesa: va accettata o rifiutata', 'proposta');
    if (testo === undefined) { if (!ELC.apri) throw erroreUtente('Serve il testo dell\'elenco', 'argomento'); ELC.apri(); return { messaggio: 'Incolla l\'elenco, oppure scegli il file' }; }
    const prova = elcControlla(ctx.doc, testo, punto);
    if (prova.errori.length && !conErrori) throw erroreUtente(elcErrori(prova.errori, prova.totale).trim(), 'elenco');
    elcProponi(ctx.lavoro, prova);
    return { oggetti: prova.oggetti.map(o => o.id), errori: prova.errori, note: prova.note, messaggio: ['Proposta con ' + conta(prova.oggetti.length, 'oggetto', 'oggetti'), prova.errori.length && conta(prova.errori.length, 'comando lasciato fuori', 'comandi lasciati fuori'), ...prova.note].filter(Boolean).join('. ') };
  },
  *guida(ctx) {
    const { testo, conErrori } = ELC;
    ELC.testo = ''; ELC.conErrori = false;
    if (!testo) return void ctx.esegui({});
    const oggetti = elcControlla(ctx.doc, testo).oggetti;
    const r = yield chiedi.punto('Dove va lo 0;0 dell\'elenco', { opzioni: ['Origine'], anteprima: p => { const m = matTrasla(p[0], p[1]); return oggetti.map(o => oggettoTrasformato(ctx.doc, o, m)); } });
    ctx.esegui({ testo, conErrori, punto: r.opzione ? [0, 0] : r });
  }
});

comando({
  nome: 'istruzioni', sigla: 'IS', titolo: 'Istruzioni per un assistente esterno', gruppo: 'file', ordine: 13, tavolozza: 'altri', solaLettura: true, subito: true, assistente: false,
  aiuto: {
    breve: 'Copia il testo che spiega a un assistente esterno come preparare un disegno per questa app.',
    passi: ['Scrivi IS e Invio: il testo va negli appunti.', 'Incollalo in una chat con un assistente e aggiungi le specifiche del disegno.', 'Importa la risposta con EC.'],
    esempio: 'IS Invio',
    attenzione: 'L\'assistente esterno non vede il disegno: va bene per parti nuove. Le misure vanno controllate prima di accettare.'
  },
  esegui(ctx) {
    const testo = elcIstruzioni(ctx.doc);
    if (ELC.consegna) ELC.consegna(testo);
    return { testo, messaggio: 'Istruzioni pronte, con ' + conta(comandiElenco().filter(elcAmmesso).length, 'comando', 'comandi') };
  }
});

comando({
  nome: 'proposta-togli', sigla: 'PTG', titolo: 'Togli dalla proposta', gruppo: 'modifica', tavolozza: false, ordine: 200, solaLettura: true, assistente: false,
  parametri: { oggetti: { tipo: 'testo', descrizione: 'Gli id degli oggetti da togliere, separati da virgole, oppure il nome di un lucido per toglierli tutti', invito: 'Id da togliere, separati da virgole, o nome di un lucido' } },
  aiuto: {
    breve: 'Toglie uno o più oggetti da una proposta in attesa, prima di accettarla.',
    passi: ['Scrivi gli id degli oggetti, separati da virgole, oppure il nome di un lucido.', 'Invio: la proposta si aggiorna.'],
    esempio: 'PTG ARREDI',
    attenzione: 'Un oggetto del disegno che la proposta cambia o cancella torna com\'era. Con un muro proposto se ne vanno anche le sue porte e finestre proposte.'
  },
  esegui(ctx, { oggetti }) {
    const p = elcProposta(ctx), gruppo = elcVoci(p).find(g => g.nome.toLowerCase() === oggetti.trim().toLowerCase()), ids = gruppo ? gruppo.voci.map(v => v.id) : oggetti.split(/[,;\s]+/).filter(Boolean);
    const { tolti, seguiti } = elcTogli(p, ids);
    return { messaggio: conta(tolti, 'oggetto tolto', 'oggetti tolti') + ' dalla proposta' + (seguiti ? ', con ' + conta(seguiti, 'apertura', 'aperture') : '') };
  }
});

comando({
  nome: 'proposta-sposta', sigla: 'PSP', titolo: 'Sposta proposta', gruppo: 'modifica', tavolozza: false, ordine: 201, solaLettura: true, assistente: false,
  parametri: { da: { tipo: 'punto', descrizione: 'Punto di partenza' }, a: { tipo: 'punto', descrizione: 'Punto di arrivo' } },
  aiuto: {
    breve: 'Sposta insieme tutti gli oggetti che una proposta in attesa aggiunge.',
    passi: ['Indica il punto di partenza.', 'Indica il punto di arrivo.'],
    esempio: 'PSP 0;0 12;3',
    attenzione: 'Gli oggetti che c\'erano già non si muovono. Gli agganci prendono i punti del disegno, non quelli della proposta.'
  },
  esegui(ctx, { da, a }) { return { messaggio: conta(elcSposta(elcProposta(ctx), da, a), 'oggetto spostato', 'oggetti spostati') + ' nella proposta' }; },
  *guida(ctx) {
    const p = elcProposta(ctx), oggetti = p.differenze().aggiunti, da = yield chiedi.punto('Punto di partenza');
    const a = yield chiedi.punto('Punto di arrivo', { da, anteprima: q => { const m = matTrasla(q[0] - da[0], q[1] - da[1]); return oggetti.map(o => oggettoTrasformato(p.doc, o, m)); } });
    ctx.esegui({ da, a });
  }
});
