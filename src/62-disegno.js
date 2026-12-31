// COMANDI DI DISEGNO: polilinea, arco, rettangolo, testo, quota, tratteggio. Non toccano la pagina: si provano con node.
// La geometria e i tipi quota e tratteggio stanno in 32-disegno.js; qui ci sono solo le registrazioni dei comandi (docs/contratti.md, sezione D).

const DIS_LUCIDO = { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui disegnare; se manca, quello corrente' };
const disSu = lucido => (lucido ? { lucido } : {});
// disAltezza(doc, { altezza, carta }, 2) -> i campi dell'altezza di un testo o di una quota. Con l'altezza in metri vale quella; altrimenti
// l'altezza è sulla carta, in millimetri, e "altezza" porta quanto vale alla scala del disegno (di riserva, per chi legge solo i metri).
const disAltezza = (doc, { altezza, carta }, predefinita) => (altezza && !carta ? { altezza } : { altezza: Math.round((carta || predefinita) * doc.scala * 1e4) / 1e7, altezzaCarta: carta || predefinita });
const DIS_CARTA = { tipo: 'numero', min: 0.1, facoltativo: true };
// Le ultime misure usate restano come proposta per la volta dopo, finché la pagina è aperta.
// Per il testo si propone l'altezza sulla carta (carta, in millimetri) finché non se ne scrive una in metri (altezzaTesto).
const DIS_ULTIMI = { altezzaTesto: null, carta: 2, passo: 0.1, angolo: 45, motivo: 'linee' };

// ---------- POLILINEA ----------
comando({
  nome: 'polilinea', sigla: 'PL', alias: ['PLINE'], titolo: 'Polilinea', gruppo: 'disegna', icona: 'polilinea', ordine: 20,
  parametri: {
    punti: { tipo: 'punti', min: 2, descrizione: 'I vertici in fila' },
    chiusa: { tipo: 'booleano', facoltativo: true, descrizione: 'true se l\'ultimo vertice torna al primo' },
    archi: { tipo: 'numeri', facoltativo: true, descrizione: 'I lati curvi: per ogni lato, nell\'ordine dei punti, i gradi percorsi dal suo arco, positivi in senso antiorario e negativi in senso orario; 0 è un lato dritto, 180 mezzo giro. Uno per lato, compreso quello che chiude. Se manca i lati sono tutti dritti' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Disegna una spezzata che resta un oggetto solo, aperta o chiusa, con lati dritti e archi.',
    passi: ['Indica il primo punto.', 'Indica i punti successivi, con un clic o scrivendo le coordinate.', 'Invio per finire, oppure Chiudi per tornare al primo punto.'],
    opzioni: 'Arco: i lati seguenti sono curvi e continuano nella direzione dell\'ultimo. Passante, fra gli archi: si dà prima un punto per cui l\'arco deve passare, poi la fine. Linea: di nuovo lati dritti. Chiudi: unisce l\'ultimo punto al primo e finisce. Indietro: toglie l\'ultimo punto.',
    esempio: 'PL 0;0 4;0 4;3 C',
    attenzione: 'Se il primo lato è un arco non c\'è ancora una direzione da continuare: si dà il punto per cui passa. Esc tiene i punti già dati. Una polilinea chiusa ha un\'area e può fare da contorno a un tratteggio.'
  },
  esegui(ctx, { punti, chiusa, archi, lucido }) {
    const doppio = chiusa && punti.length > 2 && pUguali(punti[0], punti[punti.length - 1]), suoi = doppio ? punti.slice(0, -1) : punti, lati = suoi.length - (chiusa ? 0 : 1);
    if (archi && archi.length !== lati && archi.length !== punti.length) throw erroreUtente('Polilinea: gli archi devono essere uno per lato, ' + lati, 'argomento');
    if (archi && archi.some(a => Math.abs(a) >= 360)) throw erroreUtente('Polilinea: un lato curvo fa meno di un giro intero', 'argomento');
    const { punti: vertici, archi: curve } = disDaGiro(disGiroPulito(disGiro(suoi, archi ? suoi.map((_, i) => disPiega(archi[i] || 0)) : null, chiusa)), chiusa);
    if (vertici.length < 2) throw erroreUtente('Polilinea: servono almeno due punti diversi');
    if (chiusa && vertici.length < 3 && !curve) throw erroreUtente('Polilinea: per chiuderla servono almeno tre punti diversi');
    const id = ctx.t.aggiungi({ tipo: 'polilinea', punti: vertici, ...(curve ? { archi: curve } : {}), chiusa: !!chiusa, ...disSu(lucido) });
    return { creati: [id], messaggio: 'Polilinea ' + (chiusa ? 'chiusa ' : '') + 'di ' + conta(vertici.length, 'punto', 'punti') + ', ' + misura(disLungoContorno(vertici, curve, !!chiusa)) + ' m' };
  },
  *guida(ctx) {
    const punti = [yield chiedi.punto('Primo punto')], piega = [];   // piega: il numero di ogni lato già dato (21-geometria-archi.js)
    const gradiDi = b => disAmpiezza(b) * Math.sign(b), esegui = chiusa => ctx.esegui({ punti, ...(chiusa ? { chiusa } : {}), ...(piega.some(b => b) ? { archi: piega.map(gradiDi) } : {}) });
    const ultimo = () => punti[punti.length - 1], direzione = () => disDirezione({ punti, archi: piega }, piega.length - 1, true);
    const fantasma = (p, b) => [{ tipo: 'polilinea', punti: [...punti, p], ...(b || piega.some(x => x) ? { archi: [...piega, b || 0, 0] } : {}), chiusa: false }], aggiungi = (p, b) => { if (!pUguali(p, ultimo())) { punti.push(p); piega.push(b || 0); } };
    let finita = false, arco = false, passante = false;
    try {
      for (;;) {
        const tangente = p => disPiegaTangente(direzione(), ultimo(), p), curva = arco && !passante && piega.length > 0, cerca = arco && !curva;
        const r = yield chiedi.punto(cerca ? 'Punto per cui passa l\'arco' : curva ? 'Fine dell\'arco' : 'Punto successivo', { da: ultimo(), facoltativo: true,
          opzioni: [...(punti.length >= 3 || (punti.length === 2 && (piega[0] || curva)) ? ['Chiudi'] : []), ...(punti.length >= 2 ? ['Indietro'] : []), arco ? 'Linea' : 'Arco', ...(curva ? ['Passante'] : [])],
          anteprima: p => fantasma(p, curva ? tangente(p) : 0) });
        if (r === null) break;
        if (r.opzione === 'Chiudi') {
          const b = curva ? tangente(punti[0]) : 0;
          if (b === null) { ctx.di('Da qui l\'arco tangente non può tornare al primo punto: scegli Linea o Passante'); continue; }
          piega.push(b); finita = true;
          return void esegui(true);
        }
        if (r.opzione === 'Indietro') { punti.pop(); piega.pop(); continue; }
        if (r.opzione === 'Passante') { passante = true; continue; }
        if (r.opzione) { arco = r.opzione === 'Arco'; passante = false; continue; }
        if (pUguali(r, ultimo())) continue;
        if (curva) { const b = tangente(r); if (b === null) ctx.di('L\'arco tangente non può tornare indietro: scegli Linea o Passante'); else aggiungi(r, b); continue; }
        if (!cerca) { aggiungi(r, 0); continue; }
        const fine = yield chiedi.punto('Fine dell\'arco', { da: ultimo(), anteprima: p => fantasma(p, disPiegaTre(ultimo(), r, p)) });
        aggiungi(fine, disPiegaTre(ultimo(), r, fine));
        passante = false;
      }
    } finally {
      // anche con Esc ciò che è stato disegnato resta
      if (!finita && punti.length >= 2) esegui(false);
    }
  }
});

// ---------- ARCO ----------
comando({
  nome: 'arco', sigla: 'A', alias: ['ARC'], titolo: 'Arco', gruppo: 'disegna', icona: 'arco', ordine: 40,
  parametri: {
    punti: { tipo: 'punti', min: 3, descrizione: 'Tre punti. Con modo tre-punti: inizio, un punto sull\'arco, fine. Con modo centro: centro, inizio, e un punto nella direzione della fine' },
    modo: { tipo: 'scelta', valori: ['tre-punti', 'centro'], predefinito: 'tre-punti', descrizione: 'tre-punti: l\'arco passa per i tre punti; centro: centro, inizio e fine, in senso antiorario' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Disegna un arco di cerchio per tre punti, oppure da centro, inizio e fine.',
    passi: ['Indica il punto iniziale.', 'Indica un punto per cui l\'arco deve passare.', 'Indica il punto finale.'],
    opzioni: 'Centro: si indicano il centro, il punto iniziale e la direzione della fine; l\'arco gira in senso antiorario.',
    esempio: 'A 0;0 1;1 2;0',
    attenzione: 'Tre punti in fila non fanno un arco.'
  },
  esegui(ctx, { punti, modo, lucido }) {
    if (punti.length !== 3) throw erroreUtente('Arco: servono tre punti', 'argomento');
    const arco = modo === 'centro' ? disArcoCentro(...punti) : disArcoTrePunti(...punti);
    if (!arco) throw erroreUtente(modo === 'centro' ? 'Arco: inizio e fine non possono stare nella stessa direzione dal centro' : 'Arco: i tre punti sono in fila');
    const id = ctx.t.aggiungi({ tipo: 'arco', ...arco, ...disSu(lucido) });
    return { creati: [id], messaggio: 'Arco di raggio ' + misura(arco.raggio) + ' m, ampiezza ' + gradi(arcoAmpiezza(arco.da, arco.a)) };
  },
  *guida(ctx) {
    const fantasma = arco => (arco ? [{ tipo: 'arco', ...arco }] : []);
    const primo = yield chiedi.punto('Punto iniziale', { opzioni: ['Centro'] });
    if (primo.opzione) {
      const centro = yield chiedi.punto('Centro');
      const inizio = yield chiedi.punto('Punto iniziale', { da: centro });
      const fine = yield chiedi.punto('Punto finale', { da: centro, anteprima: p => [{ tipo: 'linea', da: centro, a: p }, ...fantasma(disArcoCentro(centro, inizio, p))] });
      return void ctx.esegui({ modo: 'centro', punti: [centro, inizio, fine] });
    }
    const secondo = yield chiedi.punto('Secondo punto', { da: primo });
    const terzo = yield chiedi.punto('Punto finale', { anteprima: p => fantasma(disArcoTrePunti(primo, secondo, p)) });
    ctx.esegui({ modo: 'tre-punti', punti: [primo, secondo, terzo] });
  }
});

// ---------- RETTANGOLO ----------
comando({
  nome: 'rettangolo', sigla: 'REC', alias: ['RECTANG'], titolo: 'Rettangolo', gruppo: 'disegna', icona: 'rettangolo', ordine: 50,
  parametri: {
    da: { tipo: 'punto', descrizione: 'Un angolo' },
    a: { tipo: 'punto', descrizione: 'L\'angolo opposto' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Disegna un rettangolo da due angoli opposti: nasce una polilinea chiusa.',
    passi: ['Indica il primo angolo.', 'Indica l\'angolo opposto, con un clic o con le coordinate relative, per esempio @4;3.'],
    opzioni: 'Misure: dopo il primo angolo si scrivono larghezza e altezza.',
    esempio: 'REC 0;0 @4;3',
    attenzione: 'I lati sono paralleli agli assi: per inclinarlo si usa poi Ruota.'
  },
  esegui(ctx, { da, a, lucido }) {
    if (Math.abs(a[0] - da[0]) < 1e-7 || Math.abs(a[1] - da[1]) < 1e-7) throw erroreUtente('Rettangolo: i due angoli devono differire in larghezza e in altezza');
    const id = ctx.t.aggiungi({ tipo: 'polilinea', chiusa: true, punti: [da, [a[0], da[1]], a, [da[0], a[1]]], ...disSu(lucido) });
    return { creati: [id], messaggio: 'Rettangolo di ' + misura(Math.abs(a[0] - da[0])) + ' x ' + misura(Math.abs(a[1] - da[1])) + ' m' };
  },
  *guida(ctx) {
    const da = yield chiedi.punto('Primo angolo');
    let a = yield chiedi.punto('Angolo opposto', { opzioni: ['Misure'], anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
    if (a.opzione) { const largo = yield chiedi.distanza('Larghezza'); a = [da[0] + largo, da[1] + (yield chiedi.distanza('Altezza'))]; }
    ctx.esegui({ da, a });
  }
});

// ---------- TESTO ----------
comando({
  nome: 'testo', sigla: 'T', alias: ['TEXT'], titolo: 'Testo', gruppo: 'annota', icona: 'testo', ordine: 10,
  parametri: {
    pos: { tipo: 'punto', descrizione: 'Il punto in cui comincia la riga di testo, sulla linea di base' },
    testo: { tipo: 'testo', descrizione: 'Ciò che va scritto' },
    carta: { ...DIS_CARTA, descrizione: 'L\'altezza delle maiuscole sulla carta, in millimetri: resta la stessa a ogni scala. Se mancano carta e altezza valgono 2 mm' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'In alternativa a carta: l\'altezza nel disegno, in metri. 0.2 sono 2 mm sulla carta in scala 1:100, 4 mm in scala 1:50' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'L\'inclinazione della riga' },
    all: { tipo: 'scelta', valori: ['sx', 'centro', 'dx'], predefinito: 'sx', descrizione: 'Da che parte del punto si stende il testo: sx a destra del punto, centro a cavallo, dx a sinistra' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Scrive una riga di testo nel disegno.',
    passi: ['Indica il punto in cui il testo comincia.', 'Invio per l\'altezza sulla carta proposta, oppure scrivi l\'altezza nel disegno, in metri.', 'Scrivi l\'angolo, oppure Invio per una riga orizzontale.', 'Scrivi il testo e premi Invio.'],
    opzioni: 'Carta: l\'altezza in millimetri sulla carta. Resta la stessa in ogni finestra di una tavola, a qualunque scala.',
    esempio: 'T 1;1 Carta 2,50 0 Soggiorno',
    attenzione: 'Un\'altezza scritta in metri è nel disegno: 0,20 sono 2 mm sulla carta in scala 1:100, 4 mm in scala 1:50.'
  },
  esegui(ctx, { pos, testo, altezza, carta, angolo, all, lucido }) {
    const id = ctx.t.aggiungi({ tipo: 'testo', pos, testo: testo.trim(), ...disAltezza(ctx.doc, { altezza, carta }, 2), angolo, all, ...disSu(lucido) });
    return { creati: [id], messaggio: 'Testo "' + testo.trim() + '"' };
  },
  *guida(ctx) {
    const pos = yield chiedi.punto('Punto di inizio del testo');
    let carta = null, altezza = yield (DIS_ULTIMI.altezzaTesto ? chiedi.distanza('Altezza', { predefinito: DIS_ULTIMI.altezzaTesto, opzioni: ['Carta'] })
      : chiedi.distanza('Altezza in metri, Invio per ' + misura(DIS_ULTIMI.carta) + ' mm sulla carta', { facoltativo: true, opzioni: ['Carta'] }));
    if (altezza === null) carta = DIS_ULTIMI.carta;
    else if (altezza.opzione) { altezza = null; carta = yield chiedi.numero('Altezza sulla carta, in millimetri', { predefinito: DIS_ULTIMI.carta, min: 0.1 }); }
    const angolo = yield chiedi.angolo('Angolo', { predefinito: 0, da: pos });
    const testo = yield chiedi.testo('Testo');
    if (ctx.esegui({ pos, testo, altezza, carta, angolo })) Object.assign(DIS_ULTIMI, { altezzaTesto: altezza }, carta ? { carta } : {});
  }
});

// ---------- QUOTA ----------
comando({
  nome: 'quota', sigla: 'DIM', alias: ['QUOTE'], titolo: 'Quota', gruppo: 'annota', icona: 'quota', ordine: 20,
  parametri: {
    da: { tipo: 'punto', descrizione: 'Il primo punto misurato' },
    a: { tipo: 'punto', descrizione: 'Il secondo punto misurato' },
    linea: { tipo: 'punto', descrizione: 'Un punto per cui passa la linea di quota' },
    modo: { tipo: 'scelta', valori: ['allineata', 'orizzontale', 'verticale'], predefinito: 'allineata', descrizione: 'allineata: la distanza vera fra i due punti; orizzontale e verticale: solo la parte lungo X o lungo Y' },
    carta: { ...DIS_CARTA, descrizione: 'L\'altezza del testo della quota sulla carta, in millimetri: resta la stessa a ogni scala. Se mancano carta e altezza valgono 1,50 mm' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'In alternativa a carta: l\'altezza del testo nel disegno, in metri' },
    testo: { tipo: 'testo', facoltativo: true, descrizione: 'Un testo al posto della misura calcolata' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Mette una quota fra due punti: linee di riferimento, linea di quota con i tratti a 45 gradi e la misura in metri.',
    passi: ['Indica il primo punto da misurare.', 'Indica il secondo punto.', 'Indica dove far passare la linea di quota.'],
    opzioni: 'Senza scegliere, la quota è lineare: orizzontale o verticale secondo dove si porta il cursore. Allineata: misura la distanza vera fra i due punti. Orizzontale, Verticale: fissano il modo.',
    esempio: 'DIM 0;0 4,40;0 2;-0,60',
    attenzione: 'La misura si ricalcola da sola quando la quota viene spostata o scalata. La quota va sul lucido corrente: conviene rendere corrente QUOTE. Il testo è alto 1,50 mm sulla carta, a qualunque scala: si cambia da Proprietà.'
  },
  esegui(ctx, { da, a, linea, modo, altezza, carta, testo, lucido }) {
    if (pUguali(da, a)) throw erroreUtente('Quota: i due punti coincidono');
    const quota = { tipo: 'quota', da, a, linea, modo, ...disAltezza(ctx.doc, { altezza, carta }, 1.5), testo: (testo || '').trim(), ...disSu(lucido) }, valore = disQuotaGeometria(quota).valore;
    if (valore < 1e-7) throw erroreUtente('Quota: in ' + (modo === 'orizzontale' ? 'orizzontale' : 'verticale') + ' fra questi due punti la misura è zero');
    const id = ctx.t.aggiungi(quota);
    return { creati: [id], valore, messaggio: 'Quota ' + modo + ' di ' + misura(valore) + ' m' };
  },
  *guida(ctx) {
    const da = yield chiedi.punto('Primo punto da misurare');
    const a = yield chiedi.punto('Secondo punto', { da });
    let modo = null;   // finché non si sceglie è lineare: decide la posizione del cursore
    for (;;) {
      const r = yield chiedi.punto('Posizione della linea di quota', { opzioni: ['Allineata', 'Orizzontale', 'Verticale'],
        anteprima: p => (pUguali(da, a) ? [] : [{ tipo: 'quota', da, a, linea: p, modo: modo || disQuotaModo(da, a, p), altezzaCarta: 1.5 }]) });
      if (r.opzione) { modo = r.opzione.toLowerCase(); continue; }
      return void ctx.esegui({ da, a, linea: r, modo: modo || disQuotaModo(da, a, r) });
    }
  }
});

// ---------- TRATTEGGIO ----------
comando({
  nome: 'tratteggio', sigla: 'H', alias: ['HATCH'], titolo: 'Tratteggio', gruppo: 'disegna', icona: 'tratteggio', ordine: 60,
  parametri: {
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti che fanno da contorno: una polilinea chiusa, un cerchio, oppure linee e archi che si toccano agli estremi fino a chiudere il giro' },
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'In alternativa agli oggetti: i vertici del contorno' },
    motivo: { tipo: 'scelta', valori: ['linee', 'incrociato', 'pieno'], predefinito: 'linee', descrizione: 'linee: tratti paralleli; incrociato: due serie a 90 gradi; pieno: campitura piena' },
    passo: { tipo: 'distanza', predefinito: 0.1, descrizione: 'La distanza fra i tratti' },
    angolo: { tipo: 'angolo', predefinito: 45, descrizione: 'L\'inclinazione dei tratti' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Riempie un contorno chiuso con tratti inclinati, incrociati o con una campitura piena.',
    passi: ['Seleziona gli oggetti che fanno da contorno e premi Invio.', 'Scegli il motivo: Linee, Incrociato o Pieno.', 'Scrivi il passo fra i tratti e l\'angolo, oppure Invio per i valori proposti.'],
    opzioni: 'Punti: invece di scegliere gli oggetti si indicano i vertici del contorno, uno dopo l\'altro.',
    esempio: 'H tutto Invio L 0,10 45',
    attenzione: 'Il contorno deve chiudersi: linee e archi devono toccarsi agli estremi. Il tratteggio non segue il contorno se poi lo si cambia: va rifatto. Ogni contorno chiuso dà un tratteggio.'
  },
  esegui(ctx, { oggetti, punti, motivo, passo, angolo, lucido }) {
    if (!oggetti && !punti) throw erroreUtente('Tratteggio: servono gli oggetti del contorno oppure i suoi punti', 'argomento');
    const trovati = punti ? { contorni: [modSenzaDoppi(punti)], aperti: 0, scartati: [] } : disContorni(ctx.doc, oggetti);
    const contorni = trovati.contorni.filter(c => c.length >= 3 && disArea(c) > 1e-9);
    if (!contorni.length) throw erroreUtente('Tratteggio: gli oggetti scelti non formano un contorno chiuso. Linee e archi devono toccarsi agli estremi');
    const creati = contorni.map(contorno => ctx.t.aggiungi({ tipo: 'tratteggio', contorno, motivo, passo, angolo, ...disSu(lucido) }));
    return { creati, area: contorni.reduce((somma, c) => somma + disArea(c), 0),
      messaggio: conta(creati.length, 'tratteggio', 'tratteggi') + ', ' + misura(contorni.reduce((somma, c) => somma + disArea(c), 0)) + ' m²' + (trovati.aperti ? '. ' + conta(trovati.aperti, 'giro non chiuso lasciato', 'giri non chiusi lasciati') + ' fuori' : '') };
  },
  *guida(ctx) {
    let scelti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona il contorno', { opzioni: ['Punti'] });
    let punti = null;
    if (scelti.opzione) {
      punti = [yield chiedi.punto('Primo punto del contorno')];
      for (;;) {
        const r = yield chiedi.punto('Punto successivo del contorno', { da: punti[punti.length - 1], facoltativo: punti.length >= 3, anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [...punti, p] }] });
        if (r === null) break;
        punti.push(r);
      }
      scelti = undefined;
    }
    const motivo = (yield chiedi.opzione('Motivo', ['Linee', 'Incrociato', 'Pieno'], { predefinito: DIS_ULTIMI.motivo[0].toUpperCase() + DIS_ULTIMI.motivo.slice(1) })).toLowerCase();
    const argomenti = { ...(punti ? { punti } : { oggetti: scelti }), motivo };
    if (motivo !== 'pieno') {
      argomenti.passo = yield chiedi.distanza('Passo fra i tratti', { predefinito: DIS_ULTIMI.passo });
      argomenti.angolo = yield chiedi.angolo('Angolo dei tratti', { predefinito: DIS_ULTIMI.angolo });
    }
    if (ctx.esegui(argomenti)) Object.assign(DIS_ULTIMI, { motivo }, motivo !== 'pieno' ? { passo: argomenti.passo, angolo: argomenti.angolo } : {});
  }
});
