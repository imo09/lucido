// COMANDI DELLE TEXTURE: texture, cambiatexture, texturecrea, aggiornatexture, texturepersonali. Non toccano la pagina: si provano con node
// (prove/texture-comandi.test.mjs). Il motore sta in 37-texture*.js; il menu e l'editor in 67-texture-menu.js e 67-texture-editor.js.

const TEX_PENNA = 0.05;   // la penna di una texture nuova, in millimetri: con quella del lucido i disegni minuti diventano una macchia
const TEX_ULTIMI = { texture: 'texture:PIASTRELLE-60X60', scala: 1, angolo: undefined, misura: undefined, parte: 'origine', partenza: undefined, fondo: 'nessuno', colore: undefined, penna: TEX_PENNA };
// La pagina ci mette le sue funzioni: salvare un file, sceglierne uno, aprire il menu.
const TEX_PAGINA = { scarica: null, scegli: null, menu: null };
const TEX_PARTI = ['origine', 'angolo', 'centro'];
const TEX_PAR = {
  scala: { tipo: 'numero', min: 0.0001, facoltativo: true, descrizione: '1 è la misura della texture. Per linee e incrociato, 1 è un passo di 0,10 m o di 1 mm' },
  angolo: { tipo: 'angolo', facoltativo: true, descrizione: 'Di quanto è girata' },
  misura: { tipo: 'scelta', valori: TEX_MISURE, facoltativo: true, descrizione: 'vera: misura nel disegno, uguale a ogni scala; carta: misura stampata. Se manca, come è fatta la texture' },
  partenza: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto da cui parte il disegno' },
  parte: { tipo: 'scelta', valori: TEX_PARTI, facoltativo: true, descrizione: 'Al posto di partenza: origine del disegno, angolo in basso a sinistra o centro dell\'area' },
  colore: { tipo: 'scelta', valori: [...INCHIOSTRI, PROP_DA_LUCIDO], facoltativo: true, descrizione: 'Il colore dei tratti' },
  penna: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Spessore in millimetri; 0: quello del lucido. In una texture nuova, se manca, 0,05' },
  fondo: { tipo: 'scelta', valori: ['nessuno', ...TEX_FONDI], facoltativo: true, descrizione: 'Il fondo sotto i tratti: tenue o pieno' }
};
// da dove parte la texture in un'area
function texPartenza(area, parte) {
  if (!parte || parte === 'origine') return [0, 0];
  const r = primIngombro({ p: 'linea', punti: area.contorno, archi: disArchi(area.contorno, area.archi), chiusa: true });
  return (parte === 'centro' ? rqCentro(r) : [r.x1, r.y1]).map(v => Math.round(v * 1e6) / 1e6);
}
const texStile = ({ colore, penna }) => ({ ...(colore !== undefined ? { colore: colore === PROP_DA_LUCIDO ? undefined : colore } : {}), ...(penna !== undefined ? { penna: penna > 0 ? penna : undefined } : {}) });
// texTratteggio(voce, area, modi) -> l'oggetto da aggiungere, o da mostrare in anteprima
const texTratteggio = (voce, area, modi) => ({ tipo: 'tratteggio', ...area, ...texSenzaVuoti({ ...texCampi(voce, { ...modi, partenza: modi.partenza || (modi.parte && modi.parte !== 'origine' ? texPartenza(area, modi.parte) : undefined) }), ...texStile(modi) }) });
// l'avviso che serve a chi ha appena applicato: solo la tinta, o una superficie che a questa scala non si vede
function texNota(doc, oggetti) {
  const detto = oggetti.map(o => (o.superficie && !libTratteggioPerScala(o, doc.scala) ? 'In scala 1:' + doc.scala + ' non si disegna' : texDetta(doc, o))).find(Boolean);
  return detto ? '. ' + detto : '';
}

// ---------- TEXTURE ----------
gruppoComandi({ id: 'texture', titolo: 'Texture', ordine: 18 });
comando({
  nome: 'texture', sigla: 'TX', titolo: 'Texture', gruppo: 'texture', icona: 'texture', ordine: 100,
  parametri: {
    texture: { tipo: 'testo', descrizione: 'Nome o titolo, per esempio PARQUET-SPINA o Calcestruzzo; anche una superficie (prato) o un motivo (linee, incrociato, pieno)' },
    dentro: { tipo: 'punti', min: 1, facoltativo: true, descrizione: 'Punti, ognuno dentro un\'area da riempire' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'In alternativa: gli oggetti del contorno' },
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'In alternativa: i vertici del contorno' },
    ...TEX_PAR,
    isole: { tipo: 'booleano', predefinito: true, descrizione: 'false riempie anche le figure chiuse dentro l\'area' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, quello corrente, o quello consigliato per una superficie' }
  },
  aiuto: {
    breve: 'Riempie un\'area con una texture: piastrelle, parquet, mattoni, tegole, materiali in sezione, verde. Scala, angolo, punto di partenza, colore e fondo si scelgono.',
    passi: ['Scrivi il nome della texture, oppure scegli Menu per vederle tutte.', 'Fai clic dentro l\'area da riempire; continua con altre aree, poi Invio.'],
    opzioni: 'Scala, Angolo, Misura (vera o sulla carta), Partenza. Oggetti: si scelgono gli oggetti del contorno. Punti: si indicano i vertici. Isole: riempie o lascia vuote le figure chiuse che stanno dentro.',
    esempio: 'TX PARQUET-SPINA 2;1 Invio',
    attenzione: 'Con la misura vera una piastrella 60 x 60 resta 60 x 60 a ogni scala; sulla carta resta grande uguale sul foglio. Una texture troppo fitta si vede come tinta, e la riga di comando lo dice.'
  },
  esegui(ctx, { texture, dentro, oggetti, punti, isole, lucido, ...modi }) {
    const voce = texTrova(ctx.doc, texture), { aree, aperti } = disAree(ctx.doc, { dentro, oggetti, punti, isole });
    texMetti(ctx, voce);
    const dove = voce.genere === 'superficie' ? libSulLucido(ctx, lucido, LIB_SUPERFICI[voce.nome].lucido) : disSu(lucido), nuovi = aree.map(a => ({ ...texTratteggio(voce, a, { penna: TEX_PENNA, ...modi }), ...dove }));
    const creati = nuovi.map(o => ctx.t.aggiungi(o)), area = aree.reduce((s, a) => s + disAreaNetta(a), 0);
    return { creati, area, texture: voce.nome, messaggio: voce.titolo + ', ' + misura(area) + ' m²' + (aperti ? '. ' + conta(aperti, 'giro non chiuso lasciato', 'giri non chiusi lasciati') + ' fuori' : '') + texNota(ctx.doc, nuovi) };
  },
  *guida(ctx) {
    let voce = null, isole = true, modi = { scala: TEX_ULTIMI.scala, angolo: TEX_ULTIMI.angolo, misura: TEX_ULTIMI.misura, parte: TEX_ULTIMI.parte, partenza: TEX_ULTIMI.partenza, fondo: TEX_ULTIMI.fondo, colore: TEX_ULTIMI.colore, penna: TEX_ULTIMI.penna };
    while (!voce) {
      const r = yield chiedi.testo('Texture', { opzioni: ['Menu'], predefinito: TEX_ULTIMI.texture.replace(/^\w+:/, '') });
      if (r.opzione) { if (TEX_PAGINA.menu) TEX_PAGINA.menu(); return; }
      try { voce = texTrova(ctx.doc, r); } catch (e) { if (!e.utente) throw e; ctx.di(e.message); }
    }
    const fine = argomenti => { if (ctx.esegui({ texture: voce.chiave, ...texSenzaVuoti(modi), ...(isole ? {} : { isole }), ...argomenti })) { Object.assign(TEX_ULTIMI, { ...modi, texture: voce.chiave }); notizia('texture-modi'); } };
    // l'anteprima con i tratti, finché sono pochi; altrimenti il solo contorno
    const vesti = area => { const o = { ...texTratteggio(voce, area, modi), ...(voce.def ? { prova: voce.def } : {}) }; return [...disBordi(area), ...(voce.def && (texFitta(voce.def, o, ctx.doc.scala) || texFamiglie(voce.def).tratti / texScala(voce.def, o, ctx.doc.scala) ** 2 * disAreaNetta(o) > 3000) ? [] : [o])]; };
    if (ctx.selezione.quanti() && !ctx.selezione.elenco().every(id => (docOggetto(ctx.doc, id) || {}).tipo === 'tratteggio')) return fine({ oggetti: ctx.selezione.elenco() });
    for (;;) {
      const r = yield* disChiediAree(ctx, { altri: ['Oggetti', 'Punti', 'Scala', 'Angolo', 'Misura', 'Partenza'], isole, vesti });
      isole = r.isole;
      if (!r.opzione) return fine({ dentro: r.dentro });
      if (r.opzione === 'Oggetti') return fine({ oggetti: yield chiedi.selezione('Seleziona il contorno') });
      if (r.opzione === 'Scala') modi.scala = yield chiedi.numero('Scala della texture', { predefinito: modi.scala || 1, min: 0.0001 });
      else if (r.opzione === 'Angolo') modi.angolo = yield chiedi.angolo('Angolo', { predefinito: modi.angolo || 0 });
      else if (r.opzione === 'Misura') modi.misura = (yield chiedi.opzione('Misura', ['Vera', 'Carta'])).toLowerCase();
      else if (r.opzione === 'Partenza') { const p = yield chiedi.punto('Da dove parte il disegno', { opzioni: ['Origine', 'Angolo', 'Centro'] }); if (p.opzione) { modi.parte = p.opzione.toLowerCase(); modi.partenza = undefined; } else modi.partenza = p; }
      if (['Scala', 'Angolo', 'Misura', 'Partenza'].includes(r.opzione)) { Object.assign(TEX_ULTIMI, modi); notizia('texture-modi'); }
      if (r.opzione === 'Punti') {
        const punti = [yield chiedi.punto('Primo punto del contorno')];
        for (;;) {
          const p = yield chiedi.punto('Punto successivo del contorno', { da: punti[punti.length - 1], facoltativo: punti.length >= 3, anteprima: q => (punti.length > 1 ? vesti({ contorno: [...punti, q] }) : [{ tipo: 'linea', da: punti[0], a: q }]) });
          if (p === null) break;
          punti.push(p);
        }
        return fine({ punti });
      }
    }
  }
});

// ---------- CAMBIA TEXTURE ----------
comando({
  nome: 'cambiatexture', sigla: 'TXC', titolo: 'Cambia texture', gruppo: 'texture', icona: 'cambiatexture', ordine: 102, tavolozza: 'altri', elenco: false,
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'I tratteggi da cambiare', invito: 'Seleziona i tratteggi' },
    texture: { tipo: 'testo', facoltativo: true, descrizione: 'La texture nuova; se manca, cambia solo il resto' },
    ...TEX_PAR
  },
  aiuto: {
    breve: 'Mette un\'altra texture nei tratteggi scelti, o ne cambia scala, angolo, partenza, misura, colore e fondo. Il contorno resta quello.',
    passi: ['Seleziona i tratteggi e premi Invio.', 'Scrivi il nome della texture nuova, oppure scegli Scala, Angolo, Misura o Partenza.'],
    opzioni: 'Scala, Angolo, Misura, Partenza: cambiano senza toccare la texture. Menu: si sceglie guardando le anteprime.',
    esempio: 'TXC tutto Invio PARQUET-SPINA',
    attenzione: 'Fra gli oggetti scelti si cambiano solo i tratteggi. Con una texture nuova la scala torna quella della texture; angolo e partenza restano.'
  },
  esegui(ctx, { oggetti, texture, parte, ...modi }) {
    const doc = ctx.doc, scelti = oggetti.map(id => docOggetto(doc, id)).filter(o => o.tipo === 'tratteggio');
    if (!scelti.length) throw erroreUtente('Fra gli oggetti scelti non c\'è nessun tratteggio');
    if (texture === undefined && parte === undefined && !Object.values(modi).some(v => v !== undefined)) throw erroreUtente('Serve la texture nuova, oppure che cosa cambiare: scala, angolo, misura, partenza, colore, penna, fondo', 'argomento');
    const voce = texture === undefined ? null : texTrova(doc, texture), nuovi = [];
    if (voce) texMetti(ctx, voce);
    for (const o of scelti) {
      const prima = texModi(doc, o), sua = voce || (() => { try { return texTrova(doc, prima.chiave); } catch (e) { return null; } })();
      if (!sua) { if (modi.colore === undefined && modi.penna === undefined) continue; const soli = texStile(modi); ctx.t.cambia(o.id, soli); nuovi.push({ ...o, ...soli }); continue; }
      const era = voce && voce.chiave !== prima.chiave ? { angolo: prima.angolo } : { scala: prima.scala, angolo: prima.angolo, misura: prima.misura };
      const campi = { ...texCampi(sua, { ...era, ...texSenzaVuoti({ scala: modi.scala, angolo: modi.angolo, misura: modi.misura, fondo: modi.fondo }), partenza: modi.partenza || (parte ? texPartenza(o, parte) : undefined) }, o), ...texStile(modi) };
      if (sua.chiave === prima.chiave && o.specchiata) campi.specchiata = true;
      const diversi = Object.fromEntries(Object.entries(campi).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(o[k])));
      if (Object.keys(diversi).length) ctx.t.cambia(o.id, diversi);
      nuovi.push(texSenzaVuoti({ ...o, ...diversi }));
    }
    if (!nuovi.length) throw erroreUtente('Nulla da cambiare in quei tratteggi', 'vuoto');
    return { cambiati: nuovi.map(o => o.id), messaggio: conta(nuovi.length, 'tratteggio cambiato', 'tratteggi cambiati') + (voce ? ': ' + voce.titolo : '') + texNota(doc, nuovi) };
  },
  *guida(ctx) {
    const oggetti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona i tratteggi');
    for (let fatto = false; ;) {
      const r = yield chiedi.testo('Texture nuova' + (fatto ? ', oppure Invio per finire' : ''), { opzioni: ['Menu', 'Scala', 'Angolo', 'Misura', 'Partenza'], facoltativo: fatto });
      if (r === null) return;
      if (!r.opzione) return void ctx.esegui({ oggetti, texture: r });
      if (r.opzione === 'Menu') { if (TEX_PAGINA.menu) TEX_PAGINA.menu(); return; }
      let argomenti;
      if (r.opzione === 'Scala') argomenti = { scala: yield chiedi.numero('Scala della texture', { predefinito: 1, min: 0.0001 }) };
      else if (r.opzione === 'Angolo') argomenti = { angolo: yield chiedi.angolo('Angolo', { predefinito: 0 }) };
      else if (r.opzione === 'Misura') argomenti = { misura: (yield chiedi.opzione('Misura', ['Vera', 'Carta'])).toLowerCase() };
      else { const p = yield chiedi.punto('Da dove parte il disegno', { opzioni: ['Origine', 'Angolo', 'Centro'] }); argomenti = p.opzione ? { parte: p.opzione.toLowerCase() } : { partenza: p }; }
      if (ctx.esegui({ oggetti, ...argomenti })) fatto = true;
    }
  }
});

// ---------- CREA TEXTURE ----------
// texMisureLeggi('largo=0,30 fuga=0,003') -> { largo: 0.3, fuga: 0.003 }
function texMisureLeggi(testo, tipo) {
  const fuori = {}, note = TEX_MODELLI[tipo].misure;
  for (const pezzo of String(testo || '').split(/[\s;]+/).filter(Boolean)) {
    const [k, v] = pezzo.split('='), n = leggiNumero(v || '');
    if (!Object.hasOwn(note, k) || !Number.isFinite(n)) throw erroreUtente('Misure del modello: scrivi per esempio ' + Object.keys(note).slice(0, 2).map(x => x + '=' + String(note[x].predefinito).replace('.', ',')).join(' ') + '. Ci sono ' + Object.keys(note).join(', '), 'argomento');
    fuori[k] = n;
  }
  return fuori;
}
// texDaOggetti(doc, ids, da, a, misura) -> { largo, alto, sfalso, oggetti }: gli oggetti del disegno visti dall'angolo del modulo. Ciò che non è linea,
// spezzata, cerchio o arco entra come i suoi tratti; i testi restano fuori.
function texDaOggetti(doc, ids, da, a, misuraScelta = 'vera') {
  const r = rqDaPunti([da, a]), k = misuraScelta === 'carta' ? 1000 / doc.scala : 1, m = matComponi(matTrasla(-r.x1, -r.y1), matScala(k));
  if (!(r.x2 - r.x1 > 1e-6 && r.y2 - r.y1 > 1e-6)) throw erroreUtente('Il modulo ha bisogno di una larghezza e di un\'altezza: indica due angoli opposti', 'argomento');
  const oggetti = ids.map(id => docOggetto(doc, id)).filter(Boolean).flatMap(o => (TEX_TIPI.includes(o.tipo) ? [o] : oggettoPrimitive(doc, o).filter(x => x.p !== 'testo' && x.tipoLinea !== 'nessuna').map(x => (x.p === 'cerchio' ? { tipo: 'cerchio', centro: x.c, raggio: x.r } : x.p === 'arco' ? { tipo: 'arco', centro: x.c, raggio: x.r, da: x.da, a: x.a }
    : x.punti.length === 2 && !x.chiusa ? { tipo: 'linea', da: x.punti[0], a: x.punti[1] } : { tipo: 'polilinea', punti: x.punti, chiusa: !!x.chiusa, ...(x.archi ? { archi: x.archi } : {}) }))));
  if (!oggetti.length) throw erroreUtente('Fra gli oggetti scelti non c\'è nulla che possa stare in una texture', 'argomento');
  return { largo: (r.x2 - r.x1) * k, alto: (r.y2 - r.y1) * k, sfalso: 0, oggetti: oggetti.map(o => oggettoTrasformato(doc, o, m)) };
}
comando({
  nome: 'texturecrea', sigla: 'TXN', titolo: 'Crea texture', gruppo: 'texture', ordine: 103, tavolozza: 'altri',
  parametri: {
    nome: { tipo: 'testo', descrizione: 'Se è già nel disegno la rifà, e i tratteggi che la usano cambiano' },
    modello: { tipo: 'scelta', valori: Object.keys(TEX_MODELLI), facoltativo: true, descrizione: 'Un disegno pronto da rifare con altre misure' },
    misure: { tipo: 'testo', facoltativo: true, descrizione: 'Le misure del modello che cambiano, per esempio largo=0,30 alto=0,60 fuga=0,003' },
    copia: { tipo: 'testo', facoltativo: true, descrizione: 'In alternativa: la texture da duplicare' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'In alternativa: gli oggetti del modulo, con da e a' },
    da: { tipo: 'punto', facoltativo: true, descrizione: 'Con oggetti: un angolo del modulo che si ripete' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Con oggetti: l\'angolo opposto' },
    definizione: { tipo: 'testo', facoltativo: true, descrizione: 'Il modulo in JSON: {"largo":0.2,"alto":0.1,"sfalso":0.1,"oggetti":[{"tipo":"linea","da":[0,0],"a":[0.2,0]}]}; tipi linea, polilinea, cerchio, arco, punto' },
    misura: { tipo: 'scelta', valori: TEX_MISURE, facoltativo: true, descrizione: 'vera: misure in metri; carta: in millimetri stampati' },
    titolo: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome da leggere' },
    categoria: { tipo: 'scelta', valori: TEX_CATEGORIE.map(c => c[0]), facoltativo: true, descrizione: 'Dove sta nel menu' },
    togli: { tipo: 'booleano', facoltativo: true, descrizione: 'true la toglie dal disegno, se nessun tratteggio la usa' }
  },
  aiuto: {
    breve: 'Crea nel disegno una texture nuova: da un modello con le tue misure, da una pronta, o da oggetti già disegnati.',
    passi: ['Seleziona gli oggetti che fanno il modulo e premi Invio.', 'Indica due angoli opposti del modulo che si ripete.', 'Scrivi il nome.'],
    opzioni: 'Modello: piastrelle, listoni, spina di pesce e altri, con le misure che vuoi. Copia: parte da una texture che c\'è già. Per disegnare il modulo a mano c\'è l\'editor, TXE.',
    esempio: 'TXN Modello piastrelle largo=0,30 alto=0,60 fuga=0,003 GRES-30X60',
    attenzione: 'La texture nasce nel disegno. Per averla negli altri si tiene fra le personali, con TXP Salva.'
  },
  esegui(ctx, { nome, modello, misure, copia: da_, oggetti, da, a, definizione, misura: come, titolo, categoria, togli }) {
    const doc = ctx.doc, n = texChiave(nome), sue = doc.texture || {}, prima = texDi(doc, n);
    if (!n) throw erroreUtente('Il nome della texture è vuoto: servono lettere o cifre', 'argomento');
    if (togli) {
      if (!prima) throw erroreUtente('Nel disegno non c\'è la texture ' + n, 'argomento');
      if (texUsate(doc.oggetti, Object.values(doc.blocchi)).includes(n)) throw erroreUtente(prima.titolo + ' è usata nel disegno: prima cambia i tratteggi che la usano, con TXC');
      const { [n]: via, ...resto } = sue; texScrivi(ctx, resto);
      return { texture: n, messaggio: prima.titolo + ' tolta dal disegno' };
    }
    if ([modello, da_, oggetti, definizione].filter(v => v !== undefined).length !== 1) throw erroreUtente('Serve da dove partire: un modello, una texture da copiare, degli oggetti con da e a, oppure una definizione', 'argomento');
    let base;
    if (modello) base = { misura: come || (['diagonali', 'sparsi'].includes(modello) ? 'carta' : 'vera'), ...texDaModello({ tipo: modello, ...texMisureLeggi(misure, modello) }) };
    else if (da_ !== undefined) { const v = texTrova(doc, da_); if (v.genere !== 'texture') throw erroreUtente(v.titolo + ' non ha un modulo da copiare: parti da un modello', 'argomento'); base = copia(v.def); if (come && come !== base.misura) base = texConMisura(base, come); }
    else if (oggetti) { if (!da || !a) throw erroreUtente('Con gli oggetti servono i due angoli del modulo, da e a', 'argomento'); base = { misura: come || 'vera', ...texDaOggetti(doc, oggetti, da, a, come) }; }
    else { try { base = JSON.parse(definizione); } catch (e) { base = null; } if (!base || typeof base !== 'object' || Array.isArray(base)) throw erroreUtente('"definizione": serve un oggetto JSON scritto come testo', 'argomento'); base = { misura: 'vera', ...base, ...(come ? { misura: come } : {}) }; }
    const { origine, ...resto } = base;
    let def;
    try { def = texControlla({ ...resto, nome: n, titolo: titolo || (da_ === undefined && base.titolo) || (prima && prima.titolo) || nome.trim(), categoria: categoria || base.categoria || (prima && prima.categoria) || (base.misura === 'carta' ? 'materiali' : 'pavimenti'), ...(definizione !== undefined && origine ? { origine } : {}) }); }
    catch (e) { throw erroreUtente('La texture non va: ' + e.message.replace(/^texture [^:]*: /, ''), 'argomento'); }
    texScrivi(ctx, { ...sue, [n]: def });
    const usi = prima ? doc.oggetti.filter(o => o.tipo === 'tratteggio' && o.texture === n).length : 0;
    return { texture: n, messaggio: def.titolo + (prima ? ' rifatta' : ' creata') + ', modulo ' + texModuloTesto(def) + (usi ? '. ' + conta(usi, 'tratteggio aggiornato', 'tratteggi aggiornati') : '') };
  },
  *guida(ctx) {
    let come;
    if (!ctx.selezione.quanti()) {
      const r = yield chiedi.selezione('Seleziona gli oggetti del modulo', { opzioni: ['Modello', 'Copia'] });
      if (r.opzione === 'Modello') { const modello = (yield chiedi.opzione('Modello', Object.keys(TEX_MODELLI))).toLowerCase(), note = TEX_MODELLI[modello].misure, scritte = []; for (const [k, c] of Object.entries(note)) { const v = yield chiedi.numero(c.titolo, { predefinito: c.predefinito }); scritte.push(k + '=' + v); } come = { modello, misure: scritte.join(' ').replace(/\./g, ',') }; }
      else if (r.opzione === 'Copia') come = { copia: yield chiedi.testo('Texture da copiare') };
      else come = { oggetti: r };
    } else come = { oggetti: ctx.selezione.elenco() };
    if (come.oggetti) { come.da = yield chiedi.punto('Primo angolo del modulo'); come.a = yield chiedi.punto('Angolo opposto', { da: come.da, anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: rqAngoli(rqDaPunti([come.da, p])) }] }); }
    ctx.esegui({ ...come, nome: yield chiedi.testo('Nome della texture') });
  }
});
// texConMisura(definizione, 'carta') -> la stessa, detta nell'altra misura: a 1:100 si vede uguale
function texConMisura(def, come) {
  if (come === def.misura) return def;
  const k = come === 'carta' ? 10 : 0.1, m = matScala(k);
  const { modello, ...resto } = def, lungo = c => !c.uno && !c.parte && !c.gradi;
  return { ...resto, misura: come, largo: def.largo * k, alto: def.alto * k, sfalso: (def.sfalso || 0) * k, ...(def.righe ? { righe: def.righe.map(([a, x, y, dx, dy, t]) => [a, x * k, y * k, dx * k, dy * k, t.map(v => v * k)]) } : { oggetti: def.oggetti.map(o => oggettoTrasformato(null, o, m)) }),
    ...(modello && Object.hasOwn(TEX_MODELLI, modello.tipo) ? { modello: Object.fromEntries(Object.entries(modello).map(([c, v]) => [c, c !== 'tipo' && TEX_MODELLI[modello.tipo].misure[c] && lungo(TEX_MODELLI[modello.tipo].misure[c]) ? v * k : v])) } : {}) };
}

// ---------- AGGIORNA TEXTURE ----------
comando({
  nome: 'aggiornatexture', sigla: 'TXA', titolo: 'Aggiorna le texture', gruppo: 'texture', ordine: 105, tavolozza: 'altri', subito: true, elenco: false,
  parametri: { texture: { tipo: 'testo', facoltativo: true, descrizione: 'Una texture sola del disegno; se manca, tutte quelle cambiate nella libreria' } },
  aiuto: {
    breve: 'Rifà le texture del disegno che nella libreria sono cambiate: tutti i tratteggi che le usano prendono il disegno nuovo.',
    passi: ['Scrivi TXA e Invio.'],
    esempio: 'TXA Invio',
    attenzione: 'I disegni non cambiano da soli. Una texture mai tenuta fra le personali non si tocca.'
  },
  esegui(ctx, { texture }) {
    const doc = ctx.doc, sue = doc.texture || {}, n = texture && (Object.hasOwn(sue, texture) ? texture : texChiave(texture));
    if (texture && !Object.hasOwn(sue, n)) throw erroreUtente('La texture ' + texture + ' non è nel disegno', 'argomento');
    texPersonaliLeggi();
    const nuove = Object.fromEntries((n ? [n] : Object.keys(sue)).map(k => [k, texAggiornabile(sue[k])]).filter(([, d]) => d)), nomi = Object.keys(nuove);
    if (nomi.length) texScrivi(ctx, { ...sue, ...Object.fromEntries(nomi.map(k => [k, { ...copia(nuove[k]), nome: k }])) });
    return { texture: nomi, messaggio: nomi.length ? conta(nomi.length, 'texture aggiornata', 'texture aggiornate') + ': ' + nomi.map(k => nuove[k].titolo).join(', ') : 'Le texture del disegno sono già aggiornate' };
  }
});

// ---------- TEXTURE PERSONALI ----------
comando({
  nome: 'texturepersonali', sigla: 'TXP', titolo: 'Texture personali', gruppo: 'texture', ordine: 106, tavolozza: 'altri', solaLettura: true,
  parametri: {
    azione: { tipo: 'scelta', valori: ['elenco', 'salva', 'togli', 'esporta', 'importa'], predefinito: 'elenco', descrizione: 'elenco: tutte quelle che si possono usare; salva: ne tiene una del disegno fra le personali; togli: la toglie; esporta: scrive un file; importa: ne legge uno, anche .pat' },
    texture: { tipo: 'testo', facoltativo: true, descrizione: 'La texture da salvare, togliere o esportare; con elenco, una parola da cercare' },
    formato: { tipo: 'scelta', valori: ['json', 'pat'], predefinito: 'json', descrizione: 'Con esporta: json tiene tutto; pat è il file dei motivi di AutoCAD, solo per texture di tratti dritti' },
    contenuto: { tipo: 'testo', facoltativo: true, descrizione: 'Con importa: il testo del file. Se manca, l\'app lo chiede' }
  },
  aiuto: {
    breve: 'Le tue texture, pronte in tutti i disegni: si salvano, si tolgono, si esportano e si importano, anche dai file .pat.',
    passi: ['Scrivi TXP, scegli Salva e scrivi il nome di una texture del disegno.', 'In un altro disegno la trovi nel menu delle texture, fra le Personali.', 'Con Esporta scarichi il file, con Importa lo leggi altrove.'],
    opzioni: 'Elenco, Salva, Togli, Esporta, Importa. Esporta chiede il formato: json per {{NOME}}, pat per AutoCAD.',
    esempio: 'TXP Salva GRES-30X60',
    attenzione: 'Salvare di nuovo con lo stesso nome sostituisce; i disegni che la usano cambiano solo con TXA. In un .pat le unità non sono scritte: si leggono come millimetri sulla carta, o pollici se i numeri sono molto piccoli. La copia di sicurezza e la sincronizzazione portano anche queste.'
  },
  esegui(ctx, { azione, texture, formato, contenuto }) {
    if (ctx.fonte === 'assistente' && azione !== 'elenco' && azione !== 'esporta') throw erroreUtente('Le texture personali le cambia solo chi disegna: ' + azione + ' si fa dalla riga di comando con TXP');
    texPersonaliLeggi();
    const sue = TEX_PERSONALI.voci, trova = () => { const n = [texture, texChiave(texture || '')].find(k => k && Object.hasOwn(sue, k)); if (!n) throw erroreUtente(texture ? 'Fra le texture personali non c\'è ' + texture : 'Serve il nome della texture', 'argomento'); return n; };
    if (azione === 'salva') {
      const v = texture ? texTrova(ctx.doc, texture) : null;
      if (!v || v.genere !== 'texture') throw erroreUtente(v ? v.titolo + ' è già in tutti i disegni' : 'Serve il nome di una texture del disegno', 'argomento');
      if (Object.hasOwn(TEX_PRONTE, v.nome)) { if (texUguali(v.def, texPronta(v.nome))) throw erroreUtente(v.titolo + ' è già una texture pronta, c\'è in tutti i disegni'); throw erroreUtente(v.nome + ' è il nome di una texture pronta: duplicala con un altro nome (TXN Copia) e salva quella'); }
      texPersonaliScrivi({ ...sue, [v.nome]: texPropria(v.def) });
      return { texture: v.nome, messaggio: v.titolo + ' è fra le texture personali' };
    }
    if (azione === 'togli') { const n = trova(), { [n]: via, ...resto } = sue; texPersonaliScrivi(resto); return { texture: n, messaggio: via.titolo + ' tolta dalle texture personali. I disegni che la usano restano com\'erano' }; }
    if (azione === 'esporta') {
      const scelte = texture ? [texTrova(ctx.doc, texture)].map(v => { if (!v.def) throw erroreUtente(v.titolo + ' non è una texture con un modulo: non si esporta', 'argomento'); return v.def; }) : Object.values(sue);
      if (!scelte.length) throw erroreUtente('Non ci sono texture personali da esportare', 'vuoto');
      const nome = texture ? scelte[0].nome.toLowerCase() : 'texture-personali', pat = formato === 'pat' ? texPatScrivi(scelte) : null;
      if (pat && pat.saltate.length === scelte.length) throw erroreUtente(pat.saltate.join(', ') + ': ha curve o tratti che non si ripetono, e un .pat tiene solo famiglie di rette. Esporta in json', 'argomento');
      const file = { nome: nome + (pat ? '.pat' : '.json'), contenuto: pat ? pat.testo : texFileScrivi(scelte) };
      if (TEX_PAGINA.scarica && ctx.fonte !== 'assistente') TEX_PAGINA.scarica(file.nome, file.contenuto);
      return { file, messaggio: conta(scelte.length - (pat ? pat.saltate.length : 0), 'texture esportata', 'texture esportate') + ' in ' + file.nome + (pat && pat.saltate.length ? '. Lasciate fuori perché hanno curve: ' + pat.saltate.join(', ') : '') };
    }
    if (azione === 'importa') {
      if (!contenuto) { if (!TEX_PAGINA.scegli || ctx.fonte === 'assistente') throw erroreUtente('Serve il contenuto del file', 'argomento'); TEX_PAGINA.scegli(); return { messaggio: 'Scegli il file delle texture: .json o .pat' }; }
      const { texture: lette, scartate } = texFileLeggi(contenuto);
      if (!lette.length) throw erroreUtente('Nel file non c\'è nessuna texture che si possa usare' + (scartate.length ? ': ' + scartate.slice(0, 4).join('; ') : ''), 'vuoto');
      const rifatte = lette.filter(d => Object.hasOwn(sue, d.nome)).length;
      texPersonaliScrivi({ ...sue, ...Object.fromEntries(lette.map(d => [d.nome, texPropria(d)])) });
      return { texture: lette.map(d => d.nome), scartate, messaggio: conta(lette.length, 'texture importata', 'texture importate') + (rifatte ? ', ' + rifatte + ' al posto di quelle di prima' : '') + (scartate.length ? '. Lasciate fuori: ' + scartate.slice(0, 4).join('; ') + (scartate.length > 4 ? ' e altre ' + (scartate.length - 4) : '') : '') };
    }
    const cerca = libChiave(texture || ''), voci = texVociPronte(ctx.doc).filter(v => !cerca || (libChiave(v.titolo) + ' ' + v.nome.toUpperCase() + ' ' + v.categoria.toUpperCase()).includes(cerca));
    return { texture: voci.map(({ nome, titolo, categoria, misura: come, propria, nelDisegno }) => ({ nome, titolo, categoria, misura: come, ...(propria ? { propria } : {}), ...(nelDisegno ? { nelDisegno } : {}) })), messaggio: conta(voci.length, 'texture', 'texture') + ', ' + conta(Object.keys(sue).length, 'personale', 'personali') };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Che cosa fare', ['Elenco', 'Salva', 'Togli', 'Esporta', 'Importa'], { predefinito: 'Elenco' })).toLowerCase();
    const texture = ['salva', 'togli'].includes(azione) ? yield chiedi.testo('Nome della texture') : azione === 'esporta' ? yield chiedi.testo('Nome della texture, Invio per tutte le personali', { facoltativo: true }) : null;
    const formato = azione === 'esporta' ? (yield chiedi.opzione('Formato', ['json', 'pat'], { predefinito: 'json' })) : null;
    ctx.esegui({ azione, ...(texture ? { texture } : {}), ...(formato ? { formato } : {}) });
  }
});
