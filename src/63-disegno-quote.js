// COMANDI DELLE QUOTE: angolo, raggio, diametro, in serie, da una linea di base, legame con ciò che misurano, stili. Non toccano la pagina:
// si provano con node (prove/disegno-quote.test.mjs). Tipi e conti stanno in 32-disegno-quote.js, il comando QUOTA in 62-disegno.js.

const DIS_PASSO_BASE = 7;   // millimetri sulla carta fra una linea di quota e la successiva, nelle quote da una linea di base
// i parametri comuni sono pochi apposta: altezza, segni e unità si danno con lo stile, o dopo da Proprietà
const DIS_PAR_TESTO = { testo: { tipo: 'testo', facoltativo: true, descrizione: 'Un testo al posto della misura' }, stile: DIS_PAR_QUOTA.stile, lucido: DIS_LUCIDO };
const disTestoSuo = testo => ({ testo: (testo || '').trim() });

// ---------- QUOTA DI UN ANGOLO ----------
// disLatoScelto(doc, id, punto) -> il lato dritto dell'oggetto più vicino al punto del clic (senza punto, il più lungo)
function disLatoScelto(doc, id, p) {
  const lati = disLatiDritti(doc, docOggetto(doc, id)).filter(l => !pUguali(...l));
  if (!lati.length) throw erroreUtente('Quota di un angolo: serve un oggetto con un lato dritto, oppure un arco');
  return lati.sort((x, y) => (p ? segDistanza(p, ...x) - segDistanza(p, ...y) : pDist(...y) - pDist(...x)))[0];
}
// disAngoloDaScelte(doc, scelte, linea) -> { vertice, da, a, segue }: da due lati, oppure da un arco solo
function disAngoloDaScelte(doc, [primo, secondo], linea) {
  const o = docOggetto(doc, primo.id);
  if (!secondo) {
    const lati = disTondi(doc, o).filter(x => x.p === 'arco').sort((x, y) => (primo.punto ? primDistanza(x, primo.punto) - primDistanza(y, primo.punto) : 0));
    if (!lati.length) throw erroreUtente('Quota di un angolo: con un oggetto solo serve un arco; altrimenti servono due lati', 'argomento');
    const x = lati[0];
    return { vertice: x.c, da: pPolare(x.c, x.r, x.da), a: pPolare(x.c, x.r, x.a), segue: { vertice: [o.id], da: [o.id], a: [o.id] } };
  }
  const angolo = disLatiAngolo(disLatoScelto(doc, primo.id, primo.punto), disLatoScelto(doc, secondo.id, secondo.punto), linea);
  if (!angolo) throw erroreUtente('Quota di un angolo: i due lati sono paralleli');
  return { ...angolo, segue: { lato1: [primo.id], lato2: [secondo.id] } };
}
comando({
  nome: 'quotaangolo', sigla: 'DAN', alias: ['DIMANGULAR'], titolo: 'Quota di un angolo', gruppo: 'annota', icona: 'quotaangolo', ordine: 21, tavolozza: 'altri',
  parametri: {
    linea: { tipo: 'punto', descrizione: 'Un punto dell\'arco di quota: si misura l\'angolo in cui sta' },
    oggetto1: { tipo: 'oggetto', facoltativo: true, descrizione: 'Il primo lato, oppure un arco: allora basta lui' },
    punto1: { tipo: 'punto', facoltativo: true, descrizione: 'Vicino al lato, se l\'oggetto ne ha più di uno' },
    oggetto2: { tipo: 'oggetto', facoltativo: true, descrizione: 'Il secondo lato' },
    punto2: { tipo: 'punto', facoltativo: true, descrizione: 'Come punto1, per il secondo' },
    vertice: { tipo: 'punto', facoltativo: true, descrizione: 'Al posto degli oggetti: il vertice' },
    da: { tipo: 'punto', facoltativo: true, descrizione: 'Con vertice: un punto del primo lato' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Con vertice: un punto del secondo lato' }, ...DIS_PAR_TESTO
  },
  aiuto: {
    breve: 'Misura l\'angolo fra due lati, quello di un arco, oppure quello dato da tre punti, e lo scrive in gradi.',
    passi: ['Fai clic sul primo lato, oppure su un arco.', 'Fai clic sul secondo lato.', 'Indica dove far passare l\'arco di quota: dei quattro angoli si misura quello in cui stai.'],
    opzioni: 'Punti: invece dei lati si danno il vertice e un punto per lato. In quel caso si possono misurare anche angoli oltre 180 gradi.',
    esempio: 'DAN P 0;0 4;0 0;3 1;1',
    attenzione: 'Segue i due lati. Con lo stile a tratti ha comunque le frecce.'
  },
  esegui(ctx, { linea, oggetto1, punto1, oggetto2, punto2, vertice, da, a, testo, stile, lucido }) {
    let angolo;
    if (vertice && da && a) angolo = { vertice, da, a };
    else if (oggetto1) angolo = disAngoloDaScelte(ctx.doc, [{ id: oggetto1, punto: punto1 }, ...(oggetto2 ? [{ id: oggetto2, punto: punto2 }] : [])], linea);
    else throw erroreUtente('Quota di un angolo: servono due lati, oppure un arco, oppure vertice, da e a', 'argomento');
    if (pUguali(angolo.vertice, angolo.da) || pUguali(angolo.vertice, angolo.a) || pUguali(angolo.vertice, linea)) throw erroreUtente('Quota di un angolo: un punto coincide con il vertice');
    const { segue, ...punti } = angolo, quota = { tipo: 'quota-angolare', ...punti, linea, ...disAspetto(ctx.doc, { stile }), ...disTestoSuo(testo), ...disSu(lucido) }, { valore } = disAngolare(quota);
    if (valore < 1e-6 || valore > 360 - 1e-6) throw erroreUtente('Quota di un angolo: i due lati hanno la stessa direzione');
    const id = ctx.t.aggiungi(segue ? { ...quota, segue } : disConLegami(ctx.doc, quota));
    return { creati: [id], valore, messaggio: 'Angolo di ' + gradi(valore) };
  },
  *guida(ctx) {
    const prova = (fai, p) => { try { return [{ tipo: 'quota-angolare', ...fai(p), linea: p, ...disAspetto(ctx.doc) }]; } catch (e) { if (!e.utente) throw e; return []; } };
    const primo = yield chiedi.oggetto('Primo lato, oppure un arco', { opzioni: ['Punti'] });
    if (primo.opzione) {
      const vertice = yield chiedi.punto('Vertice dell\'angolo'), da = yield chiedi.punto('Un punto del primo lato', { da: vertice }), a = yield chiedi.punto('Un punto del secondo lato', { da: vertice });
      const linea = yield chiedi.punto('Posizione dell\'arco di quota', { anteprima: p => (pUguali(p, vertice) ? [] : prova(() => ({ vertice, da, a }), p)) });
      return void ctx.esegui({ vertice, da, a, linea });
    }
    const scelte = [primo], tondo = docOggetto(ctx.doc, primo.id);
    if (!(tondo.tipo === 'arco')) scelte.push(yield chiedi.oggetto('Secondo lato'));
    const linea = yield chiedi.punto('Posizione dell\'arco di quota', { anteprima: p => prova(q => { const { segue, ...punti } = disAngoloDaScelte(ctx.doc, scelte, q); return punti; }, p) });
    ctx.esegui({ oggetto1: scelte[0].id, ...(scelte[0].punto ? { punto1: scelte[0].punto } : {}), ...(scelte[1] ? { oggetto2: scelte[1].id, ...(scelte[1].punto ? { punto2: scelte[1].punto } : {}) } : {}), linea });
  }
});

// ---------- QUOTA DI RAGGIO e DI DIAMETRO ----------
// disTondoScelto(doc, id, punto) -> { centro, raggio } del cerchio o dell'arco dell'oggetto più vicino al clic
function disTondoScelto(doc, id, p) {
  const tondi = disTondi(doc, docOggetto(doc, id));
  if (!tondi.length) throw erroreUtente('Serve un cerchio, un arco o un lato curvo di una polilinea');
  const x = tondi.sort((u, v) => (p ? primDistanza(u, p) - primDistanza(v, p) : 0))[0];
  return { centro: x.c, raggio: x.r };
}
[['quotaraggio', 'DRA', 'DIMRADIUS', 'Quota di raggio', false, 22], ['quotadiametro', 'DDI', 'DIMDIAMETER', 'Quota di diametro', true, 23]].forEach(([nome, sigla, alias, titolo, diametro, ordine]) => comando({
  nome, sigla, alias: [alias], titolo, gruppo: 'annota', icona: nome, ordine, tavolozza: 'altri',
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'Il cerchio, l\'arco o la polilinea con il lato curvo' },
    linea: { tipo: 'punto', descrizione: 'Dove sta il testo: dentro il cerchio oppure fuori' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Vicino al lato curvo, se ce n\'è più di uno' }, ...DIS_PAR_TESTO
  },
  aiuto: {
    breve: diametro ? 'Misura il diametro di un cerchio o di un arco: la linea passa per il centro e il testo comincia con il segno ⌀.' : 'Misura il raggio di un cerchio o di un arco: la linea parte dal centro e il testo comincia con R.',
    passi: ['Fai clic sul cerchio, sull\'arco o sul lato curvo di una polilinea.', 'Indica dove mettere il testo, dentro o fuori.'],
    esempio: sigla + ' e clic sul cerchio, clic fuori',
    attenzione: 'Segue il cerchio. Con lo stile a tratti ha comunque le frecce.'
  },
  esegui(ctx, { oggetto, linea, punto, testo, stile, lucido }) {
    const tondo = disTondoScelto(ctx.doc, oggetto, punto), valore = tondo.raggio * (diametro ? 2 : 1);
    const id = ctx.t.aggiungi({ tipo: 'quota-raggiale', ...tondo, linea, diametro, ...disAspetto(ctx.doc, { stile }), ...disTestoSuo(testo), segue: { oggetto: [oggetto] }, ...disSu(lucido) });
    return { creati: [id], valore, messaggio: (diametro ? 'Diametro di ' : 'Raggio di ') + misura(valore) + ' m' };
  },
  *guida(ctx) {
    let scelto, tondo = null;
    while (!tondo) { scelto = yield chiedi.oggetto('Cerchio o arco'); try { tondo = disTondoScelto(ctx.doc, scelto.id, scelto.punto); } catch (e) { if (!e.utente) throw e; ctx.di(e.message); } }
    const linea = yield chiedi.punto('Posizione del testo', { anteprima: p => [{ tipo: 'quota-raggiale', ...tondo, linea: p, diametro, ...disAspetto(ctx.doc) }] });
    ctx.esegui({ oggetto: scelto.id, ...(scelto.punto ? { punto: scelto.punto } : {}), linea });
  }
}));

// ---------- QUOTE IN SERIE e DA UNA LINEA DI BASE ----------
// disFila(doc, { quota, punti, linea, modo, passo }, base) -> le quote da creare, come dati. quota: quella da cui si continua, che dà linea e modo.
function disFila(doc, { quota, punti, linea, modo, passo }, base) {
  const salto = (passo || DIS_PASSO_BASE) * doc.scala / 1000;
  if (quota) return base ? disBase(quota.da, punti, quota.linea, quota.modo, salto, 1) : disSerie(disCapoLibero(quota, punti[0]), punti, quota.linea, quota.modo);
  const [da, ...altri] = punti;
  return base ? disBase(da, altri, linea, modo, salto) : disSerie(da, altri, linea, modo);
}
[['quoteserie', 'DCO', 'DIMCONTINUE', 'Quote in serie', false, 24], ['quotebase', 'DBA', 'DIMBASELINE', 'Quote da una linea di base', true, 25]].forEach(([nome, sigla, alias, titolo, base, ordine]) => comando({
  nome, sigla, alias: [alias], titolo, gruppo: 'annota', icona: nome, ordine, tavolozza: 'altri',
  parametri: {
    punti: { tipo: 'punti', min: 1, descrizione: 'I punti misurati, in fila. Senza quota ne servono almeno due' },
    quota: { tipo: 'oggetto', facoltativo: true, descrizione: 'La quota da cui continuare: dà linea, modo, stile e lucido' },
    linea: { tipo: 'punto', facoltativo: true, descrizione: 'Senza quota: un punto della ' + (base ? 'prima ' : '') + 'linea di quota' },
    modo: { tipo: 'scelta', valori: ['allineata', 'orizzontale', 'verticale'], facoltativo: true, descrizione: 'Senza quota; se manca, secondo dove sta la linea' },
    ...(base ? { passo: { tipo: 'numero', min: 0.1, facoltativo: true, descrizione: 'Fra una linea e l\'altra, in millimetri sulla carta; se manca 7' } } : {}),
    stile: DIS_PAR_QUOTA.stile, lucido: DIS_LUCIDO
  },
  aiuto: {
    breve: base ? 'Mette più quote che partono tutte dallo stesso punto, con le linee una sopra l\'altra.' : 'Mette più quote una di seguito all\'altra sulla stessa linea.',
    passi: ['Se l\'ultimo oggetto fatto è una quota si continua da quella; altrimenti indica i punti da misurare, in fila.', 'Indica gli altri punti, poi Invio.', 'Per una fila nuova indica dove far passare la linea di quota.'],
    opzioni: 'Altra: sceglie la quota da cui continuare. Nuova: comincia una fila da capo. Indietro: toglie l\'ultimo punto.' + (base ? ' Passo: la distanza fra le linee, in millimetri sulla carta.' : ''),
    esempio: sigla + ' N 0;0 2;0 5;0 Invio 0;-1',
    attenzione: 'Nascono quote normali, indipendenti fra loro.' + (base ? '' : ' La serie continua dalla parte del primo punto nuovo.')
  },
  esegui(ctx, { punti, quota, linea, modo, passo, stile, lucido }) {
    const prima = quota ? docOggetto(ctx.doc, quota) : null;
    if (prima && prima.tipo !== 'quota') throw erroreUtente(titolo + ': si continua solo da una quota fra due punti', 'argomento');
    if (!prima && (punti.length < 2 || !linea)) throw erroreUtente(titolo + ': senza una quota da cui continuare servono almeno due punti e la linea di quota', 'argomento');
    const fila = disFila(ctx.doc, { quota: prima, punti, linea, modo: modo || (linea && disModoFila(punti, linea)), passo }, base);
    if (!fila.length) throw erroreUtente(titolo + ': fra questi punti la misura è zero');
    const aspetto = prima && !stile ? Object.fromEntries(['altezza', 'altezzaCarta', 'stile', 'colore', 'penna'].filter(k => prima[k] !== undefined).map(k => [k, prima[k]])) : disAspetto(ctx.doc, { stile });
    const creati = fila.map(q => ctx.t.aggiungi(disConLegami(ctx.doc, { tipo: 'quota', ...q, testo: '', ...aspetto, ...disSu(lucido || (prima && prima.lucido)) })));
    // da una linea di base una misura stretta scrive di fianco, dalla parte libera: più in là ci sono le linee di riferimento delle altre
    const lontano = { ...ctx.doc, scala: Math.max(200, ctx.doc.scala * 2) }, fianco = id => { const q = docOggetto(ctx.doc, id); if (!disCiSta(q, lontano).sta && disFilaDi(ctx.doc, q).length < 2 && !ePunto(q.testoIn)) ctx.t.cambia(id, { lato: -1, riga: 0 }); };
    if (base) [...(prima && lucidoUsabile(ctx.doc, prima) ? [prima.id] : []), ...creati].forEach(fianco); else disSistema(ctx, creati);
    const somma = fila.reduce((s, q) => s + disQuotaGeometria(q).valore, 0);
    return { creati, messaggio: conta(creati.length, 'quota', 'quote') + (base ? '' : ', in tutto ' + misura(somma) + ' m') };
  },
  *guida(ctx) {
    const ultimo = ctx.doc.oggetti[ctx.doc.oggetti.length - 1], sola = ctx.selezione.quanti() === 1 ? docOggetto(ctx.doc, ctx.selezione.elenco()[0]) : null, punti = [];
    let quota = [sola, ultimo].find(o => o && o.tipo === 'quota') || null, passo = DIS_PASSO_BASE;
    const mostra = fila => { const quote = fila.map(q => ({ tipo: 'quota', testo: '', ...q, ...disAspetto(ctx.doc) })), posti = base ? quote.map(() => ({ lato: -1, riga: 0 })) : disPosti(ctx.doc, quote); return quote.map((q, i) => ({ ...q, ...posti[i] })); };
    const vedi = altri => { const p = [...punti, ...altri]; return quota ? mostra(disFila(ctx.doc, { quota, punti: p, passo }, base)) : p.length > 1 ? [{ tipo: 'polilinea', chiusa: false, punti: p }] : []; };
    for (;;) {
      const r = yield chiedi.punto(quota ? 'Punto successivo, si continua da una quota di ' + misura(disQuotaGeometria(quota).valore) + ' m' : punti.length ? 'Punto successivo' : 'Primo punto da misurare',
        { facoltativo: punti.length >= (quota ? 1 : 2), opzioni: [...(punti.length ? ['Indietro'] : quota ? ['Altra', 'Nuova'] : ['Altra']), ...(base ? ['Passo'] : [])], anteprima: p => vedi([p]) });
      if (r === null) break;
      if (r.opzione === 'Indietro') punti.pop();
      else if (r.opzione === 'Nuova') quota = null;
      else if (r.opzione === 'Passo') passo = yield chiedi.numero('Distanza fra le linee, in millimetri sulla carta', { predefinito: passo });
      else if (r.opzione) { const o = docOggetto(ctx.doc, (yield chiedi.oggetto('Quota da cui continuare')).id); if (o.tipo === 'quota') quota = o; else ctx.di('Serve una quota fra due punti'); }
      else punti.push(r);
    }
    const altro = base && passo !== DIS_PASSO_BASE ? { passo } : {};
    if (quota) return void ctx.esegui({ quota: quota.id, punti, ...altro });
    const linea = yield chiedi.punto('Posizione della linea di quota', { anteprima: p => mostra(disFila(ctx.doc, { punti, linea: p, modo: disModoFila(punti, p), passo }, base)) });
    ctx.esegui({ punti, linea, ...altro });
  }
}));

// ---------- LEGA LE QUOTE ----------
comando({
  nome: 'legaquote', sigla: 'DLE', alias: ['DIMREASSOCIATE'], titolo: 'Lega le quote', gruppo: 'annota', icona: 'legaquote', ordine: 26, tavolozza: 'altri', assistente: false,   // l'assistente fa quote che nascono già legate
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Le quote; gli altri oggetti non contano' },
    azione: { tipo: 'scelta', valori: ['lega', 'sciogli'], predefinito: 'lega', descrizione: 'lega: ognuna segue gli oggetti che ha sotto i suoi punti; sciogli: non segue più nulla' }
  },
  aiuto: {
    breve: 'Fa seguire alle quote scelte gli oggetti che misurano, oppure le scioglie.',
    passi: ['Seleziona le quote, poi Invio.', 'Lega oppure Sciogli.'],
    esempio: 'DLE tutto Invio Lega',
    attenzione: 'Serve per le quote dei disegni di prima e di quelli letti da DXF e DWG: quelle nuove si legano da sole. Una quota si lega solo se i suoi punti stanno su estremi, spigoli, centri o punti medi.'
  },
  esegui(ctx, { oggetti, azione }) {
    const quote = oggetti.map(id => docOggetto(ctx.doc, id)).filter(disEQuota);
    if (!quote.length) throw erroreUtente('Lega le quote: fra gli oggetti scelti non ci sono quote');
    let fatte = 0;
    for (const o of quote) { const segue = azione === 'lega' ? disLega(ctx.doc, o) : undefined; if (segue) fatte++; if (JSON.stringify(segue) !== JSON.stringify(o.segue)) ctx.t.cambia(o.id, { segue }); }
    return { messaggio: azione === 'lega' ? conta(fatte, 'quota segue', 'quote seguono') + ' ciò che misura' + (fatte === 1 ? '' : 'no') + (fatte < quote.length ? '; ' + conta(quote.length - fatte, 'non ha', 'non hanno') + ' nulla sotto i suoi punti' : '') : conta(quote.length, 'quota sciolta', 'quote sciolte') };
  },
  *guida(ctx) {
    const oggetti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona le quote');
    ctx.esegui({ oggetti, azione: (yield chiedi.opzione('Che cosa fare', ['Lega', 'Sciogli'], { predefinito: 'Lega' })).toLowerCase() });
  }
});

// ---------- IL TESTO DI UNA QUOTA ----------
comando({
  nome: 'testoquota', sigla: 'DTE', alias: ['DIMTEDIT'], titolo: 'Testo delle quote', gruppo: 'annota', icona: 'testoquota', ordine: 26.5, tavolozza: 'altri', assistente: false,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'Le quote; gli altri oggetti non contano' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Dove mettere il centro del testo, con una quota sola; se manca, i testi tornano al loro posto automatico' }
  },
  aiuto: {
    breve: 'Rimette al posto automatico i testi delle quote scelte, oppure sposta quello di una sola.',
    passi: ['Seleziona le quote, poi Invio.', 'Automatico, oppure con una quota sola il punto dove mettere il testo.'],
    esempio: 'DTE tutto Invio Automatico',
    attenzione: 'Il testo si sposta anche con la sua maniglia. Automatico guarda tutta la fila: le misure strette, una accanto all\'altra, scrivono di fianco o su righe diverse. Serve anche per le quote dei disegni di prima. Il testo di un raggio sta dove finisce la sua linea.'
  },
  esegui(ctx, { oggetti, punto }) {
    const quote = oggetti.map(id => docOggetto(ctx.doc, id)).filter(o => disEQuota(o) && o.tipo !== 'quota-raggiale');
    if (!quote.length) throw erroreUtente('Testo delle quote: servono quote fra due punti o di angoli');
    if (punto) {
      if (quote.length > 1) throw erroreUtente('Testo delle quote: si sposta un testo alla volta', 'argomento');
      ctx.t.cambia(quote[0].id, { testoIn: punto });
      return { cambiati: [quote[0].id], messaggio: 'Testo della quota spostato' };
    }
    const mossi = quote.filter(o => o.testoIn);
    for (const o of mossi) ctx.t.cambia(o.id, { testoIn: undefined });
    const cambiati = [...new Set([...mossi.map(o => o.id), ...disSistema(ctx, quote.map(o => o.id))])];
    return { cambiati, messaggio: cambiati.length ? conta(cambiati.length, 'testo rimesso', 'testi rimessi') + ' al posto automatico' : 'I testi sono già al loro posto' };
  },
  *guida(ctx) {
    const oggetti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona le quote'), quote = oggetti.map(id => docOggetto(ctx.doc, id)).filter(o => disEQuota(o) && o.tipo !== 'quota-raggiale');
    if (quote.length !== 1) return void ctx.esegui({ oggetti });
    const r = yield chiedi.punto('Dove mettere il testo', { opzioni: ['Automatico'], anteprima: p => [{ ...quote[0], testoIn: p }] });
    ctx.esegui({ oggetti: [quote[0].id], ...(r.opzione ? {} : { punto: r }) });
  }
});

// ---------- STILI DI QUOTA ----------
const disScriviStili = (ctx, stiliQuota, stileQuota) => ctx.t.op({ su: 'doc', fa: 'cambia', campi: { stiliQuota: stiliQuota.length ? stiliQuota : undefined, stileQuota: stileQuota || undefined } });
comando({
  nome: 'stilequota', sigla: 'DST', alias: ['DIMSTYLE'], titolo: 'Stile di quota', gruppo: 'annota', icona: 'stilequota', ordine: 27, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['imposta', 'corrente', 'applica', 'elimina'], predefinito: 'imposta', descrizione: 'imposta: crea o cambia lo stile e lo rende corrente; corrente: vale per le quote nuove; applica: lo dà alle quote scelte' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Con corrente e applica, se manca si torna all\'aspetto di sempre' },
    carta: { ...DIS_CARTA, descrizione: 'Con imposta: l\'altezza del testo, in millimetri sulla carta' },
    segno: { tipo: 'scelta', valori: DIS_SEGNI, facoltativo: true, descrizione: 'Con imposta: il segno agli estremi' },
    unita: { tipo: 'scelta', valori: Object.keys(DIS_UNITA), facoltativo: true, descrizione: 'Con imposta: l\'unità della misura' },
    decimali: { tipo: 'numero', min: 0, max: 3, facoltativo: true, descrizione: 'Con imposta: da 0 a 3' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Con applica: le quote' }
  },
  aiuto: {
    breve: 'Dà un nome a un aspetto delle quote: altezza del testo, segni, unità e decimali. Cambiando lo stile cambiano tutte le sue quote.',
    passi: ['Scegli che cosa fare: Imposta, Corrente, Applica, Elimina.', 'Scrivi il nome dello stile.', 'Con Imposta: segno, altezza in millimetri, unità e decimali.'],
    opzioni: 'Segni: Tratto a 45 gradi, Freccia, Punto, Nessuno. Unità: m, cm, mm. Applica vale per le quote selezionate.',
    esempio: 'DST Imposta Esecutivo Freccia 2 cm 0',
    attenzione: 'Una quota con un\'altezza sua, messa da Proprietà, tiene quella. Eliminando uno stile le sue quote restano, con l\'aspetto di sempre.'
  },
  esegui(ctx, { azione, nome, carta, segno, unita, decimali, oggetti }) {
    const stili = disStili(ctx.doc), pulito = (nome || '').trim(), c = stili.find(s => s.nome.toLowerCase() === pulito.toLowerCase()), manca = () => erroreUtente('Lo stile di quota ' + pulito + ' non c\'è' + (stili.length ? '. Ci sono: ' + stili.map(s => s.nome).join(', ') : '')), corrente = ctx.doc.stileQuota;
    if (azione === 'imposta') {
      if (!pulito) throw erroreUtente('Lo stile deve avere un nome', 'argomento');
      if (decimali !== undefined && !Number.isInteger(decimali)) throw erroreUtente('I decimali sono un numero intero da 0 a 3', 'argomento');
      const nuovo = { ...(c || { altezzaCarta: DIS_QUOTA_CARTA, segno: 'tratto', unita: 'm', decimali: 2 }), nome: c ? c.nome : pulito, ...(carta ? { altezzaCarta: carta } : {}), ...(segno ? { segno } : {}), ...(unita ? { unita } : {}), ...(decimali !== undefined ? { decimali } : {}) };
      disScriviStili(ctx, c ? stili.map(s => (s === c ? nuovo : s)) : [...stili, nuovo], nuovo.nome);
      return { messaggio: 'Stile di quota ' + nuovo.nome + ': ' + nuovo.segno + ', ' + misura(nuovo.altezzaCarta) + ' mm, ' + nuovo.unita + ', ' + conta(nuovo.decimali, 'decimale', 'decimali') + '. È quello corrente' };
    }
    if (pulito && !c) throw manca();
    if (azione === 'corrente') { disScriviStili(ctx, stili, c && c.nome); return { messaggio: c ? 'Stile di quota corrente: ' + c.nome : 'Le quote nuove hanno l\'aspetto di sempre' }; }
    if (azione === 'applica') {
      const quote = (oggetti || []).map(id => docOggetto(ctx.doc, id)).filter(disEQuota);
      if (!quote.length) throw erroreUtente('Stile di quota: seleziona le quote a cui darlo', 'argomento');
      for (const o of quote) ctx.t.cambia(o.id, c ? { stile: c.nome, altezzaCarta: undefined } : { stile: undefined, altezzaCarta: o.altezzaCarta || DIS_QUOTA_CARTA });
      return { messaggio: conta(quote.length, 'quota', 'quote') + (c ? ' con lo stile ' + c.nome : ' con l\'aspetto di sempre') };
    }
    if (!c) throw erroreUtente('Scrivi il nome dello stile da eliminare', 'argomento');
    const sue = ctx.doc.oggetti.filter(o => disEQuota(o) && o.stile === c.nome);
    for (const o of sue) ctx.t.cambia(o.id, { stile: undefined, ...(o.altezzaCarta ? {} : { altezzaCarta: c.altezzaCarta }) });
    disScriviStili(ctx, stili.filter(s => s !== c), corrente === c.nome ? null : corrente);
    return { messaggio: 'Stile di quota ' + c.nome + ' eliminato' + (sue.length ? '. ' + conta(sue.length, 'quota torna', 'quote tornano') + ' all\'aspetto di sempre' : '') };
  },
  *guida(ctx) {
    const stili = disStili(ctx.doc), grande = t => t[0].toUpperCase() + t.slice(1);
    const azione = stili.length ? (yield chiedi.opzione('Che cosa fare', ['Imposta', 'Corrente', 'Applica', 'Elimina'], { predefinito: 'Imposta' })).toLowerCase() : 'imposta';
    if (stili.length) ctx.di('Stili di quota: ' + stili.map(s => s.nome + (s.nome === ctx.doc.stileQuota ? ' (corrente)' : '')).join(', '));
    const oggetti = azione !== 'applica' ? null : ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona le quote');
    const proposto = ctx.doc.stileQuota || (azione === 'imposta' ? 'Quote' : (stili[0] || {}).nome), libero = azione === 'corrente' || azione === 'applica';
    const nome = yield chiedi.testo('Nome dello stile' + (libero ? ', oppure un trattino per l\'aspetto di sempre' : ''), { predefinito: proposto });
    if (azione !== 'imposta') return void ctx.esegui({ azione, ...(libero && nome.trim() === '-' ? {} : { nome }), ...(oggetti ? { oggetti } : {}) });
    const c = stili.find(s => s.nome.toLowerCase() === nome.trim().toLowerCase()) || { altezzaCarta: DIS_QUOTA_CARTA, segno: 'tratto', unita: 'm', decimali: 2 };
    const segno = (yield chiedi.opzione('Segno', DIS_SEGNI.map(grande), { predefinito: grande(c.segno) })).toLowerCase();
    const carta = yield chiedi.numero('Altezza del testo sulla carta, in millimetri', { predefinito: c.altezzaCarta });
    const unita = yield chiedi.opzione('Unità', Object.keys(DIS_UNITA), { predefinito: c.unita });
    ctx.esegui({ azione, nome, segno, carta, unita, decimali: yield chiedi.numero('Decimali, da 0 a 3', { predefinito: c.decimali }) });
  }
});
