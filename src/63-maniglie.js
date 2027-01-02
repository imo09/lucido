// COMANDI DELLE MANIGLIE: MANIGLIA e VERTICE. Non toccano la pagina: si provano con node (prove/maniglie.test.mjs).
// Trascinare una maniglia sul disegno (63-maniglie-schermo.js) è il comando MANIGLIA guidato: per questo agganci, ORTO, POLARE e
// misure scritte valgono come in ogni altro comando, e un trascinamento è un solo passo di Annulla. I muri portano con sé le loro
// aperture perché il registro lo fa a ogni passo (edilSegui, 37-edilizia.js).

const MAN_PRESA = 9, MAN_BRACCIO = 38;   // in pixel: a che distanza si prende una maniglia, e quanto sta lontana dal perno quella di rotazione
const manMetri = (vista, pixel) => pixel / (vista && vista.zoom > 0 ? vista.zoom : 60);
// manFantasmi(ctx, ids, da, modo) -> la funzione di anteprima: gli oggetti come diventano con la maniglia sotto il cursore
const manFantasmi = (ctx, ids, da, modo) => p => { try { return manCambi(ctx.doc, ids, da, p, modo).map(({ id, campi }) => ({ ...docOggetto(ctx.doc, id), ...campi })); } catch (e) { return []; } };

comando({
  nome: 'maniglia', sigla: 'MG', alias: ['GRIP'], titolo: 'Maniglia', gruppo: 'modifica', icona: 'maniglia', ordine: 5, tavolozza: 'altri',
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti di cui si muove la maniglia', invito: 'Seleziona gli oggetti' },
    da: { tipo: 'punto', descrizione: 'Dove sta la maniglia: estremo, vertice, punto medio, centro, quadrante, punto di inserimento. Con modo ruota: il punto di inserimento o il centro' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Dove va portata. Con modo ruota: un punto nella direzione verso cui l\'oggetto deve guardare. Con modo togli e dritto non serve' },
    modo: { tipo: 'scelta', valori: ['maniglia', 'lato', 'parete', 'aggiungi', 'togli', 'curva', 'dritto', 'ruota'], predefinito: 'maniglia', descrizione: 'maniglia: sposta quel punto; lato: sposta il lato di una polilinea preso dal suo punto medio; parete: un pezzo appoggiato a un muro va contro il muro più vicino al punto; aggiungi, togli: un vertice; curva: il lato diventa curvo e passa per il punto; dritto: un lato curvo torna dritto; ruota: gira blocchi, testi, ellissi e rette' }
  },
  aiuto: {
    breve: 'Cambia gli oggetti selezionati trascinando i loro quadratini: estremi, vertici, punti medi, centri, quadranti, punti di inserimento.',
    passi: ['Seleziona uno o più oggetti: compaiono i quadratini.', 'Trascina un quadratino dove serve. In alternativa fai clic sul quadratino, poi un clic dove va portato.', 'Durante lo spostamento si possono scrivere una misura, per esempio 1,50 nella direzione del cursore, o le coordinate, per esempio @1;0.'],
    opzioni: 'Un pezzo appoggiato a un muro resta contro un muro, il più vicino al cursore: Libero lo stacca, Muro lo riattacca; le coordinate scritte valgono come sono. Dopo il clic su un vertice o su un punto medio: Aggiungi mette un vertice in più, Togli toglie il vertice, Lato sposta solo quel lato, Curva lo fa diventare un arco perché passi per il punto indicato, Dritto raddrizza un lato curvo. Con il mouse: Ctrl e trascinamento di un punto medio aggiunge un vertice, Ctrl e clic su un vertice lo toglie. Il tondino accanto a un blocco o a un testo lo ruota: vale anche l\'angolo scritto.',
    esempio: 'MG 4;0 4;2',
    attenzione: 'Il punto medio di una linea, di un muro o di un lato sposta tutto l\'oggetto; quello di un lato curvo ne cambia la curva. Se due oggetti selezionati hanno un quadratino nello stesso punto si muovono insieme. Porte e finestre scorrono lungo il loro muro e lo seguono quando si muove. Oltre 200 oggetti selezionati i quadratini non ci sono.'
  },
  esegui(ctx, { oggetti, da, a, modo }) {
    const { buoni, coda } = modUsabili(ctx, oggetti, 'cambiare'), cambi = manCambi(ctx.doc, buoni.map(o => o.id), da, a, modo);
    for (const { id, campi } of cambi) ctx.t.cambia(id, campi);
    const quanto = a ? misura(pDist(da, a)) + ' m' : '', fatto = { maniglia: 'Maniglia spostata di ' + quanto, lato: 'Lato spostato di ' + quanto, parete: 'Pezzo spostato contro il muro', aggiungi: 'Vertice aggiunto', togli: 'Vertice tolto', curva: 'Lato curvo', dritto: 'Lato raddrizzato', ruota: a ? 'Direzione ' + gradi(pAngolo(da, a)) : '' }[modo];
    return { cambiati: cambi.map(c => c.id), messaggio: fatto + (cambi.length > 1 ? ', ' + conta(cambi.length, 'oggetto', 'oggetti') : '') + coda };
  },
  *guida(ctx) {
    const scelti = yield* modScelta(ctx, 'Seleziona gli oggetti'), ids = modUsabili(ctx, scelti, 'cambiare').buoni.map(o => o.id);
    let presa = null;
    while (!presa) {
      const p = yield chiedi.punto('Quadratino da spostare');
      presa = manVicina(ctx.doc, ids, p, Math.max(MAN_TOLL, manMetri(ctx.vista, MAN_PRESA)), manMetri(ctx.vista, MAN_BRACCIO));
      if (!presa) ctx.di('In quel punto gli oggetti scelti non hanno un quadratino');
    }
    const m = presa.m;
    if (m.perno) {
      const angolo = yield chiedi.angolo('Nuova direzione', { da: m.perno, anteprima: p => (pUguali(p, m.perno) ? [] : [{ tipo: 'linea', da: m.perno, a: p }, ...manFantasmi(ctx, ids, m.perno, 'ruota')(p)]) });
      return void ctx.esegui({ oggetti: ids, da: m.perno, a: pPolare(m.perno, 1, angolo), modo: 'ruota' });
    }
    // se con il pezzo si muove altro che sta nello stesso punto, ci si sposta come sempre
    for (let modo = m.parete && manCambi(ctx.doc, ids, m.p, m.p).length === 1 ? 'parete' : 'maniglia'; ;) {
      const opzioni = [...(m.parete ? [modo === 'parete' ? 'Libero' : 'Muro'] : []), ...(m.aggiungi && modo !== 'aggiungi' ? ['Aggiungi'] : []), ...(m.togli ? ['Togli'] : []), ...(m.lato && modo !== 'lato' ? ['Lato'] : []), ...(m.curva && !m.dritto && modo !== 'curva' ? ['Curva'] : []), ...(m.dritto ? ['Dritto'] : [])];
      const a = yield chiedi.punto(modo === 'aggiungi' ? 'Posizione del vertice nuovo' : modo === 'lato' ? 'Nuova posizione del lato' : modo === 'curva' ? 'Un punto per cui deve passare l\'arco' : m.titolo + ', nuova posizione', { da: m.p, opzioni,
        anteprima: p => [{ tipo: 'linea', da: m.p, a: p }, ...manFantasmi(ctx, ids, m.p, modo)(p)] });
      if (a.opzione === 'Togli' || a.opzione === 'Dritto') return void ctx.esegui({ oggetti: ids, da: m.p, modo: a.opzione.toLowerCase() });
      if (a.opzione) { modo = { Libero: 'maniglia', Muro: 'parete' }[a.opzione] || a.opzione.toLowerCase(); continue; }
      if (pUguali(a, m.p)) return void ctx.di('Il quadratino è rimasto dov\'era');
      if (modo === 'parete' && ctx.esatto) modo = 'maniglia';
      if (modo === 'parete' && pUguali(m.parete(a).pos, m.p)) return void ctx.di('Il pezzo è rimasto dov\'era: per staccarlo dal muro scegli Libero');
      return void ctx.esegui({ oggetti: ids, da: m.p, a, modo });
    }
  }
});

comando({
  nome: 'vertice', sigla: 'VE', titolo: 'Vertice', gruppo: 'modifica', icona: 'vertice', ordine: 97, tavolozza: 'altri',
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'La polilinea, il tratteggio o la direttrice da cambiare' },
    azione: { tipo: 'scelta', valori: ['aggiungi', 'togli'], predefinito: 'aggiungi', descrizione: 'aggiungi: un vertice sul lato più vicino al punto; togli: il vertice più vicino al punto' },
    punto: { tipo: 'punto', descrizione: 'Dove va il vertice nuovo, oppure quello da togliere' }
  },
  aiuto: {
    breve: 'Aggiunge o toglie un vertice a una polilinea, al contorno di un tratteggio o a una direttrice.',
    passi: ['Fai clic sull\'oggetto.', 'Scegli se aggiungere o togliere: Invio per aggiungere.', 'Indica dove va il vertice nuovo, o quale togliere. Continua con altri, oppure Invio per finire.'],
    esempio: 'VE e clic su una polilinea, Invio, 2;0,50 Invio',
    attenzione: 'Il vertice nuovo nasce sul lato più vicino al punto indicato. Una spezzata aperta tiene almeno due vertici, una chiusa tre. Si può fare anche dai quadratini: vedi Maniglia.'
  },
  esegui(ctx, { oggetto, azione, punto }) {
    const o = docOggetto(ctx.doc, oggetto);
    ctx.t.cambia(oggetto, manVertice(ctx.doc, o, azione, punto));
    return { cambiati: [oggetto], messaggio: (azione === 'togli' ? 'Vertice tolto: ' : 'Vertice aggiunto: ') + modTitolo(o) };
  },
  *guida(ctx) {
    const scelto = yield chiedi.oggetto('Polilinea, tratteggio o direttrice');
    const azione = (yield chiedi.opzione('Che cosa fare', ['Aggiungi', 'Togli'], { predefinito: 'Aggiungi' })).toLowerCase();
    for (let fatti = 0; ;) {
      const p = yield chiedi.punto(azione === 'togli' ? 'Vertice da togliere' : 'Posizione del vertice nuovo', { facoltativo: fatti > 0,
        anteprima: q => { try { const o = docOggetto(ctx.doc, scelto.id); return [{ ...o, ...manVertice(ctx.doc, o, azione, q) }]; } catch (e) { return []; } } });
      if (p === null) return;
      if (ctx.esegui({ oggetto: scelto.id, azione, punto: p })) fatti++;
    }
  }
});
