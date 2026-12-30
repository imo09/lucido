// COMANDI DI BASE: linea, cerchio, cancella, annulla, ripeti, zoom, lucido, tavola. Non toccano la pagina: si provano con node.
// Sono anche l'esempio da seguire per scrivere gli altri (docs/contratti.md, sezione D): la funzione esegui è l'unico punto
// in cui un comando scrive, guida raccoglie le risposte e chiama ctx.esegui, i testi di aiuto stanno nella registrazione.

// ---------- LINEA: più richieste in fila, opzioni, anteprima con l'elastico ----------
comando({
  nome: 'linea', sigla: 'L', alias: ['LINE'], titolo: 'Linea', gruppo: 'disegna', icona: 'linea', ordine: 10,
  parametri: {
    punti: { tipo: 'punti', min: 2, descrizione: 'I punti in fila: fra ognuno e il successivo nasce una linea' },
    chiudi: { tipo: 'booleano', facoltativo: true, descrizione: 'Aggiunge la linea che dall\'ultimo punto torna al primo' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui disegnare; se manca, quello corrente' }
  },
  aiuto: {
    breve: 'Disegna una o più linee dritte, una di seguito all\'altra.',
    passi: ['Indica il primo punto, con un clic o scrivendo le coordinate.', 'Indica i punti successivi: a ogni punto nasce una linea.', 'Invio, Spazio o il tasto destro per finire.'],
    opzioni: 'Chiudi: torna al primo punto e finisce. Indietro: toglie l\'ultima linea senza uscire dal comando.',
    esempio: 'L 0;0 4,40;0 @0;3 Invio',
    attenzione: 'Tutte le linee di un comando sono un solo passo di Annulla.'
  },
  esegui(ctx, { punti, chiudi, lucido }) {
    const giro = chiudi && punti.length > 2 ? [...punti, punti[0]] : punti, creati = [];
    for (let i = 0; i + 1 < giro.length; i++) if (!pUguali(giro[i], giro[i + 1])) creati.push(ctx.t.aggiungi({ tipo: 'linea', da: giro[i], a: giro[i + 1], ...(lucido ? { lucido } : {}) }));
    if (!creati.length) throw erroreUtente('I punti coincidono: nessuna linea da disegnare');
    return { creati, messaggio: conta(creati.length, 'linea disegnata', 'linee disegnate') };
  },
  *guida(ctx) {
    const primo = yield chiedi.punto('Primo punto');
    const fatte = [];   // per "Indietro": da dove partiva ogni linea e quante operazioni c'erano prima
    let da = primo;
    for (;;) {
      const r = yield chiedi.punto('Punto successivo', { da, facoltativo: true, opzioni: fatte.length >= 2 ? ['Chiudi', 'Indietro'] : fatte.length ? ['Indietro'] : [] });
      if (r === null) return;
      if (r.opzione === 'Chiudi') { ctx.esegui({ punti: [da, primo] }, { zitto: true }); return; }
      if (r.opzione === 'Indietro') { const ultima = fatte.pop(); ctx.t.tornaA(ultima.segno); da = ultima.da; continue; }
      const segno = ctx.t.ops.length;
      if (ctx.esegui({ punti: [da, r] }, { zitto: true })) { fatte.push({ segno, da }); da = r; }
    }
  }
});

// ---------- CERCHIO: una richiesta di distanza legata a un punto, con anteprima propria ----------
comando({
  nome: 'cerchio', sigla: 'C', alias: ['CIRCLE'], titolo: 'Cerchio', gruppo: 'disegna', icona: 'cerchio', ordine: 30,
  parametri: {
    centro: { tipo: 'punto', descrizione: 'Il centro' },
    raggio: { tipo: 'distanza', descrizione: 'Il raggio' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui disegnare; se manca, quello corrente' }
  },
  aiuto: {
    breve: 'Disegna un cerchio dal centro e dal raggio.',
    passi: ['Indica il centro.', 'Indica il raggio: scrivi la misura oppure fai clic sul punto per cui il cerchio deve passare.'],
    opzioni: 'Diametro: la misura che segue vale come diametro.',
    esempio: 'C 2;2 0,50 Invio'
  },
  esegui(ctx, { centro, raggio, lucido }) {
    const id = ctx.t.aggiungi({ tipo: 'cerchio', centro, raggio, ...(lucido ? { lucido } : {}) });
    return { creati: [id], messaggio: 'Cerchio di raggio ' + misura(raggio) + ' m' };
  },
  *guida(ctx) {
    const centro = yield chiedi.punto('Centro');
    let r = yield chiedi.distanza('Raggio', { da: centro, opzioni: ['Diametro'], anteprima: p => pUguali(p, centro) ? [] : [{ tipo: 'cerchio', centro, raggio: pDist(centro, p) }] });
    if (r && r.opzione) r = (yield chiedi.distanza('Diametro')) / 2;
    ctx.esegui({ centro, raggio: r });
  }
});

// ---------- CANCELLA: lavora sulla selezione; se c'è già la usa, altrimenti la chiede ----------
comando({
  nome: 'cancella', sigla: 'E', alias: ['CANC', 'ERASE'], titolo: 'Cancella', gruppo: 'modifica', icona: 'cestino', ordine: 5,
  parametri: { oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da cancellare', invito: 'Seleziona gli oggetti da cancellare' } },
  aiuto: {
    breve: 'Toglie dal disegno gli oggetti selezionati.',
    passi: ['Seleziona gli oggetti con un clic, uno alla volta.', 'Invio per cancellarli.'],
    esempio: 'E tutto Invio',
    attenzione: 'Se gli oggetti sono già selezionati il comando li cancella subito; anche il tasto Canc lo fa. Gli oggetti dei lucidi bloccati restano dove sono. Si torna indietro con Annulla.'
  },
  esegui(ctx, { oggetti }) {
    const tolti = [];
    for (const id of oggetti) { const l = docLucido(ctx.doc, docOggetto(ctx.doc, id).lucido); if (l && !l.bloccato) { ctx.t.togli(id); tolti.push(id); } }
    const rimasti = oggetti.length - tolti.length;
    if (!tolti.length) throw erroreUtente('Nulla da cancellare: gli oggetti scelti sono su lucidi bloccati', 'bloccato');
    return { tolti, messaggio: conta(tolti.length, 'oggetto cancellato', 'oggetti cancellati') + (rimasti ? ', ' + rimasti + ' su lucidi bloccati' : '') };
  },
  *guida(ctx) {
    const scelti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona gli oggetti da cancellare');
    ctx.esegui({ oggetti: scelti });
  }
});

// ---------- ANNULLA e RIPETI: agiscono sul registro, non hanno un passo loro ----------
comando({
  nome: 'annulla', sigla: 'U', alias: ['UNDO'], titolo: 'Annulla', gruppo: 'modifica', icona: 'annulla', ordine: 1, senzaPasso: true, subito: true, tocco: true, tavolozza: false,
  parametri: { passi: { tipo: 'numero', min: 1, predefinito: 1, descrizione: 'Quanti passi annullare' } },
  aiuto: { breve: 'Torna indietro di un passo: toglie l\'effetto dell\'ultimo comando.', passi: ['Scrivi U e Invio, oppure premi Ctrl+Z.'], esempio: 'U Invio',
    attenzione: 'Una proposta accettata è un passo solo: si annulla tutta insieme. Zoom e spostamenti della vista non sono passi.' },
  esegui(ctx, { passi }) {
    const nomi = [];
    for (let i = 0; i < passi; i++) { const passo = ctx.registro.annulla(); if (!passo) break; nomi.push(passo.nome); }
    if (!nomi.length) throw erroreUtente('Niente da annullare', 'vuoto');
    return { annullati: nomi, messaggio: 'Annullato: ' + nomi.join(', ') };
  }
});
comando({
  nome: 'ripeti', sigla: 'RIP', alias: ['REDO'], titolo: 'Ripeti', gruppo: 'modifica', icona: 'ripeti', ordine: 2, senzaPasso: true, subito: true, tocco: true, tavolozza: false,
  parametri: { passi: { tipo: 'numero', min: 1, predefinito: 1, descrizione: 'Quanti passi ripetere' } },
  aiuto: { breve: 'Rifà il passo appena annullato.', passi: ['Scrivi RIP e Invio, oppure premi Ctrl+Y.'], esempio: 'RIP Invio',
    attenzione: 'Dopo un comando nuovo i passi annullati non si possono più ripetere.' },
  esegui(ctx, { passi }) {
    const nomi = [];
    for (let i = 0; i < passi; i++) { const passo = ctx.registro.ripeti(); if (!passo) break; nomi.push(passo.nome); }
    if (!nomi.length) throw erroreUtente('Niente da ripetere', 'vuoto');
    return { ripetuti: nomi, messaggio: 'Ripetuto: ' + nomi.join(', ') };
  }
});

// ---------- ZOOM: sola lettura, quindi passa sopra a un comando in corso senza chiuderlo ----------
comando({
  nome: 'zoom', sigla: 'Z', titolo: 'Zoom', gruppo: 'vista', icona: 'zoom', ordine: 10, solaLettura: true, tocco: true,
  parametri: {
    modo: { tipo: 'scelta', valori: ['estensioni', 'finestra', 'fattore'], predefinito: 'estensioni', descrizione: 'estensioni: tutto il disegno; finestra: il riquadro fra due angoli; fattore: ingrandisce o riduce' },
    da: { tipo: 'punto', facoltativo: true, descrizione: 'Primo angolo della finestra' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Angolo opposto della finestra' },
    fattore: { tipo: 'numero', facoltativo: true, descrizione: 'Con modo fattore: 2 raddoppia, 0.5 dimezza' }
  },
  aiuto: {
    breve: 'Cambia la parte di disegno che si vede, senza toccare il disegno.',
    passi: ['Invio a vuoto mostra tutto il disegno (Estensioni).', 'Oppure indica due angoli opposti: si vedrà quel riquadro (Finestra).'],
    opzioni: 'Estensioni: tutti gli oggetti dei lucidi visibili. Finestra: il riquadro fra due angoli.',
    esempio: 'Z E Invio',
    attenzione: 'La rotella del mouse ingrandisce sul punto sotto il cursore; con il tasto centrale premuto, o con la barra spaziatrice, il disegno si trascina.'
  },
  esegui(ctx, { modo, da, a, fattore }) {
    if (modo === 'finestra') {
      if (!da || !a || pUguali(da, a)) throw erroreUtente('Zoom finestra: servono due angoli diversi');
      vistaInquadra(ctx.vista, rqDaPunti([da, a]), 0);
    } else if (modo === 'fattore') {
      if (!(fattore > 0)) throw erroreUtente('Zoom: il fattore deve essere maggiore di zero');
      vistaZooma(ctx.vista, fattore);
    } else {
      const tutto = docIngombro(ctx.doc);
      if (rqEVuoto(tutto)) { Object.assign(ctx.vista, { cx: 5, cy: 3.5, zoom: 60 }); notizia('vista'); return { messaggio: 'Il disegno è vuoto: vista di partenza' }; }
      vistaInquadra(ctx.vista, tutto);
    }
    notizia('vista');
    return {};
  },
  *guida(ctx) {
    let r = yield chiedi.punto('Primo angolo della finestra', { opzioni: ['Estensioni', 'Finestra'], facoltativo: true });
    if (r === null || r.opzione === 'Estensioni') return void ctx.esegui({ modo: 'estensioni' });
    if (r.opzione === 'Finestra') r = yield chiedi.punto('Primo angolo della finestra');
    const da = r, a = yield chiedi.punto('Angolo opposto', { anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
    ctx.esegui({ modo: 'finestra', da, a });
  }
});

// ---------- LUCIDO: tutto ciò che si fa ai lucidi passa da qui, anche dal pannello Lucidi ----------
comando({
  nome: 'lucido', sigla: 'LA', alias: ['LAYER', 'LUCIDI'], titolo: 'Lucido', gruppo: 'lucidi', ordine: 10,
  parametri: {
    azione: { tipo: 'scelta', valori: ['corrente', 'nuovo', 'imposta', 'elimina'], descrizione: 'corrente: sceglie il lucido su cui si disegna; nuovo: ne crea uno; imposta: ne cambia le proprietà; elimina: lo toglie se è vuoto' },
    nome: { tipo: 'testo', descrizione: 'Il nome del lucido' },
    colore: { tipo: 'scelta', valori: INCHIOSTRI, facoltativo: true, descrizione: 'L\'inchiostro del lucido' },
    visibile: { tipo: 'booleano', facoltativo: true, descrizione: 'false nasconde il lucido' },
    bloccato: { tipo: 'booleano', facoltativo: true, descrizione: 'true impedisce di cambiare i suoi oggetti' },
    tipoLinea: { tipo: 'scelta', valori: TIPI_LINEA, facoltativo: true, descrizione: 'Il tipo di linea' },
    penna: { tipo: 'numero', facoltativo: true, descrizione: 'Lo spessore della penna sulla carta, in millimetri' },
    rinomina: { tipo: 'testo', facoltativo: true, descrizione: 'Con imposta: il nuovo nome' }
  },
  aiuto: {
    breve: 'Crea un lucido, lo rende corrente, ne cambia nome, colore, visibilità e blocco, oppure lo elimina.',
    passi: ['Scegli l\'azione: Corrente, Nuovo, Imposta, Elimina.', 'Scrivi il nome del lucido.', 'Con Imposta scegli che cosa cambiare e il nuovo valore.'],
    opzioni: 'Corrente: da ora si disegna lì. Nuovo: crea il lucido e lo rende corrente. Imposta: colore, visibile, bloccato, nome. Elimina: solo se il lucido è vuoto e non è quello corrente.',
    esempio: 'LA N IMPIANTI-ELETTRICI Invio',
    attenzione: 'Su un lucido bloccato non si disegna e non si cancella. Un lucido nascosto non si vede e i suoi oggetti non si selezionano.'
  },
  esegui(ctx, { azione, nome, rinomina, ...stile }) {
    const t = ctx.t, doc = ctx.doc, campi = Object.fromEntries(Object.entries(stile).filter(([, v]) => v !== undefined));
    if (azione === 'nuovo') {
      const id = t.lucido.aggiungi({ nome, ...campi });
      t.documento({ corrente: id });
      return { lucido: id, messaggio: 'Lucido ' + nome.trim() + ' creato, ora è il corrente' };
    }
    const l = docLucido(doc, nome);
    if (!l) throw erroreUtente('Il lucido ' + nome + ' non esiste');
    if (azione === 'corrente') { if (doc.corrente !== l.id) t.documento({ corrente: l.id }); return { lucido: l.id, messaggio: 'Lucido corrente: ' + l.nome }; }
    if (azione === 'elimina') { t.lucido.togli(l.id); return { messaggio: 'Lucido ' + l.nome + ' eliminato' }; }
    if (rinomina !== undefined) campi.nome = rinomina;
    if (!Object.keys(campi).length) throw erroreUtente('Lucido: manca che cosa cambiare (colore, visibile, bloccato, rinomina, tipoLinea, penna)');
    t.lucido.cambia(l.id, campi);
    return { lucido: l.id, messaggio: 'Lucido ' + l.nome + ': ' + Object.entries(campi).map(([k, v]) => ({ nome: 'ora si chiama ' + v, colore: 'colore ' + v, visibile: v ? 'visibile' : 'nascosto', bloccato: v ? 'bloccato' : 'sbloccato', tipoLinea: 'linea ' + v, penna: 'penna ' + misura(v) + ' mm' }[k])).join(', ') };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Azione', ['Corrente', 'Nuovo', 'Imposta', 'Elimina'], { predefinito: 'Corrente' })).toLowerCase();
    const nome = yield chiedi.testo(azione === 'nuovo' ? 'Nome del nuovo lucido' : 'Nome del lucido');
    if (azione !== 'imposta') return void ctx.esegui({ azione, nome });
    const cosa = yield chiedi.opzione('Che cosa cambiare', ['Colore', 'Visibile', 'Bloccato', 'Rinomina']);
    if (cosa === 'Colore') ctx.esegui({ azione, nome, colore: yield chiedi.opzione('Colore', INCHIOSTRI) });
    else if (cosa === 'Rinomina') ctx.esegui({ azione, nome, rinomina: yield chiedi.testo('Nuovo nome') });
    else ctx.esegui({ azione, nome, [cosa.toLowerCase()]: (yield chiedi.opzione(cosa, ['Sì', 'No'])) === 'Sì' });
  }
});

// ---------- TAVOLA: per ora crea ed elimina; impaginazione e stampa arrivano con il modulo delle tavole ----------
comando({
  nome: 'tavola', sigla: 'TV', titolo: 'Tavola', gruppo: 'tavole', ordine: 10,
  parametri: {
    azione: { tipo: 'scelta', valori: ['nuova', 'elimina'], predefinito: 'nuova', descrizione: 'nuova: crea una tavola; elimina: la toglie' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome della tavola' },
    formato: { tipo: 'scelta', valori: Object.keys(FOGLI), predefinito: 'A3', descrizione: 'Il formato del foglio' },
    scala: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Il denominatore della scala: 100 per 1:100. Se manca, la scala del disegno' }
  },
  aiuto: {
    breve: 'Crea una tavola: un foglio in un formato e a una scala, di cui si vede il contorno sul disegno.',
    passi: ['Scegli Nuova o Elimina.', 'Scrivi il nome, poi il formato del foglio.'],
    esempio: 'TV N Pianta A3 Invio',
    attenzione: 'In questa versione la tavola mostra quale parte del disegno sta sul foglio; cartiglio, impaginazione e stampa non ci sono ancora.'
  },
  esegui(ctx, { azione, nome, formato, scala }) {
    if (azione === 'elimina') {
      const tavola = ctx.doc.tavole.find(v => v.nome.toLowerCase() === String(nome || '').toLowerCase() || v.id === nome);
      if (!tavola) throw erroreUtente('La tavola ' + (nome || '') + ' non esiste');
      ctx.t.tavola.togli(tavola.id);
      if (ctx.lavoro.tavola === tavola.id) ctx.lavoro.tavola = null;
      return { messaggio: 'Tavola ' + tavola.nome + ' eliminata' };
    }
    const id = ctx.t.tavola.aggiungi({ ...(nome && nome.trim() ? { nome: nome.trim() } : {}), formato, scala: scala || ctx.doc.scala });
    const tavola = ctx.doc.tavole.find(v => v.id === id);
    return { tavola: id, messaggio: 'Tavola ' + tavola.nome + ' creata: ' + tavola.formato + ', scala 1:' + tavola.scala };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Azione', ['Nuova', 'Elimina'], { predefinito: 'Nuova' })).toLowerCase();
    const nome = yield chiedi.testo('Nome della tavola', { facoltativo: azione === 'nuova' });
    if (azione === 'elimina') return void ctx.esegui({ azione, nome });
    const formato = yield chiedi.opzione('Formato', Object.keys(FOGLI), { predefinito: 'A3' });
    ctx.esegui({ azione, nome: nome || undefined, formato });
  }
});
