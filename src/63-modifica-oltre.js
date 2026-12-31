// COMANDI DI MODIFICA, SECONDA PARTE: serie, stira, unisci, copia proprietà, spezza, dividi, cima, allinea, ordine di visualizzazione.
// Non toccano la pagina: si provano con node (prove/maniglie-comandi.test.mjs). La geometria sta in 33-modifica-oltre.js.

const MOD_ULTIMI_OLTRE = { cima1: 0.1, cima2: 0.1, parti: 2 };   // le ultime misure usate, proposte la volta dopo
// modIntero(n, minimo, 'Serie: le righe') -> n, oppure un errore per chi usa l'app
function modIntero(n, minimo, cosa) { if (!Number.isInteger(n) || n < minimo) throw erroreUtente(cosa + ' devono essere un numero intero, almeno ' + minimo); return n; }
// modCentro(doc, oggetti) -> il centro del riquadro che li contiene
const modCentro = (doc, oggetti) => { const r = oggetti.reduce((x, o) => rqUnisci(x, oggettoIngombro(doc, o)), rqVuoto()); return rqEVuoto(r) ? [0, 0] : rqCentro(r); };

// ---------- SERIE ----------
comando({
  nome: 'serie', sigla: 'SR', alias: ['ARRAY'], titolo: 'Serie', gruppo: 'modifica', icona: 'serie', ordine: 52,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da ripetere', invito: 'Seleziona gli oggetti da ripetere' },
    tipo: { tipo: 'scelta', valori: ['rettangolare', 'polare'], predefinito: 'rettangolare', descrizione: 'rettangolare: righe e colonne; polare: intorno a un centro' },
    colonne: { tipo: 'numero', predefinito: 1, min: 1, descrizione: 'Rettangolare: quante colonne, lungo X, contando l\'originale' },
    righe: { tipo: 'numero', predefinito: 1, min: 1, descrizione: 'Rettangolare: quante righe, lungo Y, contando l\'originale' },
    passoX: { tipo: 'numero', facoltativo: true, descrizione: 'Rettangolare: distanza fra una colonna e l\'altra, in metri; negativa verso sinistra' },
    passoY: { tipo: 'numero', facoltativo: true, descrizione: 'Rettangolare: distanza fra una riga e l\'altra, in metri; negativa verso il basso' },
    centro: { tipo: 'punto', facoltativo: true, descrizione: 'Polare: il centro intorno a cui ripetere' },
    quanti: { tipo: 'numero', facoltativo: true, min: 2, descrizione: 'Polare: quanti elementi in tutto, contando l\'originale' },
    angolo: { tipo: 'angolo', predefinito: 360, descrizione: 'Polare: l\'angolo da riempire; 360 fa il giro completo, negativo in senso orario' },
    ruota: { tipo: 'booleano', predefinito: true, descrizione: 'Polare: false lascia dritte le copie' }
  },
  aiuto: {
    breve: 'Ripete gli oggetti selezionati in righe e colonne, oppure in cerchio intorno a un centro.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Scegli Rettangolare o Polare.', 'Rettangolare: colonne, righe, poi la distanza fra le colonne e fra le righe.', 'Polare: centro, numero di elementi, angolo da riempire, copie ruotate sì o no.'],
    opzioni: 'Una distanza negativa va verso sinistra o verso il basso.',
    esempio: 'SR tutto Invio R 4 2 3,00 5,00',
    attenzione: 'I numeri contano anche l\'originale: 4 colonne sono tre copie più quello che c\'è già. La distanza si misura da un elemento al successivo, non è lo spazio vuoto fra i due. Le copie sono oggetti sciolti: cambiare l\'originale non le cambia. Porte e finestre ripetute con il loro muro stanno nel muro nuovo.'
  },
  esegui(ctx, { oggetti, tipo, colonne, righe, passoX, passoY, centro, quanti, angolo, ruota }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'ripetere');
    let matrici;
    if (tipo === 'polare') {
      if (!centro || !quanti) throw erroreUtente('Serie polare: servono il centro e il numero di elementi', 'argomento');
      if (Math.abs(angolo) < 1e-9 || Math.abs(angolo) > 360 + 1e-9) throw erroreUtente('Serie polare: l\'angolo da riempire va da 0 a 360 gradi');
      modIntero(quanti, 2, 'Serie: gli elementi');
      if (buoni.length * quanti > MOD_MASSIMO) throw erroreUtente('Serie: verrebbero più di ' + MOD_MASSIMO + ' oggetti');
      matrici = modSeriePolare(centro, quanti, angolo, ruota, modCentro(ctx.doc, buoni));
    } else {
      modIntero(colonne, 1, 'Serie: le colonne'); modIntero(righe, 1, 'Serie: le righe');
      if (colonne * righe < 2) throw erroreUtente('Serie: servono almeno due righe o due colonne');
      if ((colonne > 1 && !passoX) || (righe > 1 && !passoY)) throw erroreUtente('Serie: manca la distanza fra le ' + (colonne > 1 && !passoX ? 'colonne' : 'righe'), 'argomento');
      if (buoni.length * colonne * righe > MOD_MASSIMO) throw erroreUtente('Serie: verrebbero più di ' + MOD_MASSIMO + ' oggetti');
      matrici = modSerieGriglia(righe, colonne, passoX || 0, passoY || 0);
    }
    const creati = matrici.flatMap(m => modApplica(ctx, buoni, m, true));
    return { creati, messaggio: (tipo === 'polare' ? 'Serie polare di ' + quanti : 'Serie di ' + colonne + ' x ' + righe) + ': ' + conta(creati.length, 'oggetto nuovo', 'oggetti nuovi') + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da ripetere');
    const tipo = (yield chiedi.opzione('Come ripeterli', ['Rettangolare', 'Polare'], { predefinito: 'Rettangolare' })).toLowerCase();
    // una copia per volta è di più di quanto serve: per l'anteprima ne bastano duecento
    const fantasmi = matrici => { const scelte = matrici.slice(0, Math.max(1, Math.floor(200 / oggetti.length))); return scelte.flatMap(m => modFantasmi(ctx, oggetti, m)); };
    if (tipo === 'polare') {
      const centro = yield chiedi.punto('Centro'), quanti = yield chiedi.numero('Quanti elementi, con l\'originale', { min: 2 });
      const angolo = yield chiedi.angolo('Angolo da riempire', { predefinito: 360 }), ruota = (yield chiedi.opzione('Ruotare le copie', ['Sì', 'No'], { predefinito: 'Sì' })) === 'Sì';
      return void ctx.esegui({ oggetti, tipo, centro, quanti, angolo, ruota });
    }
    const colonne = yield chiedi.numero('Colonne, con l\'originale', { min: 1, predefinito: 2 }), righe = yield chiedi.numero('Righe, con l\'originale', { min: 1, predefinito: 1 });
    const argomenti = { oggetti, tipo, colonne, righe }, da = modCentro(ctx.doc, oggetti.map(id => docOggetto(ctx.doc, id)).filter(Boolean)), interi = Number.isInteger(colonne) && Number.isInteger(righe);
    // la distanza si scrive, anche negativa, oppure si dà con un clic: vale la parte lungo X o lungo Y dal centro degli oggetti
    const distanza = function* (nome, asse) {
      const r = yield chiedi.numero('Distanza fra le ' + nome, { opzioni: ['Clic'] });
      if (!r.opzione) return r;
      const p = yield chiedi.punto('Dove cade il centro ' + (asse ? 'della riga' : 'della colonna') + ' successiva', { da, anteprima: q => (interi ? fantasmi(asse ? modSerieGriglia(righe, colonne, argomenti.passoX || 0, q[1] - da[1]) : modSerieGriglia(1, colonne, q[0] - da[0], 0)) : []) });
      return p[asse] - da[asse];
    };
    if (colonne > 1) argomenti.passoX = yield* distanza('colonne', 0);
    if (righe > 1) argomenti.passoY = yield* distanza('righe', 1);
    ctx.esegui(argomenti);
  }
});

// ---------- STIRA ----------
// modStiraTutti(ctx, oggetti, riquadro, spostamento) -> gli oggetti cambiati, come { id, campi }. Muri prima, aperture poi: quelle dei muri
// mossi tutti interi le porta con sé il registro, le altre scorrono lungo il loro muro.
function modStiraTutti(doc, oggetti, rq, d) {
  const cambi = [], muri = new Map();
  for (const o of oggetti) {
    if (EDIL_APERTURE.includes(o.tipo) && o.muro && docOggetto(doc, o.muro)) continue;
    const campi = modStira(o, rq, d);
    if (!campi) continue;
    if (ePunto(o.da) && ePunto(o.a) && pUguali({ ...o, ...campi }.da, { ...o, ...campi }.a, MOD_FINE)) throw erroreUtente('Stira: ' + modTitolo(o) + ' avrebbe lunghezza zero');
    cambi.push({ id: o.id, campi });
    if (o.tipo === 'muro') muri.set(o.id, campi);
  }
  for (const o of oggetti) {
    if (!EDIL_APERTURE.includes(o.tipo) || !o.muro || !docOggetto(doc, o.muro) || !edilEstremi(o).every(p => rqContienePunto(rq, p))) continue;
    const suo = muri.get(o.muro), muro = { ...docOggetto(doc, o.muro), ...suo }, m = edilMuro(muro);
    if (suo && suo.da && suo.a) continue;
    const pos = pSomma(o.pos, d), dentro = edilVano({ ...o, pos }, m);
    if (suo && dentro) cambi.push({ id: o.id, campi: { pos } });
    else if (!suo) { const campi = manDi(doc, o).find(x => x.nome === 'pos').muovi(pos); if (!pUguali(campi.pos, o.pos)) cambi.push({ id: o.id, campi }); }
  }
  return cambi;
}
comando({
  nome: 'stira', sigla: 'S', alias: ['STRETCH'], titolo: 'Stira', gruppo: 'modifica', icona: 'stira', ordine: 54,
  parametri: {
    angolo1: { tipo: 'punto', descrizione: 'Un angolo del riquadro che prende i punti da muovere' },
    angolo2: { tipo: 'punto', descrizione: 'L\'angolo opposto' },
    da: { tipo: 'punto', descrizione: 'Il punto base' },
    a: { tipo: 'punto', descrizione: 'Dove deve finire il punto base' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Solo questi oggetti; se mancano, tutti quelli visibili e non bloccati' }
  },
  aiuto: {
    breve: 'Sposta solo i punti che stanno in un riquadro: ciò che è a cavallo si allunga o si accorcia, ciò che è tutto dentro si sposta.',
    passi: ['Indica due angoli del riquadro intorno alla parte da muovere.', 'Indica il punto base.', 'Indica il punto di arrivo, con un clic o con le coordinate relative, per esempio @0,50;0.'],
    esempio: 'S 3,5;-1 5;4 0;0 @1;0',
    attenzione: 'Se ci sono oggetti selezionati stira solo quelli. Cerchi, testi e blocchi non si deformano: se il loro centro o il punto di inserimento è nel riquadro si spostano interi. Porte e finestre restano nel loro muro.'
  },
  esegui(ctx, { angolo1, angolo2, da, a, oggetti }) {
    if (pUguali(da, a)) throw erroreUtente('Stira: punto base e punto di arrivo coincidono');
    const tutti = oggetti || ctx.doc.oggetti.filter(o => lucidoUsabile(ctx.doc, o, false)).map(o => o.id);
    if (!tutti.length) throw erroreUtente('Stira: non ci sono oggetti');
    const { buoni, coda } = modUsabili(ctx, tutti, 'stirare'), cambi = modStiraTutti(ctx.doc, buoni, rqDaPunti([angolo1, angolo2]), pMeno(a, da));
    if (!cambi.length) throw erroreUtente('Stira: nel riquadro non c\'è nessun punto da muovere');
    for (const { id, campi } of cambi) ctx.t.cambia(id, campi);
    return { cambiati: cambi.map(c => c.id), messaggio: conta(cambi.length, 'oggetto stirato', 'oggetti stirati') + ' di ' + misura(pDist(da, a)) + ' m' + coda };
  },
  *guida(ctx) {
    const scelti = ctx.selezione.quanti() ? { oggetti: ctx.selezione.elenco() } : {}, riquadro = p => [{ tipo: 'polilinea', chiusa: true, punti: rqAngoli(rqDaPunti([angolo1, p])) }];
    const angolo1 = yield chiedi.punto('Primo angolo del riquadro');
    const angolo2 = yield chiedi.punto('Angolo opposto', { anteprima: riquadro });
    const da = yield chiedi.punto('Punto base', { anteprima: () => riquadro(angolo2) });
    const buoni = (scelti.oggetti || ctx.doc.oggetti.filter(o => lucidoUsabile(ctx.doc, o, false)).map(o => o.id)).map(id => docOggetto(ctx.doc, id)).filter(o => o && TIPI[o.tipo] && lucidoUsabile(ctx.doc, o, false));
    const a = yield chiedi.punto('Punto di arrivo', { da, anteprima: p => [{ tipo: 'linea', da, a: p }, ...modStiraTutti(ctx.doc, buoni, rqDaPunti([angolo1, angolo2]), pMeno(p, da)).slice(0, 80).map(({ id, campi }) => ({ ...docOggetto(ctx.doc, id), ...campi }))] });
    ctx.esegui({ angolo1, angolo2, da, a, ...scelti });
  }
});

// ---------- UNISCI ----------
comando({
  nome: 'unisci', sigla: 'J', alias: ['JOIN'], titolo: 'Unisci', gruppo: 'modifica', icona: 'unisci', ordine: 92,
  parametri: { oggetti: { tipo: 'oggetti', descrizione: 'Le linee, gli archi e le polilinee aperte da unire', invito: 'Seleziona gli oggetti da unire' } },
  aiuto: {
    breve: 'Fa di più pezzi un oggetto solo: linee, archi e polilinee che si toccano diventano una polilinea.',
    passi: ['Seleziona i pezzi e premi Invio.'],
    opzioni: 'Linee tutte sulla stessa retta, anche staccate, diventano una linea sola. Archi solo dello stesso cerchio, anche staccati, diventano un arco, o un cerchio se fanno il giro.',
    esempio: 'J tutto Invio',
    attenzione: 'I capi devono toccarsi: se manca un tratto, prima Raccorda o Estendi. Il risultato prende lucido e stile del primo pezzo scelto.'
  },
  esegui(ctx, { oggetti }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'unire'), { gruppi, fuori } = modUnisci(buoni), cambiati = [], creati = [], tolti = [];
    if (!gruppi.length) throw erroreUtente('Unisci: i pezzi scelti non si toccano agli estremi e non stanno sulla stessa retta o sullo stesso cerchio');
    for (const { primo, altri, nuovo } of gruppi) {
      const esito = modSostituisci(ctx, primo, [nuovo]);
      cambiati.push(...esito.cambiati); creati.push(...esito.creati); tolti.push(...esito.tolti);
      for (const o of altri) { ctx.t.togli(o.id); tolti.push(o.id); }
    }
    return { cambiati, creati, tolti, messaggio: conta(buoni.length - fuori, 'pezzo unito', 'pezzi uniti') + ' in ' + gruppi.map(g => modTitolo(g.nuovo) + (g.nuovo.chiusa ? ' chiusa' : '')).join(', ') + (fuori ? ', ' + conta(fuori, 'oggetto lasciato', 'oggetti lasciati') + ' com\'era' : '') + coda };
  },
  *guida(ctx) { ctx.esegui({ oggetti: yield* modScelta(ctx, 'Seleziona gli oggetti da unire') }); }
});

// ---------- COPIA PROPRIETÀ ----------
comando({
  nome: 'copia-proprieta', sigla: 'MA', alias: ['MATCHPROP'], titolo: 'Copia proprietà', gruppo: 'modifica', icona: 'copiaproprieta', ordine: 82, tavolozza: 'altri',
  parametri: {
    da: { tipo: 'oggetto', descrizione: 'L\'oggetto da cui prendere le proprietà' },
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti che devono somigliargli', invito: 'Seleziona gli oggetti a cui darle' }
  },
  aiuto: {
    breve: 'Dà ad altri oggetti il lucido, il colore, il tipo di linea e la penna di un oggetto.',
    passi: ['Fai clic sull\'oggetto da cui prendere le proprietà.', 'Seleziona gli oggetti a cui darle e premi Invio.'],
    esempio: 'MA e clic sull\'oggetto modello, clic sugli altri, Invio',
    attenzione: 'Fra oggetti dello stesso tipo passano anche altezza dei testi e delle quote, motivo, passo e angolo dei tratteggi, punta delle direttrici. Misure e posizioni non cambiano mai: nemmeno lo spessore dei muri.'
  },
  esegui(ctx, { da, oggetti }) {
    const { buoni, coda } = modUsabili(ctx, oggetti.filter(id => id !== da), 'cambiare'), modello = docOggetto(ctx.doc, da), cambiati = [];
    for (const o of buoni) { const campi = modProprieta(modello, o); if (Object.keys(campi).length) { ctx.t.cambia(o.id, campi); cambiati.push(o.id); } }
    if (!cambiati.length) throw erroreUtente('Copia proprietà: gli oggetti scelti le hanno già uguali');
    return { cambiati, messaggio: 'Proprietà copiate su ' + conta(cambiati.length, 'oggetto', 'oggetti') + coda };
  },
  *guida(ctx) {
    ctx.selezione.svuota();
    const { id } = yield chiedi.oggetto('Oggetto da cui prendere le proprietà');
    ctx.esegui({ da: id, oggetti: yield chiedi.selezione('Seleziona gli oggetti a cui darle') });
  }
});

// ---------- SPEZZA ----------
comando({
  nome: 'spezza', sigla: 'BR', alias: ['BREAK'], titolo: 'Spezza', gruppo: 'modifica', icona: 'spezza', ordine: 84, tavolozza: 'altri',
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'L\'oggetto da spezzare: linea, polilinea, cerchio o arco' },
    da: { tipo: 'punto', descrizione: 'Dove comincia il tratto da togliere' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Dove finisce; se manca l\'oggetto si divide in due nel primo punto senza togliere nulla' }
  },
  aiuto: {
    breve: 'Toglie il tratto di un oggetto fra due punti, oppure lo divide in due in un punto.',
    passi: ['Fai clic sull\'oggetto.', 'Indica il primo punto della rottura.', 'Indica il secondo punto: il tratto in mezzo sparisce. Invio a vuoto divide l\'oggetto nel primo punto.'],
    esempio: 'BR e clic su una linea, 1;0 2;0',
    attenzione: 'Un punto fuori dall\'oggetto vale per il posto più vicino. In un cerchio sparisce il tratto dal primo al secondo punto in senso antiorario. Una polilinea chiusa spezzata in un punto solo si apre lì. Per togliere un tratto fra due incroci è più rapido Taglia.'
  },
  esegui(ctx, { oggetto, da, a }) {
    const o = docOggetto(ctx.doc, oggetto), pezzi = modSpezza(o, da, a || null), esito = modSostituisci(ctx, o, pezzi);
    return { ...esito, messaggio: modTitolo(o)[0].toUpperCase() + modTitolo(o).slice(1) + (pezzi.length > 1 ? ' in due pezzi' : a ? ', tolto un tratto' : ' aperta in un punto') };
  },
  *guida(ctx) {
    const { id } = yield chiedi.oggetto('Oggetto da spezzare'), da = yield chiedi.punto('Primo punto della rottura');
    const a = yield chiedi.punto('Secondo punto, oppure Invio per dividere nel primo', { facoltativo: true, anteprima: p => { try { return modSpezza(docOggetto(ctx.doc, id), da, p); } catch (e) { return []; } } });
    ctx.esegui({ oggetto: id, da, ...(a ? { a } : {}) });
  }
});

// ---------- DIVIDI ----------
comando({
  nome: 'dividi', sigla: 'DIV', alias: ['DIVIDE', 'MEASURE'], titolo: 'Dividi', gruppo: 'modifica', icona: 'dividi', ordine: 86, tavolozza: 'altri',
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'L\'oggetto da dividere: linea, polilinea, cerchio, arco, ellisse' },
    parti: { tipo: 'numero', facoltativo: true, min: 2, descrizione: 'In quante parti uguali' },
    passo: { tipo: 'distanza', facoltativo: true, descrizione: 'In alternativa alle parti: una divisione ogni tanti metri dall\'inizio' },
    modo: { tipo: 'scelta', valori: ['punti', 'pezzi'], predefinito: 'punti', descrizione: 'punti: mette dei punti e lascia l\'oggetto intero; pezzi: lo spezza davvero' }
  },
  aiuto: {
    breve: 'Divide un oggetto in parti uguali, o ogni tanti metri, mettendo dei punti a cui agganciarsi.',
    passi: ['Fai clic sull\'oggetto.', 'Scrivi in quante parti dividerlo.'],
    opzioni: 'Passo: invece del numero di parti, una distanza da ripetere dall\'inizio. Pezzi: spezza l\'oggetto invece di mettere i punti.',
    esempio: 'DIV e clic su una linea, 4',
    attenzione: 'I punti nascono sul lucido corrente e l\'oggetto resta com\'è. Con il passo l\'ultima parte è ciò che avanza, e il comando dice quanto. Un\'ellisse si divide solo con i punti.'
  },
  esegui(ctx, { oggetto, parti, passo, modo }) {
    if (!parti === !passo) throw erroreUtente('Dividi: serve il numero di parti oppure il passo', 'argomento');
    if (parti) modIntero(parti, 2, 'Dividi: le parti');
    const o = docOggetto(ctx.doc, oggetto), r = modDividi(ctx.doc, o, { parti, passo });
    const come = ', ognuno di ' + misura(r.tratto) + ' m' + (r.resto ? ', avanzano ' + misura(r.resto) + ' m' : '');
    if (modo === 'pezzi') {
      if (!r.pezzi) throw erroreUtente('Dividi: un\'ellisse si divide solo con i punti');
      return { ...modSostituisci(ctx, o, r.pezzi), tratto: r.tratto, resto: r.resto, messaggio: modTitolo(o)[0].toUpperCase() + modTitolo(o).slice(1) + ' in ' + conta(r.pezzi.length, 'pezzo', 'pezzi') + come };
    }
    const creati = r.punti.map(pos => ctx.t.aggiungi({ tipo: 'punto', pos }));
    return { creati, tratto: r.tratto, resto: r.resto, messaggio: conta(creati.length, 'punto', 'punti') + ' su ' + modTitolo(o) + ', tratti di ' + misura(r.tratto) + ' m' + (r.resto ? ', avanzano ' + misura(r.resto) + ' m' : '') };
  },
  *guida(ctx) {
    const { id } = yield chiedi.oggetto('Oggetto da dividere');
    let modo = 'punti';
    for (;;) {
      const r = yield chiedi.numero('In quante parti', { min: 2, predefinito: MOD_ULTIMI_OLTRE.parti, opzioni: ['Passo', modo === 'punti' ? 'Pezzi' : 'Segni'] });
      if (r.opzione === 'Passo') return void ctx.esegui({ oggetto: id, passo: yield chiedi.distanza('Passo'), modo });
      if (r.opzione) { modo = r.opzione === 'Pezzi' ? 'pezzi' : 'punti'; continue; }
      if (ctx.esegui({ oggetto: id, parti: r, modo })) MOD_ULTIMI_OLTRE.parti = r;
      return;
    }
  }
});

// ---------- CIMA ----------
comando({
  nome: 'cima', sigla: 'CHA', alias: ['CHAMFER'], titolo: 'Cima', gruppo: 'modifica', icona: 'cima', ordine: 91, tavolozza: 'altri',
  parametri: {
    primo: { tipo: 'oggetto', descrizione: 'La prima linea, oppure una polilinea' },
    secondo: { tipo: 'oggetto', descrizione: 'La seconda linea; per il vertice di una polilinea, di nuovo la polilinea, con i due punti sui due lati' },
    distanza1: { tipo: 'numero', min: 0, predefinito: 0.1, descrizione: 'Quanto togliere dall\'incrocio sulla prima linea, in metri' },
    distanza2: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Quanto togliere sulla seconda; se manca, come sulla prima' },
    punto1: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto sulla parte della prima linea da tenere; se manca, la più lunga' },
    punto2: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto sulla parte della seconda linea da tenere; se manca, la più lunga' }
  },
  aiuto: {
    breve: 'Smussa lo spigolo fra due linee, o fra due lati vicini di una polilinea, con un tratto dritto.',
    passi: ['Fai clic sulla prima linea, dalla parte da tenere.', 'Fai clic sulla seconda linea, dalla parte da tenere.'],
    opzioni: 'Distanze: quanto togliere sulla prima e sulla seconda linea; restano valide per le volte dopo.',
    esempio: 'CHA D 0,10 0,10',
    attenzione: 'Allunga o accorcia le due linee. In una polilinea i due clic vanno su due lati dritti vicini. Per uno spigolo rotondo c\'è Raccorda.'
  },
  esegui(ctx, { primo, secondo, distanza1, distanza2, punto1, punto2 }) {
    const o1 = docOggetto(ctx.doc, primo), d2 = distanza2 === undefined ? distanza1 : distanza2;
    if (primo === secondo && o1.tipo === 'polilinea') {
      ctx.t.cambia(primo, { archi: undefined, ...modCimaLati(o1, distanza1, d2, punto1, punto2) });
      return { cambiati: [primo], messaggio: distanza1 > 0 || d2 > 0 ? 'Cima di ' + misura(distanza1) + ' x ' + misura(d2) + ' m' : 'Vertice a spigolo' };
    }
    const r = modCima(o1, docOggetto(ctx.doc, secondo), distanza1, d2, punto1 || null, punto2 || null);
    ctx.t.cambia(primo, r.primo); ctx.t.cambia(secondo, r.secondo);
    const creati = r.taglio && !pUguali(r.taglio.da, r.taglio.a) ? [ctx.t.aggiungi({ ...r.taglio, ...modStile(o1) })] : [];
    return { cambiati: [primo, secondo], creati, messaggio: creati.length ? 'Cima di ' + misura(distanza1) + ' x ' + misura(d2) + ' m' : 'Linee unite a spigolo' };
  },
  *guida(ctx) {
    let primo;
    for (;;) {
      primo = yield chiedi.oggetto('Prima linea (distanze ' + misura(MOD_ULTIMI_OLTRE.cima1) + ' e ' + misura(MOD_ULTIMI_OLTRE.cima2) + ')', { opzioni: ['Distanze'] });
      if (!primo.opzione) break;
      MOD_ULTIMI_OLTRE.cima1 = yield chiedi.numero('Distanza sulla prima linea', { predefinito: MOD_ULTIMI_OLTRE.cima1, min: 0 });
      MOD_ULTIMI_OLTRE.cima2 = yield chiedi.numero('Distanza sulla seconda linea', { predefinito: MOD_ULTIMI_OLTRE.cima1, min: 0 });
    }
    const secondo = yield chiedi.oggetto('Seconda linea');
    ctx.esegui({ primo: primo.id, secondo: secondo.id, distanza1: MOD_ULTIMI_OLTRE.cima1, distanza2: MOD_ULTIMI_OLTRE.cima2, ...(primo.punto ? { punto1: primo.punto } : {}), ...(secondo.punto ? { punto2: secondo.punto } : {}) });
  }
});

// ---------- ALLINEA ----------
comando({
  nome: 'allinea', sigla: 'AL', alias: ['ALIGN'], titolo: 'Allinea', gruppo: 'modifica', icona: 'allinea', ordine: 56, tavolozza: 'altri',
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da allineare', invito: 'Seleziona gli oggetti da allineare' },
    da1: { tipo: 'punto', descrizione: 'Un punto degli oggetti' },
    a1: { tipo: 'punto', descrizione: 'Dove deve finire quel punto' },
    da2: { tipo: 'punto', facoltativo: true, descrizione: 'Un secondo punto degli oggetti' },
    a2: { tipo: 'punto', facoltativo: true, descrizione: 'La direzione in cui deve finire il secondo punto' },
    scala: { tipo: 'booleano', predefinito: false, descrizione: 'true ingrandisce o riduce perché anche il secondo punto arrivi esatto' }
  },
  aiuto: {
    breve: 'Sposta e ruota insieme gli oggetti perché due loro punti finiscano dove serve.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Indica un punto degli oggetti e dove deve finire.', 'Indica un secondo punto e dove deve finire; Invio a vuoto fa solo lo spostamento.', 'Scegli se scalare: Invio per non farlo.'],
    esempio: 'AL tutto Invio 0;0 5;0 1;0 5;1 No',
    attenzione: 'Senza scala il primo punto arriva esatto e il secondo dà solo la direzione.'
  },
  esegui(ctx, { oggetti, da1, a1, da2, a2, scala }) {
    if (!da2 !== !a2) throw erroreUtente('Allinea: del secondo paio di punti ne manca uno', 'argomento');
    const { buoni, coda } = modUsabili(ctx, oggetti, 'allineare'), m = modAllinea(da1, a1, da2 || null, a2 || null, scala), cambiati = modApplica(ctx, buoni, m);
    return { cambiati, messaggio: conta(cambiati.length, 'oggetto allineato', 'oggetti allineati') + (da2 ? ', rotazione ' + gradi(aNorma(pAngolo(a1, a2) - pAngolo(da1, da2))) + (scala ? ', scala ' + misura(matFattore(m), 3) : '') : '') + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti da allineare'), prova = fai => { try { return modFantasmi(ctx, oggetti, fai()); } catch (e) { return []; } };
    const da1 = yield chiedi.punto('Primo punto degli oggetti');
    const a1 = yield chiedi.punto('Dove deve finire', { da: da1, anteprima: p => [{ tipo: 'linea', da: da1, a: p }, ...prova(() => modAllinea(da1, p))] });
    const da2 = yield chiedi.punto('Secondo punto degli oggetti', { facoltativo: true });
    if (!da2) return void ctx.esegui({ oggetti, da1, a1 });
    const a2 = yield chiedi.punto('Dove deve finire il secondo', { da: a1, anteprima: p => [{ tipo: 'linea', da: a1, a: p }, ...prova(() => modAllinea(da1, a1, da2, p))] });
    const scala = (yield chiedi.opzione('Scalare perché anche il secondo punto arrivi esatto', ['Sì', 'No'], { predefinito: 'No' })) === 'Sì';
    ctx.esegui({ oggetti, da1, a1, da2, a2, scala });
  }
});

// ---------- ORDINE DI VISUALIZZAZIONE ----------
comando({
  nome: 'ordine', sigla: 'DR', alias: ['DRAWORDER'], titolo: 'Ordine di visualizzazione', gruppo: 'modifica', icona: 'ordine', ordine: 88, tavolozza: 'altri',
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti da portare davanti o dietro', invito: 'Seleziona gli oggetti' },
    dove: { tipo: 'scelta', valori: ['davanti', 'fondo', 'sopra', 'sotto'], predefinito: 'davanti', descrizione: 'davanti a tutto, in fondo a tutto, appena sopra o appena sotto l\'oggetto di riferimento' },
    riferimento: { tipo: 'oggetto', facoltativo: true, descrizione: 'L\'oggetto di riferimento, per sopra e sotto' }
  },
  aiuto: {
    breve: 'Decide che cosa si vede sopra quando gli oggetti si coprono: porta davanti o in fondo.',
    passi: ['Seleziona gli oggetti e premi Invio.', 'Scegli Davanti, Fondo, Sopra o Sotto. Per Sopra e Sotto fai clic sull\'oggetto di riferimento.'],
    esempio: 'DR tutto Invio Fondo',
    attenzione: 'Conta soprattutto per i tratteggi pieni e per i muri, che coprono ciò che sta sotto. Fra loro gli oggetti scelti tengono l\'ordine che avevano. I sottofondi restano sempre sotto il disegno.'
  },
  esegui(ctx, { oggetti, dove, riferimento }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'riordinare'), vicino = dove === 'sopra' || dove === 'sotto', scelti = new Set(buoni.map(o => o.id));
    if (vicino && !riferimento) throw erroreUtente('Ordine: per ' + dove + ' serve l\'oggetto di riferimento', 'argomento');
    if (vicino && scelti.has(riferimento)) throw erroreUtente('Ordine: l\'oggetto di riferimento è fra quelli da riordinare');
    const fila = ctx.doc.oggetti.filter(o => scelti.has(o.id));
    for (const o of fila) ctx.t.op({ su: 'oggetti', fa: 'togli', id: o.id });
    const indice = dove === 'davanti' ? ctx.doc.oggetti.length : dove === 'fondo' ? 0 : ctx.doc.oggetti.findIndex(o => o.id === riferimento) + (dove === 'sopra' ? 1 : 0);
    fila.forEach((voce, i) => ctx.t.op({ su: 'oggetti', fa: 'aggiungi', voce, indice: indice + i }));
    return { cambiati: fila.map(o => o.id), messaggio: conta(fila.length, 'oggetto portato', 'oggetti portati') + ' ' + { davanti: 'davanti a tutto', fondo: 'in fondo a tutto', sopra: 'sopra il riferimento', sotto: 'sotto il riferimento' }[dove] + coda };
  },
  *guida(ctx) {
    const oggetti = yield* modScelta(ctx, 'Seleziona gli oggetti'), dove = (yield chiedi.opzione('Dove portarli', ['Davanti', 'Fondo', 'Sopra', 'Sotto'], { predefinito: 'Davanti' })).toLowerCase();
    const vicino = dove === 'sopra' || dove === 'sotto' ? { riferimento: (yield chiedi.oggetto('Oggetto di riferimento')).id } : {};
    ctx.esegui({ oggetti, dove, ...vicino });
  }
});
