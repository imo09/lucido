// COMANDI DI DISEGNO: polilinea, arco, rettangolo, testo, quota, tratteggio. Non toccano la pagina: si provano con node.
// La geometria e i tipi quota e tratteggio stanno in 32-disegno.js; qui ci sono solo le registrazioni dei comandi (docs/contratti.md, sezione D).

const DIS_LUCIDO = { tipo: 'lucido', facoltativo: true, descrizione: 'Se manca, quello corrente' };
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
    archi: { tipo: 'numeri', facoltativo: true, descrizione: 'Per ogni lato, compreso quello che chiude, i gradi percorsi dal suo arco: positivi in senso antiorario, 180 mezzo giro, 0 lato dritto. Se manca sono tutti dritti' },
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
// Ciò che le quote hanno in comune; quelle di angoli, raggi, in serie e gli stili stanno in 63-disegno-quote.js.
const DIS_PAR_QUOTA = {
  stile: { tipo: 'testo', facoltativo: true, descrizione: 'Uno stile di quota; se manca, quello corrente' },
  segui: { tipo: 'booleano', facoltativo: true, predefinito: true, descrizione: 'false: non segue gli oggetti che misura' },
  lucido: DIS_LUCIDO
};
// disAspetto(doc, { altezza, carta, stile }) -> altezza, altezzaCarta e stile di una quota nuova. Con uno stile l'altezza sulla carta è la sua,
// salvo che la si dia; "altezza" porta di riserva quanto vale alla scala del disegno. "Tratto obliquo", finché il disegno non lo scrive, è l'aspetto
// di una quota senza stile. Serve alle anteprime; chi scrive nel disegno usa disAspettoNuovo(ctx, ...), che ci mette anche lo stile se è uno pronto.
function disAspetto(doc, { altezza, carta, stile } = {}) {
  const nome = (stile || doc.stileQuota || DIS_OBLIQUO).trim(), suo = disStileTrova(doc, nome) || (stile ? null : disStileDi(doc, DIS_OBLIQUO));
  if (!suo) throw erroreUtente('Lo stile di quota ' + stile + ' non c\'è. Ci sono: ' + disStili(doc).map(s => s.nome).join(', '));
  if (suo.nome === DIS_OBLIQUO && !disStileScritto(doc, DIS_OBLIQUO)) return disAltezza(doc, { altezza, carta }, DIS_QUOTA_CARTA);
  return { ...(altezza || carta ? disAltezza(doc, { altezza, carta }, DIS_QUOTA_CARTA) : { altezza: disAltezza(doc, {}, suo.altezzaCarta).altezza }), stile: suo.nome };
}
function disAspettoNuovo(ctx, scelte) { const aspetto = disAspetto(ctx.doc, scelte); disStileUsato(ctx, aspetto.stile); return aspetto; }
// disStileDato(ctx, nome) -> i campi di una quota a cui si dà quello stile: perde l'altezza sua e prende quella dello stile
const disStileDato = (ctx, nome) => ({ stile: undefined, altezzaCarta: undefined, ...disAspettoNuovo(ctx, { stile: String(nome).trim() || DIS_OBLIQUO }) });
// disMettiCorrente(ctx, nome): lo stile delle quote nuove
function disMettiCorrente(ctx, nome) {
  const solito = nome === DIS_OBLIQUO && !disStileScritto(ctx.doc, nome);
  if (!solito) disStileUsato(ctx, nome);
  disScriviStili(ctx, disStiliScritti(ctx.doc), solito ? null : nome);
}
// yield* disScegliStile(ctx) -> il nome scelto: l'opzione Stile dei comandi di quota. Diventa quello corrente, nello stesso passo del comando
const DIS_OPZIONE_STILE = 'Stile';
const disConStile = (doc, messaggio) => messaggio + ', stile ' + disStileCorrente(doc);
function* disScegliStile(ctx) {
  const ora = disStileCorrente(ctx.doc), nome = yield chiedi.opzione('Stile delle quote', disStili(ctx.doc).map(s => s.nome), { predefinito: ora });
  if (nome !== ora) ctx.registro.insieme(() => disMettiCorrente(ctx, nome));
  return nome;
}
const disConLegami = (doc, quota, segui) => { const segue = segui === false ? undefined : disLega(doc, quota); return segue ? { ...quota, segue } : quota; };
// disSistema(ctx, ids) -> gli id cambiati: il posto dei testi nelle file di quote a cui queste appartengono, perché nessuno finisca su quello vicino.
// Le quote già disegnate della stessa fila si aggiustano nello stesso passo, tranne quelle con il testo messo a mano o su un lucido bloccato.
// soloFile: una quota che sta per conto suo resta com'è (quelle da una linea di base scrivono di fianco per scelta).
function disSistema(ctx, ids, soloFile = false) {
  const viste = new Set(), cambiati = [];
  for (const id of ids) {
    const q = docOggetto(ctx.doc, id);
    if (!q || q.tipo !== 'quota' || viste.has(id)) continue;
    const fila = disFilaDi(ctx.doc, q);
    if (soloFile && fila.length < 2) continue;
    const posti = disPosti(ctx.doc, fila);
    fila.forEach((o, i) => {
      const suo = disPostoSuo(posti[i]);
      viste.add(o.id);
      if (ePunto(o.testoIn) || (o.lato === suo.lato && o.riga === suo.riga) || !lucidoUsabile(ctx.doc, o)) return;
      ctx.t.cambia(o.id, suo); cambiati.push(o.id);
    });
  }
  return cambiati;
}
comando({
  nome: 'quota', sigla: 'DIM', alias: ['QUOTE'], titolo: 'Quota', gruppo: 'annota', icona: 'quota', ordine: 20,
  parametri: {
    da: { tipo: 'punto', descrizione: 'Il primo punto misurato' },
    a: { tipo: 'punto', descrizione: 'Il secondo punto misurato' },
    linea: { tipo: 'punto', descrizione: 'Un punto per cui passa la linea di quota' },
    modo: { tipo: 'scelta', valori: ['allineata', 'orizzontale', 'verticale'], predefinito: 'allineata', descrizione: 'allineata: la distanza vera fra i due punti; orizzontale e verticale: solo la parte lungo X o lungo Y' },
    carta: { ...DIS_CARTA, descrizione: 'L\'altezza del testo della quota sulla carta, in millimetri: resta la stessa a ogni scala. Se mancano carta e altezza valgono 1,80 mm' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'In alternativa a carta: l\'altezza del testo nel disegno, in metri' },
    testo: { tipo: 'testo', facoltativo: true, descrizione: 'Un testo al posto della misura calcolata' },
    ...DIS_PAR_QUOTA
  },
  aiuto: {
    breve: 'Mette una quota fra due punti: linee di riferimento, linea di quota con i tratti a 45 gradi e la misura in metri.',
    passi: ['Indica il primo punto da misurare.', 'Indica il secondo punto.', 'Indica dove far passare la linea di quota.'],
    opzioni: 'Senza scegliere, la quota è lineare: orizzontale o verticale secondo dove si porta il cursore. Allineata: misura la distanza vera fra i due punti. Orizzontale, Verticale: fissano il modo. Stile: lo cambia per questa quota e le prossime.',
    esempio: 'DIM 0;0 4,40;0 2;-0,60',
    attenzione: 'Con i punti presi su estremi, spigoli, centri o punti medi, quando l\'oggetto cambia la quota si rifà. Spostata da sola non segue più. Va sul lucido corrente: conviene rendere corrente QUOTE.'
  },
  esegui(ctx, { da, a, linea, modo, altezza, carta, testo, stile, segui, lucido }) {
    if (pUguali(da, a)) throw erroreUtente('Quota: i due punti coincidono');
    const quota = { tipo: 'quota', da, a, linea, modo, ...disAspettoNuovo(ctx, { altezza, carta, stile }), testo: (testo || '').trim(), ...disSu(lucido) }, valore = disQuotaGeometria(quota).valore;
    if (valore < 1e-7) throw erroreUtente('Quota: in ' + (modo === 'orizzontale' ? 'orizzontale' : 'verticale') + ' fra questi due punti la misura è zero');
    const id = ctx.t.aggiungi(disConLegami(ctx.doc, quota, segui)), cambiati = disSistema(ctx, [id]).filter(x => x !== id);
    return { creati: [id], ...(cambiati.length ? { cambiati } : {}), valore, messaggio: 'Quota ' + modo + ' di ' + misura(valore) + ' m' };
  },
  *guida(ctx) {
    let da;
    while (!da || da.opzione) { da = yield chiedi.punto(disConStile(ctx.doc, 'Primo punto da misurare'), { opzioni: [DIS_OPZIONE_STILE] }); if (da.opzione) yield* disScegliStile(ctx); }
    const a = yield chiedi.punto('Secondo punto', { da });
    let modo = null;   // finché non si sceglie è lineare: decide la posizione del cursore
    for (;;) {
      const r = yield chiedi.punto('Posizione della linea di quota', { opzioni: ['Allineata', 'Orizzontale', 'Verticale', DIS_OPZIONE_STILE],
        anteprima: p => (pUguali(da, a) ? [] : [{ tipo: 'quota', da, a, linea: p, modo: modo || disQuotaModo(da, a, p), ...disAspetto(ctx.doc) }]) });
      if (r.opzione === DIS_OPZIONE_STILE) { yield* disScegliStile(ctx); continue; }
      if (r.opzione) { modo = r.opzione.toLowerCase(); continue; }
      return void ctx.esegui({ da, a, linea: r, modo: modo || disQuotaModo(da, a, r) });
    }
  }
});

// ---------- TRATTEGGIO ----------
// disAnteprimaArea(doc, isole) -> l'anteprima del clic dentro un'area: il contorno che si riempirebbe. Oltre qualche migliaio di oggetti si
// salta, perché seguirebbe il mouse a fatica.
const disAnteprimaArea = (doc, isole, gia, vesti = disBordi) => p => {
  if (doc.oggetti.length > 3000) return gia;
  try { const a = disAreaNelPunto(doc, p, isole); return [...gia, ...vesti(a)]; } catch (e) { return gia; }
};
// disPuntoInterno(doc, p) -> p, oppure un punto dentro la figura chiusa su cui sta p: un clic proprio sul contorno vale come un clic dentro
function disPuntoInterno(doc, p) {
  const { giri } = disGiriChiusi(doc, oggettiNelPunto(doc, p, 1e-3, { ancheBloccati: true })), su = giri.find(g => disPosto(g, p).d < 1e-3);
  return su ? disInterno(su) : p;
}
// disAree(doc, { dentro, oggetti, punti, isole }) -> { aree, aperti }: i campi contorno, archi, isole, seme e segue dei tratteggi da creare, in uno
// dei tre modi. La usano TRATTEGGIO e SUPERFICIE; errore per chi usa l'app se non viene fuori nessuna area.
function disAree(doc, { dentro, oggetti, punti, isole = true }) {
  if ([dentro, oggetti, punti].filter(Boolean).length !== 1) throw erroreUtente('Tratteggio: servono i punti dentro le aree, oppure gli oggetti del contorno, oppure i suoi punti', 'argomento');
  let aree, aperti = 0;
  if (dentro) {
    aree = [];
    for (const p of dentro) if (!aree.some(a => disContiene(disGiroDi(a), p) && !(a.isole || []).some(x => disContiene(disGiro(x.punti, x.archi, true), p)))) aree.push({ ...disAreaNelPunto(doc, p, isole), seme: p });
  } else if (punti) aree = [{ contorno: modSenzaDoppi(punti) }];
  else { const trovati = disGiriChiusi(doc, oggetti); aperti = trovati.aperti; aree = disRegioni(trovati.giri, isole); }
  aree = aree.filter(a => a.contorno.length >= (a.archi ? 2 : 3) && disAreaNetta(a) > 1e-9);
  if (!aree.length) throw erroreUtente('Tratteggio: gli oggetti scelti non formano un contorno chiuso. Linee e archi devono toccarsi agli estremi');
  return { aree: aree.map(({ chi, chiIsole, ...area }) => ({ ...area, ...(chi ? { segue: disSegueArea(chi, chiIsole) } : {}) })), aperti };
}
// yield* disChiediAree(ctx, { altri, isole, vesti }) -> { dentro, isole }, oppure { opzione, isole } se si sceglie una delle opzioni in "altri".
// vesti(area) -> gli oggetti dell'anteprima di un'area; se manca, i suoi bordi
function* disChiediAree(ctx, { altri = [], isole = true, vesti = disBordi } = {}) {
  const dentro = [], scelte = [];
  for (;;) {
    const r = yield chiedi.punto(dentro.length ? 'Un\'altra area, oppure Invio' : 'Un punto dentro l\'area da riempire', { facoltativo: dentro.length > 0, opzioni: [...(dentro.length ? [] : altri), isole ? 'Isole piene' : 'Isole vuote'], agganci: false, anteprima: disAnteprimaArea(ctx.doc, isole, scelte, vesti) });
    if (r === null) return { dentro, isole };
    if (r.opzione && altri.includes(r.opzione)) return { opzione: r.opzione, isole };
    if (r.opzione) { isole = !isole; continue; }
    try { const p = disPuntoInterno(ctx.doc, r); scelte.push(...vesti(disAreaNelPunto(ctx.doc, p, isole))); dentro.push(p); } catch (e) { if (!e.utente) throw e; ctx.di(e.message.replace(/^Tratteggio: ./, x => x.slice(-1).toUpperCase())); }
  }
}
const disBordi = a => [{ tipo: 'polilinea', punti: a.contorno, ...(a.archi ? { archi: a.archi } : {}), chiusa: true }, ...(a.isole || []).map(x => ({ tipo: 'polilinea', ...x, chiusa: true }))];
comando({
  nome: 'tratteggio', sigla: 'H', alias: ['HATCH'], titolo: 'Tratteggio', gruppo: 'disegna', icona: 'tratteggio', ordine: 60,
  parametri: {
    dentro: { tipo: 'punti', min: 1, facoltativo: true, descrizione: 'Uno o più punti, ognuno dentro un\'area da riempire: vale la figura chiusa più stretta intorno' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'In alternativa: gli oggetti del contorno, cioè figure chiuse, oppure linee e archi che si toccano agli estremi' },
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'In alternativa: i vertici del contorno' },
    motivo: { tipo: 'scelta', valori: TIPI.tratteggio.campi.motivo.valori, predefinito: 'linee', descrizione: 'linee: tratti paralleli; incrociato: due serie a 90 gradi; pieno: campitura piena; gli altri: ' + Object.keys(LIB_MOTIVI).join(', ') },
    passo: { tipo: 'distanza', predefinito: 0.1, descrizione: 'La distanza fra i tratti' },
    angolo: { tipo: 'angolo', predefinito: 45, descrizione: 'L\'inclinazione dei tratti' },
    isole: { tipo: 'booleano', predefinito: true, descrizione: 'true lascia vuote le figure chiuse che stanno dentro l\'area; false riempie tutto' },
    lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: 'Riempie un\'area chiusa con tratti inclinati, incrociati o con una campitura piena, e la segue quando il suo contorno cambia.',
    passi: ['Fai clic dentro l\'area da riempire; continua con altre aree, oppure Invio.', 'Scegli il motivo: Linee, Incrociato o Pieno.', 'Scrivi il passo fra i tratti e l\'angolo, oppure Invio per i valori proposti.'],
    opzioni: 'Oggetti: invece del clic si selezionano gli oggetti del contorno. Punti: si indicano i vertici, uno dopo l\'altro. Isole: riempie o lascia vuote le figure chiuse che stanno dentro.',
    esempio: 'H 2;1 Invio L 0,10 45',
    attenzione: 'In un vano il contorno è quello netto dei muri. Il tratteggio segue gli oggetti del contorno e delle isole; se il giro non si chiude più resta com\'era e la riga di comando lo dice. Spostato da solo, o fatto con Punti, non segue nulla.'
  },
  esegui(ctx, { dentro, oggetti, punti, motivo, passo, angolo, isole, lucido }) {
    const { aree, aperti } = disAree(ctx.doc, { dentro, oggetti, punti, isole });
    const creati = aree.map(area => ctx.t.aggiungi({ tipo: 'tratteggio', ...area, motivo, passo, angolo, ...disSu(lucido) }));
    const area = aree.reduce((somma, a) => somma + disAreaNetta(a), 0), vuote = aree.reduce((n, a) => n + (a.isole || []).length, 0);
    return { creati, area, messaggio: conta(creati.length, 'tratteggio', 'tratteggi') + ', ' + misura(area) + ' m²' + (vuote ? ', ' + conta(vuote, 'isola vuota', 'isole vuote') : '') + (aperti ? '. ' + conta(aperti, 'giro non chiuso lasciato', 'giri non chiusi lasciati') + ' fuori' : '') };
  },
  *guida(ctx) {
    let come = ctx.selezione.quanti() ? { oggetti: ctx.selezione.elenco() } : null, isole = true;
    if (!come) {
      const { opzione, isole: vuote, dentro } = yield* disChiediAree(ctx, { altri: ['Oggetti', 'Punti'] });
      isole = vuote;
      if (opzione === 'Oggetti') come = { oggetti: yield chiedi.selezione('Seleziona il contorno') };
      else if (opzione === 'Punti') {
        const punti = [yield chiedi.punto('Primo punto del contorno')];
        for (;;) {
          const p = yield chiedi.punto('Punto successivo del contorno', { da: punti[punti.length - 1], facoltativo: punti.length >= 3, anteprima: q => [{ tipo: 'polilinea', chiusa: true, punti: [...punti, q] }] });
          if (p === null) break;
          punti.push(p);
        }
        come = { punti };
      } else come = { dentro };
    }
    const motivo = (yield chiedi.opzione('Motivo', ['Linee', 'Incrociato', 'Pieno'], { predefinito: DIS_ULTIMI.motivo[0].toUpperCase() + DIS_ULTIMI.motivo.slice(1) })).toLowerCase();
    const argomenti = { ...come, motivo, ...(isole ? {} : { isole }) };
    if (motivo !== 'pieno') {
      argomenti.passo = yield chiedi.distanza('Passo fra i tratti', { predefinito: DIS_ULTIMI.passo });
      argomenti.angolo = yield chiedi.angolo('Angolo dei tratti', { predefinito: DIS_ULTIMI.angolo });
    }
    if (ctx.esegui(argomenti)) Object.assign(DIS_ULTIMI, { motivo }, motivo !== 'pieno' ? { passo: argomenti.passo, angolo: argomenti.angolo } : {});
  }
});
