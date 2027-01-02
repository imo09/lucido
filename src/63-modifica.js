// COMANDI DI MODIFICA: sposta, copia, ruota, specchia, scala, offset, taglia, estendi, raccorda, esplodi. Non toccano la pagina: si provano con node.
// La geometria sta in 33-modifica.js; sposta, ruota, scala e specchia usano oggettoTrasformato, quindi valgono per ogni tipo registrato.
// Gli oggetti dei lucidi bloccati restano dove sono e il comando lo dice, come fa Cancella.

const MOD_ULTIMI = { offset: 0.1, raccordo: 0 };   // le ultime misure usate, proposte la volta dopo
const MOD_LIMITI = { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti che fanno da limite; se mancano, tutti gli oggetti visibili' };

// modUsabili(ctx, ids, 'spostare') -> { buoni: [oggetti], coda }: gli oggetti che si possono cambiare e, a parole, quanti restano fuori.
// Se non ne resta nessuno è un errore per chi usa l'app.
function modUsabili(ctx, ids, verbo) {
  const buoni = [];
  let bloccati = 0, ignoti = 0;
  for (const id of ids) {
    const o = docOggetto(ctx.doc, id), l = docLucido(ctx.doc, o.lucido);
    if (!TIPI[o.tipo]) ignoti++; else if (!l || l.bloccato) bloccati++; else buoni.push(o);
  }
  if (!buoni.length) throw erroreUtente('Nulla da ' + verbo + ': gli oggetti scelti sono ' + (bloccati ? 'su lucidi bloccati' : 'di un tipo che questa versione non conosce'), bloccati ? 'bloccato' : 'no');
  return { buoni, coda: (bloccati ? ', ' + bloccati + ' su lucidi bloccati' : '') + (ignoti ? ', ' + ignoti + ' di un tipo sconosciuto' : '') };
}
// modApplica(ctx, oggetti, matrice, copia) -> gli id cambiati, oppure quelli delle copie, nello stesso ordine degli oggetti
function modApplica(ctx, oggetti, m, copia = false) {
  const nuovi = oggetti.map(o => oggettoTrasformato(ctx.doc, o, m));
  if (copia) return modAggiungiTutti(ctx, nuovi);
  return oggetti.map((o, i) => { ctx.t.cambia(o.id, modDiversi(o, nuovi[i])); return o.id; });
}
// modAggiungiTutti(ctx, oggetti, altrimenti) -> gli id nuovi. Gli oggetti portano ancora l'id che avevano: chi ne indica un altro dello stesso
// gruppo (la porta il suo muro) segue la copia di quello. Se l'altro non è nel gruppo il legame resta com'era, oppure diventa "altrimenti".
function modAggiungiTutti(ctx, oggetti, altrimenti) {
  const nuovi = new Map(), rif = o => Object.keys(TIPI[o.tipo] ? TIPI[o.tipo].campi : {}).filter(k => TIPI[o.tipo].campi[k].tipo === 'rif' && o[k]);
  const legami = o => Object.keys(TIPI[o.tipo] ? TIPI[o.tipo].campi : {}).filter(k => TIPI[o.tipo].campi[k].tipo === 'legami' && o[k]), segue = [];
  const metti = o => { const { id, ...dati } = o; for (const k of rif(o)) dati[k] = nuovi.has(o[k]) ? nuovi.get(o[k]) : altrimenti === undefined ? o[k] : altrimenti; const suoi = legami(o); nuovi.set(id, ctx.t.aggiungi(senzaLegami(dati))); if (suoi.length) segue.push([o, suoi]); };
  for (const o of oggetti) if (!rif(o).length) metti(o);
  for (const o of oggetti) if (rif(o).length) metti(o);
  // chi segue altri oggetti segue le loro copie, se sono state copiate anche loro; altrimenti la copia non segue nessuno
  for (const [o, suoi] of segue) for (const k of suoi) if (Object.values(o[k]).flat().every(id => nuovi.has(id))) ctx.t.cambia(nuovi.get(o.id), { [k]: Object.fromEntries(Object.entries(o[k]).map(([nome, ids]) => [nome, ids.map(id => nuovi.get(id))])) });
  return oggetti.map(o => nuovi.get(o.id));
}
// modFantasmi(ctx, ids, matrice) -> gli oggetti come sarebbero dopo la trasformazione, per l'anteprima (al massimo 80: oltre, il mouse rallenterebbe)
const modFantasmi = (ctx, ids, m) => ids.slice(0, 80).map(id => docOggetto(ctx.doc, id)).filter(o => o && TIPI[o.tipo]).map(o => oggettoTrasformato(ctx.doc, o, m));
// modScelta(ctx, invito): se ci sono già oggetti selezionati il comando lavora su quelli, altrimenti li chiede
function* modScelta(ctx, invito) { return ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione(invito); }
// modSostituisci(ctx, oggetto, pezzi) -> { cambiati, creati, tolti }: mette i pezzi al posto dell'oggetto. Il primo pezzo, se è dello stesso tipo, tiene il suo id.
function modSostituisci(ctx, o, pezzi) {
  const esito = { cambiati: [], creati: [], tolti: [] }, [primo, ...altri] = pezzi;
  const vuoti = Object.fromEntries(Object.keys(TIPI[o.tipo].campi).filter(k => o[k] !== undefined && TIPI[o.tipo].campi[k].facoltativo).map(k => [k, undefined]));   // ciò che il pezzo non ha più (gli archi)
  if (primo && primo.tipo === o.tipo) { ctx.t.cambia(o.id, { ...vuoti, ...modCampi(primo) }); esito.cambiati.push(o.id); }
  else { ctx.t.togli(o.id); esito.tolti.push(o.id); if (primo) altri.unshift(primo); }
  for (const pezzo of altri) esito.creati.push(ctx.t.aggiungi(pezzo));
  return esito;
}

// ---------- SPOSTA ----------
comando({
  nome: 'sposta', sigla: 'M', alias: ['MOVE'], titolo: 'Sposta', gruppo: 'modifica', icona: 'sposta', ordine: 10,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da spostare', invito: 'Seleziona gli oggetti da spostare' },
    da: { tipo: 'punto', descrizione: 'Il punto base' },
    a: { tipo: 'punto', descrizione: 'Dove deve finire il punto base' },
    aggancia: { tipo: 'booleano', predefinito: false, descrizione: 'true: i pezzi da parete appoggiati a un muro restano appoggiati, al muro più vicino all\'arrivo, e si girano di conseguenza. Senza, lo spostamento è quello esatto' }
  },
  aiuto: {
    breve: 'Sposta gli oggetti selezionati da un punto a un altro.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica il punto base: un punto qualsiasi da cui misurare lo spostamento.', 'Indica il punto di arrivo, con un clic o con le coordinate relative, per esempio @1,50;0.'],
    opzioni: 'Un pezzo appoggiato a un muro, per esempio un wc, resta contro un muro: il più vicino all\'arrivo. Una fila di pezzi sulla stessa parete resta in fila. Libero li stacca, Muro li riattacca. Le coordinate scritte valgono come sono.',
    esempio: 'M tutto Invio 0;0 @1,50;0',
    attenzione: 'Se ci sono già oggetti selezionati il comando lavora su quelli. Gli oggetti dei lucidi bloccati restano dove sono.'
  },
  esegui(ctx, { oggetti, da, a, aggancia }) {
    if (pUguali(da, a)) throw erroreUtente('Sposta: punto base e punto di arrivo coincidono');
    const { buoni, coda } = modUsabili(ctx, oggetti, 'spostare');
    const parete = aggancia ? edilLungoParete(ctx.doc, buoni, da, a) : null, cambiati = modApplica(ctx, buoni, parete || matTrasla(a[0] - da[0], a[1] - da[1]));
    return { cambiati, messaggio: conta(cambiati.length, 'oggetto spostato', 'oggetti spostati') + (parete ? ' contro il muro' : ' di ' + misura(pDist(da, a)) + ' m') + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da spostare');
    const da = yield chiedi.punto('Punto base');
    const pezzi = oggetti.map(id => docOggetto(ctx.doc, id)).filter(o => lucidoUsabile(ctx.doc, o)), appoggiati = pezzi.length > 0 && !!edilLungoParete(ctx.doc, pezzi, da, da);
    for (let muro = appoggiati; ;) {
      const dove = p => (muro && edilLungoParete(ctx.doc, pezzi, da, p)) || matTrasla(p[0] - da[0], p[1] - da[1]);
      const a = yield chiedi.punto('Punto di arrivo', { da, ...(appoggiati ? { opzioni: [muro ? 'Libero' : 'Muro'] } : {}), anteprima: p => [{ tipo: 'linea', da, a: p }, ...modFantasmi(ctx, oggetti, dove(p))] });
      if (a.opzione) { muro = a.opzione === 'Muro'; continue; }
      if (ctx.esatto) muro = false;
      if (muro && !pUguali(da, a) && pUguali(matPunto(dove(a), pezzi[0].pos), pezzi[0].pos)) return void ctx.di('I pezzi sono rimasti dov\'erano: per staccarli dal muro scegli Libero');
      return void ctx.esegui({ oggetti, da, a, ...(muro ? { aggancia: true } : {}) });
    }
  }
});

// ---------- COPIA ----------
comando({
  nome: 'copia', sigla: 'CO', alias: ['COPY', 'CP'], titolo: 'Copia', gruppo: 'modifica', icona: 'copia', ordine: 20,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da copiare', invito: 'Seleziona gli oggetti da copiare' },
    da: { tipo: 'punto', descrizione: 'Il punto base' },
    a: { tipo: 'punto', descrizione: 'Dove deve finire il punto base della copia' }
  },
  aiuto: {
    breve: 'Fa una copia degli oggetti selezionati, spostata da un punto a un altro.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica il punto base.', 'Indica il punto di arrivo: nasce una copia. Altri punti fanno altre copie.', 'Invio per finire.'],
    esempio: 'CO tutto Invio 0;0 @5;0 Invio',
    attenzione: 'Le copie stanno sugli stessi lucidi degli originali. Tutte le copie di un comando sono un solo passo di Annulla.'
  },
  esegui(ctx, { oggetti, da, a }) {
    if (pUguali(da, a)) throw erroreUtente('Copia: punto base e punto di arrivo coincidono');
    const { buoni, coda } = modUsabili(ctx, oggetti, 'copiare');
    const creati = modApplica(ctx, buoni, matTrasla(a[0] - da[0], a[1] - da[1]), true);
    return { creati, messaggio: conta(creati.length, 'oggetto copiato', 'oggetti copiati') + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da copiare');
    const da = yield chiedi.punto('Punto base');
    for (let fatte = 0; ; fatte++) {
      const a = yield chiedi.punto(fatte ? 'Punto di arrivo di un\'altra copia' : 'Punto di arrivo', { da, facoltativo: fatte > 0, anteprima: p => [{ tipo: 'linea', da, a: p }, ...modFantasmi(ctx, oggetti, matTrasla(p[0] - da[0], p[1] - da[1]))] });
      if (a === null) return;
      ctx.esegui({ oggetti, da, a });
    }
  }
});

// ---------- RUOTA ----------
comando({
  nome: 'ruota', sigla: 'RO', alias: ['ROTATE'], titolo: 'Ruota', gruppo: 'modifica', icona: 'ruota', ordine: 30,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da ruotare', invito: 'Seleziona gli oggetti da ruotare' },
    centro: { tipo: 'punto', descrizione: 'Il punto intorno a cui ruotare' },
    angolo: { tipo: 'angolo', descrizione: 'Di quanti gradi, in senso antiorario; negativo per il senso orario' },
    copia: { tipo: 'booleano', facoltativo: true, descrizione: 'true ruota una copia e lascia gli originali' }
  },
  aiuto: {
    breve: 'Ruota gli oggetti selezionati intorno a un punto.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica il centro di rotazione.', 'Scrivi l\'angolo in gradi, oppure fai clic: vale la direzione dal centro al clic.'],
    opzioni: 'Copia: ruota una copia e lascia gli originali dove sono.',
    esempio: 'RO tutto Invio 0;0 90',
    attenzione: 'Gli angoli sono antiorari: 90 porta ciò che guarda a destra a guardare in alto. Un numero negativo ruota in senso orario.'
  },
  esegui(ctx, { oggetti, centro, angolo, copia }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'ruotare');
    const fatti = modApplica(ctx, buoni, matRuota(angolo, centro), !!copia);
    return { [copia ? 'creati' : 'cambiati']: fatti, messaggio: conta(fatti.length, copia ? 'copia ruotata' : 'oggetto ruotato', copia ? 'copie ruotate' : 'oggetti ruotati') + ' di ' + gradi(angolo) + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da ruotare');
    const centro = yield chiedi.punto('Centro di rotazione');
    let copia = false;
    for (;;) {
      const angolo = yield chiedi.angolo('Angolo di rotazione', { da: centro, opzioni: copia ? [] : ['Copia'], anteprima: p => (pUguali(p, centro) ? [] : [{ tipo: 'linea', da: centro, a: p }, ...modFantasmi(ctx, oggetti, matRuota(pAngolo(centro, p), centro))]) });
      if (angolo && angolo.opzione) { copia = true; continue; }
      return void ctx.esegui({ oggetti, centro, angolo, ...(copia ? { copia } : {}) });
    }
  }
});

// ---------- SPECCHIA ----------
comando({
  nome: 'specchia', sigla: 'MI', alias: ['MIRROR'], titolo: 'Specchia', gruppo: 'modifica', icona: 'specchia', ordine: 40,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da specchiare', invito: 'Seleziona gli oggetti da specchiare' },
    da: { tipo: 'punto', descrizione: 'Primo punto dell\'asse di specchio' },
    a: { tipo: 'punto', descrizione: 'Secondo punto dell\'asse di specchio' },
    cancella: { tipo: 'booleano', predefinito: false, descrizione: 'true toglie gli originali e lascia solo la copia specchiata' }
  },
  aiuto: {
    breve: 'Fa la copia speculare degli oggetti selezionati rispetto a un asse.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica due punti: la retta che li unisce è l\'asse di specchio.', 'Scegli se cancellare gli originali: Invio li tiene.'],
    esempio: 'MI tutto Invio 0;0 0;1 No',
    attenzione: 'I testi specchiati restano leggibili: cambiano posto, non verso.'
  },
  esegui(ctx, { oggetti, da, a, cancella }) {
    if (pUguali(da, a)) throw erroreUtente('Specchia: i due punti dell\'asse coincidono');
    const { buoni, coda } = modUsabili(ctx, oggetti, 'specchiare');
    const fatti = modApplica(ctx, buoni, matSpecchia(da, a), !cancella);
    return { [cancella ? 'cambiati' : 'creati']: fatti, messaggio: conta(fatti.length, 'oggetto specchiato', 'oggetti specchiati') + (cancella ? ', originali tolti' : '') + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da specchiare');
    const da = yield chiedi.punto('Primo punto dell\'asse');
    const a = yield chiedi.punto('Secondo punto dell\'asse', { da, anteprima: p => (pUguali(p, da) ? [] : [{ tipo: 'linea', da, a: p }, ...modFantasmi(ctx, oggetti, matSpecchia(da, p))]) });
    const cancella = (yield chiedi.opzione('Cancellare gli originali', ['Sì', 'No'], { predefinito: 'No' })) === 'Sì';
    ctx.esegui({ oggetti, da, a, cancella });
  }
});

// ---------- SCALA ----------
comando({
  nome: 'scala', sigla: 'SC', alias: ['SCALE'], titolo: 'Scala', gruppo: 'modifica', icona: 'scala', ordine: 50,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da ingrandire o ridurre', invito: 'Seleziona gli oggetti da scalare' },
    centro: { tipo: 'punto', descrizione: 'Il punto che resta fermo' },
    fattore: { tipo: 'numero', descrizione: 'Di quanto: 2 raddoppia, 0.5 dimezza. Maggiore di zero' }
  },
  aiuto: {
    breve: 'Ingrandisce o riduce gli oggetti selezionati rispetto a un punto che resta fermo.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica il punto base, quello che resta fermo.', 'Scrivi il fattore: 2 raddoppia, 0,5 dimezza.'],
    opzioni: 'Riferimento: si indicano una lunghezza di adesso e quella che deve diventare; il fattore si calcola da solo.',
    esempio: 'SC tutto Invio 0;0 2',
    attenzione: 'Cambiano anche raggi, altezze dei testi e passi dei tratteggi. Non è la scala di stampa: quella si sceglie nella tavola.'
  },
  esegui(ctx, { oggetti, centro, fattore }) {
    if (!(fattore > 0)) throw erroreUtente('Scala: il fattore deve essere maggiore di zero');
    const { buoni, coda } = modUsabili(ctx, oggetti, 'scalare');
    const cambiati = modApplica(ctx, buoni, matScala(fattore, centro));
    return { cambiati, messaggio: conta(cambiati.length, 'oggetto scalato', 'oggetti scalati') + ' di ' + misura(fattore, 3) + ' volte' + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da scalare');
    const centro = yield chiedi.punto('Punto base');
    let fattore = yield chiedi.numero('Fattore di scala', { opzioni: ['Riferimento'] });
    if (fattore && fattore.opzione) {
      const prima = yield chiedi.distanza('Lunghezza di riferimento', { da: centro });
      fattore = (yield chiedi.distanza('Nuova lunghezza', { da: centro, anteprima: p => (pUguali(p, centro) ? [] : [{ tipo: 'linea', da: centro, a: p }, ...modFantasmi(ctx, oggetti, matScala(pDist(centro, p) / prima, centro))]) })) / prima;
    }
    ctx.esegui({ oggetti, centro, fattore });
  }
});

// ---------- OFFSET ----------
comando({
  nome: 'offset', sigla: 'O', titolo: 'Offset', gruppo: 'modifica', icona: 'offset', ordine: 60,
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'L\'oggetto da cui partire: linea, polilinea, cerchio o arco' },
    distanza: { tipo: 'distanza', predefinito: 0.1, descrizione: 'A che distanza mettere la copia parallela' },
    lato: { tipo: 'punto', descrizione: 'Un punto dalla parte in cui metterla' }
  },
  aiuto: {
    breve: 'Crea una copia parallela di un oggetto, a una distanza data.',
    passi: ['Scrivi la distanza, oppure Invio per quella proposta.', 'Fai clic sull\'oggetto.', 'Fai clic dalla parte in cui vuoi la copia.', 'Continua con altri oggetti, oppure Invio per finire.'],
    esempio: 'O 0,30 Invio',
    attenzione: 'Vale per linee, polilinee, cerchi e archi. In una polilinea gli spigoli restano vivi; se la distanza è più grande delle rientranze la copia si incrocia e va ripulita a mano.'
  },
  esegui(ctx, { oggetto, distanza, lato }) {
    const id = ctx.t.aggiungi(modOffset(docOggetto(ctx.doc, oggetto), distanza, lato));
    return { creati: [id], messaggio: 'Copia parallela a ' + misura(distanza) + ' m' };
  },
  *guida(ctx) {
    const distanza = yield chiedi.distanza('Distanza', { predefinito: MOD_ULTIMI.offset });
    MOD_ULTIMI.offset = distanza;
    for (;;) {
      const scelto = yield chiedi.oggetto('Oggetto da copiare in parallelo', { facoltativo: true });
      if (!scelto) return;
      const lato = yield chiedi.punto('Da che parte', { anteprima: p => { try { return [modOffset(docOggetto(ctx.doc, scelto.id), distanza, p)]; } catch (e) { return []; } } });
      ctx.esegui({ oggetto: scelto.id, distanza, lato });
    }
  }
});

// Taglia ed Estendi hanno lo stesso dialogo: prima i limiti (Invio a vuoto li prende tutti), poi un clic per ogni tratto, con Indietro.
function* modGuidaLimiti(ctx, invitoLimiti, invitoTratto, nome) {
  ctx.selezione.svuota();
  const scelti = yield chiedi.selezione(invitoLimiti, { facoltativo: true });
  ctx.selezione.svuota();   // i limiti non restano evidenziati: coprirebbero ciò che si sta tagliando
  const limiti = scelti && scelti.length ? { limiti: scelti } : {}, fatti = [];
  for (;;) {
    const r = yield chiedi.oggetto(invitoTratto, { facoltativo: true, opzioni: fatti.length ? ['Indietro'] : [] });
    if (r === null) return;
    if (r.opzione) { ctx.t.tornaA(fatti.pop()); continue; }
    if (!r.punto) { ctx.di(nome + ': il tratto si indica con un clic sul disegno'); continue; }
    const segno = ctx.t.ops.length;
    if (ctx.esegui({ oggetto: r.id, punto: r.punto, ...limiti }, { zitto: true })) fatti.push(segno);
  }
}

// ---------- TAGLIA ----------
comando({
  nome: 'taglia', sigla: 'TR', alias: ['TRIM'], titolo: 'Taglia', gruppo: 'modifica', icona: 'taglia', ordine: 70,
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'L\'oggetto da tagliare: linea, polilinea, cerchio o arco' },
    punto: { tipo: 'punto', descrizione: 'Un punto sul tratto da togliere' },
    limiti: MOD_LIMITI
  },
  aiuto: {
    breve: 'Toglie il tratto di un oggetto compreso fra gli incroci con altri oggetti.',
    passi: ['Seleziona gli oggetti che fanno da limite e premi Invio. Invio a vuoto li usa tutti.', 'Fai clic sul tratto da togliere.', 'Continua con altri tratti, oppure Invio per finire.'],
    opzioni: 'Indietro: rimette l\'ultimo tratto tolto.',
    esempio: 'TR Invio',
    attenzione: 'Vale per linee, polilinee, cerchi e archi. Per aprire un cerchio o una polilinea chiusa servono due incroci. Se il tratto non incontra nessun limite non viene tolto: per quello c\'è Cancella.'
  },
  esegui(ctx, { oggetto, punto, limiti }) {
    const o = docOggetto(ctx.doc, oggetto), esito = modSostituisci(ctx, o, modTaglia(ctx.doc, o, punto, limiti));
    return { ...esito, messaggio: 'Tolto un tratto: ' + modTitolo(o) };
  },
  *guida(ctx) { yield* modGuidaLimiti(ctx, 'Limiti di taglio: selezionali, oppure Invio per usare tutti gli oggetti', 'Tratto da togliere', 'Taglia'); }
});

// ---------- ESTENDI ----------
comando({
  nome: 'estendi', sigla: 'EX', alias: ['EXTEND'], titolo: 'Estendi', gruppo: 'modifica', icona: 'estendi', ordine: 80,
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'L\'oggetto da allungare: linea, polilinea aperta o arco' },
    punto: { tipo: 'punto', descrizione: 'Un punto vicino all\'estremo da allungare' },
    limiti: MOD_LIMITI
  },
  aiuto: {
    breve: 'Allunga un oggetto fino al primo oggetto che incontra.',
    passi: ['Seleziona gli oggetti che fanno da limite e premi Invio. Invio a vuoto li usa tutti.', 'Fai clic sull\'oggetto, vicino all\'estremo da allungare.', 'Continua con altri oggetti, oppure Invio per finire.'],
    opzioni: 'Indietro: riporta l\'ultimo oggetto com\'era.',
    esempio: 'EX Invio',
    attenzione: 'Vale per linee, polilinee aperte e archi. L\'oggetto si allunga nella sua direzione; un arco prosegue lungo il suo cerchio.'
  },
  esegui(ctx, { oggetto, punto, limiti }) {
    const o = docOggetto(ctx.doc, oggetto);
    ctx.t.cambia(oggetto, modEstendi(ctx.doc, o, punto, limiti));
    return { cambiati: [oggetto], messaggio: 'Allungato fino al limite: ' + modTitolo(o) };
  },
  *guida(ctx) { yield* modGuidaLimiti(ctx, 'Limiti a cui arrivare: selezionali, oppure Invio per usare tutti gli oggetti', 'Oggetto da allungare, vicino all\'estremo', 'Estendi'); }
});

// ---------- RACCORDA ----------
comando({
  nome: 'raccorda', sigla: 'F', alias: ['FILLET'], titolo: 'Raccorda', gruppo: 'modifica', icona: 'raccorda', ordine: 90,
  parametri: {
    primo: { tipo: 'oggetto', descrizione: 'La prima linea, oppure una polilinea' },
    secondo: { tipo: 'oggetto', facoltativo: true, descrizione: 'La seconda linea. Per il vertice di una polilinea è di nuovo la polilinea, con i due punti; se manca si raccordano tutti i suoi vertici' },
    raggio: { tipo: 'numero', min: 0, predefinito: 0, descrizione: 'Il raggio dell\'arco di raccordo, in metri; zero porta le due linee a incontrarsi a spigolo' },
    punto1: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto sulla parte della prima linea da tenere; se manca, la più lunga' },
    punto2: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto sulla parte della seconda linea da tenere; se manca, la più lunga' }
  },
  aiuto: {
    breve: 'Unisce due linee, o due lati vicini di una polilinea, con un arco di raccordo; con raggio zero li porta a incontrarsi a spigolo.',
    passi: ['Fai clic sulla prima linea, dalla parte da tenere.', 'Fai clic sulla seconda linea, dalla parte da tenere.'],
    opzioni: 'Raggio: cambia il raggio del raccordo; resta valido per le volte dopo. Zero fa lo spigolo. Tutti: raccorda in una volta i vertici di una polilinea.',
    esempio: 'F R 0,50',
    attenzione: 'Allunga o accorcia le due linee fino al raccordo. In una polilinea i due clic vanno su due lati dritti vicini, e l\'arco ne diventa un lato; un vertice già raccordato si rifà con un altro raggio. Le linee parallele non si raccordano.'
  },
  esegui(ctx, { primo, secondo, raggio, punto1, punto2 }) {
    if (!secondo) {
      const { campi, fatti, saltati } = modRaccordaTutti(docOggetto(ctx.doc, primo), raggio);
      ctx.t.cambia(primo, { archi: undefined, ...campi });
      return { cambiati: [primo], messaggio: conta(fatti, 'vertice raccordato', 'vertici raccordati') + ' con raggio ' + misura(raggio) + ' m' + (saltati ? ', ' + conta(saltati, 'lasciato', 'lasciati') + ' com\'era: il raggio non ci sta' : '') };
    }
    if (primo === secondo && docOggetto(ctx.doc, primo).tipo === 'polilinea') {
      ctx.t.cambia(primo, { archi: undefined, ...modRaccordaLati(docOggetto(ctx.doc, primo), raggio, punto1, punto2) });
      return { cambiati: [primo], messaggio: raggio > 0 ? 'Vertice raccordato con raggio ' + misura(raggio) + ' m' : 'Vertice a spigolo' };
    }
    const o1 = docOggetto(ctx.doc, primo), o2 = docOggetto(ctx.doc, secondo), r = modRaccorda(o1, o2, raggio, punto1 || null, punto2 || null);
    ctx.t.cambia(primo, r.primo); ctx.t.cambia(secondo, r.secondo);
    const creati = r.arco ? [ctx.t.aggiungi({ ...r.arco, ...modStile(o1) })] : [];
    return { cambiati: [primo, secondo], creati, messaggio: r.arco ? 'Raccordo di raggio ' + misura(raggio) + ' m' : 'Linee unite a spigolo' };
  },
  *guida(ctx) {
    let raggio = MOD_ULTIMI.raccordo, primo;
    for (;;) {
      primo = yield chiedi.oggetto('Prima linea (raggio ' + misura(raggio) + ')', { opzioni: ['Raggio', 'Tutti'] });
      if (!primo.opzione) break;
      if (primo.opzione === 'Tutti') { const { id } = yield chiedi.oggetto('Polilinea di cui raccordare i vertici (raggio ' + misura(raggio) + ')'); return void ctx.esegui({ primo: id, raggio }); }
      MOD_ULTIMI.raccordo = raggio = yield chiedi.numero('Raggio del raccordo', { predefinito: raggio, min: 0 });
    }
    const secondo = yield chiedi.oggetto('Seconda linea');
    ctx.esegui({ primo: primo.id, secondo: secondo.id, raggio, ...(primo.punto ? { punto1: primo.punto } : {}), ...(secondo.punto ? { punto2: secondo.punto } : {}) });
  }
});

// ---------- ESPLODI ----------
comando({
  nome: 'esplodi', sigla: 'X', alias: ['EXPLODE'], titolo: 'Esplodi', gruppo: 'modifica', icona: 'esplodi', ordine: 95,
  parametri: { oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da scomporre', invito: 'Seleziona gli oggetti da esplodere' } },
  aiuto: {
    breve: 'Scompone un oggetto nei suoi pezzi semplici: una polilinea nelle sue linee e nei suoi archi, un blocco nei suoi oggetti.',
    passi: ['Seleziona gli oggetti e premi Invio.'],
    esempio: 'X tutto Invio',
    attenzione: 'Quote e tratteggi diventano linee e testi sciolti: la misura di una quota esplosa non si aggiorna più. Linee, cerchi, archi e testi sono già semplici e restano come sono.'
  },
  esegui(ctx, { oggetti }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'esplodere'), tolti = [], creati = [];
    let semplici = 0;
    for (const o of buoni) {
      const pezzi = modEsplodi(ctx.doc, o);
      if (!pezzi || !pezzi.length) { semplici++; continue; }
      ctx.t.togli(o.id); tolti.push(o.id);
      for (const pezzo of pezzi) creati.push(ctx.t.aggiungi(pezzo));
    }
    if (!tolti.length) throw erroreUtente('Nulla da esplodere: linee, cerchi, archi e testi sono già oggetti semplici');
    return { tolti, creati, messaggio: conta(tolti.length, 'oggetto esploso', 'oggetti esplosi') + ' in ' + conta(creati.length, 'pezzo', 'pezzi') + (semplici ? ', ' + semplici + ' già semplici' : '') + coda };
  },
  *guida(ctx) { ctx.esegui({ oggetti: yield* modScelta(ctx, 'Seleziona gli oggetti da esplodere') }); }
});
