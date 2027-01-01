// COMANDI DELLE TAVOLE: tavola, finestre, che cosa mostrano, cartiglio e dati. Non toccano la pagina: si provano con node.
// La parte a schermo è in 65-tavole-schermo.js. Le misure del foglio sono in millimetri, dall'angolo in basso a sinistra.

const TAV_PAR = {
  tavola: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome o l\'id della tavola; se manca, quella aperta, oppure l\'unica che c\'è' },
  finestra: { tipo: 'testo', facoltativo: true, descrizione: 'La finestra: id (f1), numero d\'ordine o nome; se manca, quella scelta, oppure l\'unica che c\'è' }
};
// tavDi(ctx, nome) e tavFinestraDi(ctx, tavola, nome): quella chiesta, o quella che si ha davanti; altrimenti un errore che dice che cosa fare
function tavDi(ctx, chi) {
  const t = chi ? tavTrova(ctx.doc, chi) : tavTrova(ctx.doc, ctx.lavoro.tavola) || (ctx.doc.tavole.length === 1 ? ctx.doc.tavole[0] : null);
  if (t) return t;
  throw erroreUtente(chi ? 'La tavola ' + chi + ' non esiste' : ctx.doc.tavole.length ? 'Quale tavola? Aprila, oppure scrivine il nome' : 'Il disegno non ha tavole: creane una con TV', 'argomento');
}
function tavFinestraDi(ctx, t, chi) {
  const qui = ctx.lavoro.tavola === t.id ? ctx.lavoro.finestra || ctx.lavoro.scelta : null;
  const f = chi ? tavFinestra(t, chi) : tavFinestra(t, qui) || (t.finestre.length === 1 ? t.finestre[0] : null);
  if (f) return f;
  throw erroreUtente(chi ? 'Nella tavola ' + t.nome + ' la finestra ' + chi + ' non c\'è' : t.finestre.length ? 'Quale finestra? Sceglila sul foglio, oppure scrivine il numero' : 'La tavola ' + t.nome + ' non ha finestre: creane una con FT', 'argomento');
}
// tavScrivi(ctx, tavola, id, campi): cambia una finestra della tavola
const tavScrivi = (ctx, t, id, campi) => ctx.t.tavola.cambia(t.id, { finestre: t.finestre.map(f => (f.id === id ? { ...f, ...campi } : f)) });
const tavGiuste = campi => Object.fromEntries(Object.entries(campi).filter(([, v]) => v !== undefined));
const tavPiane = f => 'finestra ' + tavNumero(f.largo) + ' x ' + tavNumero(f.alto) + ' mm, scala 1:' + tavNumero(f.scala);
// i nomi di lucidi scritti in fila, separati da virgole -> i loro id
function tavLucidi(doc, testo) {
  return String(testo || '').split(',').map(s => s.trim()).filter(Boolean).map(n => { const l = docLucido(doc, n); if (!l) throw erroreUtente('Il lucido ' + n + ' non esiste', 'argomento'); return l.id; });
}
const tavTogliUno = (t, nome) => { const e = { ...t }; delete e[nome]; return e; };

// ---------- TAVOLA ----------
comando({
  nome: 'tavola', sigla: 'TV', titolo: 'Tavola', gruppo: 'tavole', icona: 'tavola', ordine: 10,
  parametri: {
    azione: { tipo: 'scelta', valori: ['nuova', 'cambia', 'duplica', 'sposta', 'elimina'], predefinito: 'nuova', descrizione: 'nuova: crea una tavola; cambia: formato, orientamento, disposizione, margini, nome; duplica: ne fa una copia; sposta: le dà un altro posto nell\'ordine; elimina: la toglie' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Con nuova, il nome da darle; con le altre azioni, quale tavola: se manca, quella aperta' },
    nuovo: { tipo: 'testo', facoltativo: true, descrizione: 'Con cambia e duplica: il nuovo nome' },
    formato: { tipo: 'scelta', valori: Object.keys(FOGLI), facoltativo: true, descrizione: 'Il formato del foglio; per una tavola nuova, se manca, A3' },
    orientamento: { tipo: 'scelta', valori: ['orizzontale', 'verticale'], facoltativo: true, descrizione: 'Come è girato il foglio; per una tavola nuova, se manca, orizzontale' },
    scala: { tipo: 'numero', min: 0.1, facoltativo: true, descrizione: 'Il denominatore della scala delle finestre: 100 per 1:100. Con nuova, se manca, la scala del disegno' },
    disposizione: { tipo: 'scelta', valori: Object.keys(TAV_DISPOSIZIONI), facoltativo: true, descrizione: 'Come si divide il foglio: ' + Object.entries(TAV_DISPOSIZIONI).map(([k, d]) => k + ' (' + d.titolo.toLowerCase() + ')').join(', ') + '. Le misure si calcolano dal foglio' },
    cartiglio: { tipo: 'testo', facoltativo: true, descrizione: 'Il cartiglio: ' + Object.keys(TAV_CARTIGLI).join(', ') + ', uno salvato, oppure nessuno. Con nuova, se manca, quello adatto al formato' },
    margini: { tipo: 'testo', facoltativo: true, descrizione: 'I margini in millimetri: sinistra, destra, sopra, sotto. Per esempio 20 10 10 10' },
    posto: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Con sposta: il posto nell\'ordine, da 1' }
  },
  aiuto: {
    breve: 'Crea una tavola, cioè un foglio con le sue finestre sul disegno e il cartiglio, oppure cambia quelle che ci sono.',
    passi: ['Scegli Nuova, Cambia, Duplica, Sposta o Elimina.', 'Per una tavola nuova scrivi il nome, poi scegli formato e disposizione delle finestre.', 'Fai doppio clic in una finestra per disegnarci dentro.'],
    opzioni: 'Disposizioni: una finestra, due affiancate, due sovrapposte, una grande e due dettagli, quattro uguali, pianta con prospetti e sezione.',
    esempio: 'TV N Pianta',
    attenzione: 'Se cambi formato, orientamento, cartiglio o disposizione, le finestre prendono il posto nuovo e tengono scala e inquadratura. Quelle spostate a mano restano dove sono, finché non scegli una disposizione.'
  },
  esegui(ctx, { azione, nome, nuovo, formato, orientamento, scala, disposizione, cartiglio, margini, posto }) {
    const doc = ctx.doc, detto = nome && nome.trim();
    const scelto = chi => {   // il cartiglio per nome; uno salvato sul dispositivo entra nel disegno, così il disegno se lo porta dietro
      if (/^(nessuno|no)$/i.test(chi.trim())) return null;
      const c = tavCartiglio(doc, chi);
      if (!c) throw erroreUtente('Il cartiglio ' + chi + ' non esiste. Ci sono: ' + tavCartigli(doc).map(v => v.nome).join(', '), 'argomento');
      if (!c.fisso && !(doc.cartigli || []).some(v => v.nome === c.nome)) ctx.t.op({ su: 'doc', fa: 'cambia', campi: { cartigli: [...(doc.cartigli || []), copia(c)] } });
      return c.nome;
    };
    const bordi = testo => { const n = testo.split(/[\s;]+/).filter(Boolean).map(leggiMisura); if (n.length !== 4 || n.some(x => !(x >= 0))) throw erroreUtente('Margini: servono quattro misure in millimetri, per esempio 20 10 10 10', 'argomento'); return { sx: n[0], dx: n[1], sopra: n[2], sotto: n[3] }; };
    if (azione === 'nuova') {
      if (detto && tavTrova(doc, detto)) throw erroreUtente('C\'è già una tavola ' + detto, 'argomento');
      const base = tavControlla({ id: '', nome: '', formato: formato || 'A3', orientamento: orientamento || 'orizzontale', scala: scala || doc.scala, margini: margini ? bordi(margini) : TAV_MARGINI, cartiglio: null, finestre: [] });
      base.cartiglio = cartiglio ? scelto(cartiglio) : tavConsigliato(base.formato);
      const { id: via, nome: senza, ...pronta } = { ...base, ...tavComponi(doc, base, disposizione || 'intera') };
      const id = ctx.t.tavola.aggiungi({ ...pronta, ...(detto ? { nome: detto } : {}) }), t = doc.tavole.find(v => v.id === id);
      return { tavola: id, messaggio: 'Tavola ' + t.nome + ' creata: ' + t.formato + ' ' + t.orientamento + ', ' + conta(t.finestre.length, 'finestra', 'finestre') + ' in scala 1:' + tavNumero(t.scala) };
    }
    const t = tavDi(ctx, detto);
    if (azione === 'elimina') { ctx.t.tavola.togli(t.id); if (!ctx.proposta) tavAllinea(ctx.lavoro); return { messaggio: 'Tavola ' + t.nome + ' eliminata' }; }
    const libero = n => { const altra = tavTrova(doc, n); if (altra && altra.id !== t.id) throw erroreUtente('C\'è già una tavola ' + n, 'argomento'); return n; };
    if (azione === 'duplica') {
      const { id: via, ...resto } = copia(t);
      let n = nuovo && nuovo.trim() ? libero(nuovo.trim()) : '', k = 2;
      if (!n) { n = t.nome + ' copia'; while (tavTrova(doc, n)) n = t.nome + ' copia ' + k++; }
      const id = ctx.t.tavola.aggiungi({ ...resto, nome: n });
      return { tavola: id, messaggio: 'Tavola ' + n + ' creata come copia di ' + t.nome };
    }
    if (azione === 'sposta') {
      if (!posto) throw erroreUtente('A che posto va la tavola? Scrivi un numero da 1 a ' + doc.tavole.length, 'argomento');
      const a = Math.min(doc.tavole.length, Math.round(posto)) - 1;
      if (doc.tavole.findIndex(v => v.id === t.id) === a) throw erroreUtente('La tavola ' + t.nome + ' è già a quel posto', 'vuoto');
      ctx.t.tavola.sposta(t.id, a);
      return { tavola: t.id, messaggio: 'Tavola ' + t.nome + ' al posto ' + (a + 1) };
    }
    const campi = tavGiuste({ nome: nuovo && nuovo.trim() ? libero(nuovo.trim()) : undefined, formato, orientamento, scala, margini: margini ? bordi(margini) : undefined, cartiglio: cartiglio ? scelto(cartiglio) : undefined });
    if (!Object.keys(campi).length && !disposizione) throw erroreUtente('Che cosa cambia nella tavola ' + t.nome + '? Nome, formato, orientamento, scala, disposizione, cartiglio o margini', 'argomento');
    const dopo = { ...t, ...campi }, rifa = disposizione || (t.disposizione && ['formato', 'orientamento', 'margini', 'cartiglio'].some(k => k in campi) ? t.disposizione : null);
    if (rifa) Object.assign(campi, tavComponi(doc, tavControlla(dopo), rifa));
    if (scala) campi.finestre = (campi.finestre || t.finestre).map(f => (f.bloccata ? f : { ...f, scala }));
    if (disposizione && !('riquadro' in campi)) campi.riquadro = true;
    ctx.t.tavola.cambia(t.id, campi);
    return { tavola: t.id, messaggio: 'Tavola ' + dopo.nome + ': ' + dopo.formato + ' ' + dopo.orientamento + ', ' + conta((campi.finestre || t.finestre).length, 'finestra', 'finestre') };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Azione', ['Nuova', 'Cambia', 'Duplica', 'Sposta', 'Elimina'], { predefinito: 'Nuova' })).toLowerCase(), dove = tavTrova(ctx.doc, ctx.lavoro.tavola);
    const nome = yield chiedi.testo('Nome della tavola', azione === 'nuova' ? { facoltativo: true } : dove ? { predefinito: dove.nome } : {});
    if (azione === 'elimina') return void ctx.esegui({ azione, nome });
    if (azione === 'duplica') { const nuovo = yield chiedi.testo('Nome della copia', { facoltativo: true }); return void ctx.esegui({ azione, nome, nuovo: nuovo || undefined }); }
    if (azione === 'sposta') return void ctx.esegui({ azione, nome, posto: yield chiedi.numero('Nuovo posto, da 1', { min: 1 }) });
    const t = azione === 'cambia' ? tavTrova(ctx.doc, nome) : null;
    if (azione === 'cambia' && !t) throw erroreUtente('La tavola ' + nome + ' non esiste');
    const formato = yield chiedi.opzione('Formato', Object.keys(FOGLI), { predefinito: t ? t.formato : 'A3' });
    const maiuscola = s => s[0].toUpperCase() + s.slice(1), orientamento = (yield chiedi.opzione('Orientamento', ['Orizzontale', 'Verticale'], { predefinito: maiuscola(t ? t.orientamento : 'orizzontale') })).toLowerCase();
    const disposizione = (yield chiedi.opzione('Disposizione', Object.keys(TAV_DISPOSIZIONI).map(maiuscola), t && !t.disposizione ? { facoltativo: true } : { predefinito: maiuscola(t ? t.disposizione : 'intera') }));
    ctx.esegui({ azione, nome: nome || undefined, formato, orientamento, ...(disposizione ? { disposizione: disposizione.toLowerCase() } : {}) });
  }
});

// ---------- FINESTRA DI UNA TAVOLA ----------
comando({
  nome: 'finestratavola', sigla: 'FT', alias: ['MVIEW', 'VPORT'], titolo: 'Finestra della tavola', gruppo: 'tavole', icona: 'finestra-tavola', ordine: 20,
  parametri: {
    azione: { tipo: 'scelta', valori: ['nuova', 'cambia', 'adatta', 'duplica', 'elimina'], predefinito: 'cambia', descrizione: 'nuova: crea una finestra; cambia: posto, misure, scala, inquadratura, rotazione, bordo, blocco, sottofondi, nome; adatta: prende la scala tonda più grande che fa stare tutto; duplica; elimina' },
    tavola: TAV_PAR.tavola, finestra: TAV_PAR.finestra,
    x: { tipo: 'numero', facoltativo: true, descrizione: 'Il lato sinistro, in millimetri dal bordo sinistro del foglio' },
    y: { tipo: 'numero', facoltativo: true, descrizione: 'Il lato basso, in millimetri dal bordo basso del foglio' },
    largo: { tipo: 'numero', min: TAV_MINIMA, facoltativo: true, descrizione: 'La larghezza, in millimetri' },
    alto: { tipo: 'numero', min: TAV_MINIMA, facoltativo: true, descrizione: 'L\'altezza, in millimetri' },
    scala: { tipo: 'numero', min: 0.1, facoltativo: true, descrizione: 'Il denominatore della scala: 50 per 1:50' },
    centro: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto del disegno, in metri, che sta al centro della finestra' },
    angolo: { tipo: 'angolo', facoltativo: true, descrizione: 'Di quanto gira il disegno nella finestra' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome della finestra' },
    bordo: { tipo: 'booleano', facoltativo: true, descrizione: 'true disegna il bordo' },
    bloccata: { tipo: 'booleano', facoltativo: true, descrizione: 'true blocca scala, inquadratura e rotazione' },
    sottofondi: { tipo: 'booleano', facoltativo: true, descrizione: 'true mostra e stampa i sottofondi in questa finestra' }
  },
  aiuto: {
    breve: 'Crea una finestra sul foglio, da cui si vede una parte del disegno in scala, oppure cambia quella scelta.',
    passi: ['Apri una tavola.', 'Con Nuova indica due angoli sul foglio. Con le altre opzioni scegli prima la finestra con un clic.', 'Doppio clic dentro la finestra per disegnare; doppio clic fuori, oppure Esc, per tornare sul foglio.'],
    opzioni: 'Scala: il denominatore, 50 per 1:50. Adatta: la scala tonda più grande che fa stare tutto il disegno. Sposta e Copia: due punti sul foglio. Ruota: gira il disegno nella finestra. Bordo, Blocca, Sottofondi: si accendono e si spengono.',
    esempio: 'FT Scala 50',
    attenzione: 'Con l\'inquadratura bloccata scala, centro e rotazione non cambiano, nemmeno trascinando il disegno: prima si sblocca. Eliminare una finestra non tocca il disegno.'
  },
  esegui(ctx, { azione, tavola, finestra, ...scelte }) {
    const doc = ctx.doc, t = tavDi(ctx, tavola), dati = tavGiuste(scelte), allinea = () => { if (!ctx.proposta) tavAllinea(ctx.lavoro); };
    if (azione === 'nuova') {
      const u = tavUtile(t), id = 'f' + t.prossima, scala = dati.scala || t.scala, tutto = docIngombro(doc);
      const f = tavFinestraControlla({ x: u.x1 + TAV_ARIA, y: u.y1 + TAV_ARIA, largo: (u.x2 - u.x1) / 3, alto: (u.y2 - u.y1) / 3, ...dati, scala, id });
      if (!f.centro) f.centro = rqEVuoto(tutto) ? [f.largo * scala / 2000, f.alto * scala / 2000] : rqCentro(tutto);
      ctx.t.tavola.cambia(t.id, { finestre: [...t.finestre, f], prossima: t.prossima + 1, disposizione: null });
      if (!ctx.proposta && ctx.lavoro.tavola === t.id && !ctx.lavoro.finestra) tavScegli(ctx.lavoro, id);
      return { tavola: t.id, finestra: id, messaggio: 'Creata una ' + tavPiane(f) };
    }
    const f = tavFinestraDi(ctx, t, finestra), nome = tavNomeFinestra(t, f);
    if (azione === 'elimina') { ctx.t.tavola.cambia(t.id, { finestre: t.finestre.filter(v => v.id !== f.id), disposizione: null }); allinea(); return { tavola: t.id, messaggio: nome + ' eliminata' }; }
    if (azione === 'duplica') {
      const id = 'f' + t.prossima, foglio = tavFoglio(t);
      ctx.t.tavola.cambia(t.id, { finestre: [...t.finestre, { ...copia(f), x: Math.min(f.x + 10, foglio.largo - 10), y: Math.max(f.y - 10, 10 - f.alto), ...dati, id, nome: dati.nome || '' }], prossima: t.prossima + 1, disposizione: null });
      if (!ctx.proposta && ctx.lavoro.tavola === t.id && !ctx.lavoro.finestra) tavScegli(ctx.lavoro, id);
      return { tavola: t.id, finestra: id, messaggio: nome + ' duplicata' };
    }
    const bloccata = f.bloccata && dati.bloccata !== false;
    if (bloccata && (azione === 'adatta' || ['scala', 'centro', 'angolo'].some(k => k in dati))) throw erroreUtente(nome + ' ha l\'inquadratura bloccata: prima sbloccala', 'bloccato');
    if (azione === 'adatta') {
      const giusta = tavAdatta(doc, { ...f, ...dati });
      if (!giusta) throw erroreUtente('La finestra non ha niente da inquadrare', 'vuoto');
      Object.assign(dati, giusta);
    }
    if (!Object.keys(dati).length) throw erroreUtente('Che cosa cambia nella finestra? Per esempio la scala, il centro, il bordo', 'argomento');
    // la prima volta che si tocca, una finestra che seguiva il centro del disegno si ferma dov'è
    if (!f.centro && !dati.centro) dati.centro = tavCentro(doc, f);
    const mossa = ['x', 'y', 'largo', 'alto'].some(k => k in dati);
    ctx.t.tavola.cambia(t.id, { finestre: t.finestre.map(v => (v.id === f.id ? { ...v, ...dati } : v)), ...(mossa ? { disposizione: null } : {}) });
    allinea();
    const dopo = { ...f, ...dati };
    return { tavola: t.id, finestra: f.id, scala: dopo.scala, messaggio: nome + ': ' + ('angolo' in dati ? 'girata di ' + gradi(dopo.angolo) : 'bordo' in dati ? (dopo.bordo ? 'con il bordo' : 'senza bordo') : 'bloccata' in dati ? 'inquadratura ' + (dopo.bloccata ? 'bloccata' : 'libera')
      : 'sottofondi' in dati ? (dopo.sottofondi ? 'con' : 'senza') + ' i sottofondi' : tavNumero(dopo.largo) + ' x ' + tavNumero(dopo.alto) + ' mm, scala 1:' + tavNumero(dopo.scala)) };
  },
  *guida(ctx) {
    const l = ctx.lavoro, t = tavAperta(l);
    if (!t) throw erroreUtente('Apri prima una tavola, dalle linguette sotto il disegno');
    const si = (k, titolo) => { const f = tavFinestraDi(ctx, t); ctx.esegui({ azione: 'cambia', [k]: !f[k] }); };
    const cosa = (yield chiedi.opzione('Che cosa', ['Nuova', 'Scala', 'Adatta', 'Sposta', 'Copia', 'Ruota', 'Bordo', 'Blocca', 'Sottofondi', 'Duplica', 'Elimina'], { predefinito: t.finestre.length ? 'Scala' : 'Nuova' }));
    if (cosa === 'Nuova') {
      if (l.finestra) tavEntra(l, null);
      const da = yield chiedi.punto('Primo angolo sul foglio, in millimetri'), a = yield chiedi.punto('Angolo opposto', { anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
      if (Math.abs(a[0] - da[0]) < TAV_MINIMA || Math.abs(a[1] - da[1]) < TAV_MINIMA) throw erroreUtente('Finestra troppo piccola: servono almeno ' + TAV_MINIMA + ' mm per lato');
      const due = n => Math.round(n * 100) / 100, scala = yield chiedi.numero('Scala, 1:', { predefinito: t.scala, min: 0.1 });
      return void ctx.esegui({ azione: 'nuova', x: due(Math.min(da[0], a[0])), y: due(Math.min(da[1], a[1])), largo: due(Math.abs(a[0] - da[0])), alto: due(Math.abs(a[1] - da[1])), scala });
    }
    const f = tavFinestraDi(ctx, t);
    if (cosa === 'Scala') return void ctx.esegui({ azione: 'cambia', finestra: f.id, scala: yield chiedi.numero('Scala, 1:', { predefinito: f.scala, min: 0.1 }) });
    if (cosa === 'Sposta' || cosa === 'Copia') {
      const due = n => Math.round(n * 100) / 100, r = tavRq(f), da = yield chiedi.punto('Punto base sul foglio'), a = yield chiedi.punto('Dove va', { da, anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: rqAngoli(r).map(([x, y]) => [x + p[0] - da[0], y + p[1] - da[1]]) }] });
      return void ctx.esegui({ azione: cosa === 'Copia' ? 'duplica' : 'cambia', finestra: f.id, x: due(f.x + a[0] - da[0]), y: due(f.y + a[1] - da[1]) });
    }
    if (cosa === 'Ruota') return void ctx.esegui({ azione: 'cambia', finestra: f.id, angolo: yield chiedi.angolo('Angolo', { predefinito: f.angolo }) });
    if (cosa === 'Bordo') return si('bordo');
    if (cosa === 'Blocca') return si('bloccata');
    if (cosa === 'Sottofondi') return si('sottofondi');
    ctx.esegui({ azione: cosa.toLowerCase(), finestra: f.id });
  }
});

// ---------- CHE COSA MOSTRA: lucidi e oggetti ----------
comando({
  nome: 'lucidifinestra', sigla: 'FTL', titolo: 'Lucidi della finestra', gruppo: 'tavole', ordine: 30, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['spegni', 'accendi', 'solo', 'tutti'], descrizione: 'spegni: nasconde questi lucidi nella finestra; accendi: li rimostra; solo: lascia accesi solo questi; tutti: li riaccende tutti' },
    lucidi: { tipo: 'testo', facoltativo: true, descrizione: 'I nomi dei lucidi, separati da virgole' },
    tavola: TAV_PAR.tavola, finestra: TAV_PAR.finestra
  },
  aiuto: {
    breve: 'Sceglie i lucidi che si vedono in una finestra. Nel Modello e nelle altre finestre non cambia nulla.',
    passi: ['Scegli la finestra sul foglio.', 'Scegli Spegni, Accendi, Solo o Tutti.', 'Scrivi i nomi dei lucidi, separati da virgole.'],
    esempio: 'FTL Spegni QUOTE, TESTI',
    attenzione: 'Un lucido spento nel pannello Lucidi è spento anche in ogni finestra.'
  },
  esegui(ctx, { azione, lucidi, tavola, finestra }) {
    const t = tavDi(ctx, tavola), f = tavFinestraDi(ctx, t, finestra), scelti = tavLucidi(ctx.doc, lucidi);
    if (azione !== 'tutti' && !scelti.length) throw erroreUtente('Quali lucidi? Scrivine i nomi, separati da virgole', 'argomento');
    const spenti = azione === 'tutti' ? [] : azione === 'solo' ? ctx.doc.lucidi.map(l => l.id).filter(id => !scelti.includes(id)) : azione === 'spegni' ? [...new Set([...f.spenti, ...scelti])] : f.spenti.filter(id => !scelti.includes(id));
    if (spenti.length === f.spenti.length && spenti.every(id => f.spenti.includes(id))) throw erroreUtente('In ' + tavNomeFinestra(t, f) + ' è già così', 'vuoto');
    tavScrivi(ctx, t, f.id, { spenti });
    if (!ctx.proposta) tavAllinea(ctx.lavoro);
    return { tavola: t.id, finestra: f.id, messaggio: tavNomeFinestra(t, f) + ': ' + (spenti.length ? conta(spenti.length, 'lucido spento', 'lucidi spenti') : 'tutti i lucidi accesi') };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Azione', ['Spegni', 'Accendi', 'Solo', 'Tutti'], { predefinito: 'Spegni' })).toLowerCase();
    if (azione === 'tutti') return void ctx.esegui({ azione });
    ctx.esegui({ azione, lucidi: yield chiedi.testo('Lucidi, separati da virgole') });
  }
});

comando({
  nome: 'oggettifinestra', sigla: 'FTO', titolo: 'Oggetti della finestra', gruppo: 'tavole', ordine: 40, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['nascondi', 'mostra', 'tutti'], predefinito: 'nascondi', descrizione: 'nascondi: toglie questi oggetti dalla finestra; mostra: li rimette; tutti: rimette tutti quelli nascosti' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti, per id' },
    tavola: TAV_PAR.tavola, finestra: TAV_PAR.finestra
  },
  aiuto: {
    breve: 'Nasconde uno o più oggetti in una finestra sola. Nel Modello e nelle altre finestre restano.',
    passi: ['Entra nella finestra con un doppio clic.', 'Seleziona gli oggetti da nascondere.', 'Scrivi FTO e Invio.'],
    opzioni: 'Nascondi: la selezione sparisce dalla finestra. Tutti: ricompaiono tutti.',
    esempio: 'FTO Tutti',
    attenzione: 'Un oggetto nascosto non si può scegliere con un clic: per rimetterlo usa Tutti, oppure Annulla.'
  },
  esegui(ctx, { azione, oggetti, tavola, finestra }) {
    const t = tavDi(ctx, tavola), f = tavFinestraDi(ctx, t, finestra), n = f.nascosti.length;
    if (azione !== 'tutti' && !oggetti) throw erroreUtente('Quali oggetti? Selezionali dentro la finestra', 'argomento');
    const esistono = f.nascosti.filter(id => docOggetto(ctx.doc, id));   // chi è stato cancellato dal disegno esce dall'elenco
    const nascosti = azione === 'tutti' ? [] : azione === 'nascondi' ? [...new Set([...esistono, ...oggetti])] : esistono.filter(id => !oggetti.includes(id));
    if (nascosti.length === n) throw erroreUtente(azione === 'tutti' ? 'Nessun oggetto è nascosto in questa finestra' : 'In questa finestra è già così', 'vuoto');
    tavScrivi(ctx, t, f.id, { nascosti });
    if (!ctx.proposta) { if (azione === 'nascondi') ctx.lavoro.selezione.svuota(); tavAllinea(ctx.lavoro); }
    return { tavola: t.id, finestra: f.id, messaggio: tavNomeFinestra(t, f) + ': ' + (nascosti.length ? conta(nascosti.length, 'oggetto nascosto', 'oggetti nascosti') : 'nessun oggetto nascosto') };
  },
  *guida(ctx) {
    const dentro = !!ctx.lavoro.finestra, azione = (yield chiedi.opzione('Azione', dentro ? ['Nascondi', 'Tutti'] : ['Tutti'], { predefinito: dentro ? 'Nascondi' : 'Tutti' })).toLowerCase();
    if (azione === 'tutti') return void ctx.esegui({ azione });
    ctx.esegui({ azione, oggetti: yield chiedi.selezione('Seleziona gli oggetti da nascondere qui') });
  }
});

// ---------- DOVE SI È ----------
comando({
  nome: 'vai', sigla: 'VAI', alias: ['MODELLO', 'MS', 'PS'], titolo: 'Vai a una tavola', gruppo: 'tavole', ordine: 50, tavolozza: 'altri', solaLettura: true, tocco: true,
  parametri: {
    dove: { tipo: 'scelta', valori: ['modello', 'tavola', 'finestra', 'foglio'], predefinito: 'modello', descrizione: 'modello: il disegno; tavola: apre una tavola; finestra: entra in una finestra della tavola; foglio: esce dalla finestra' },
    tavola: TAV_PAR.tavola, finestra: TAV_PAR.finestra
  },
  aiuto: {
    breve: 'Passa dal Modello a una tavola, dentro una finestra o fuori.',
    passi: ['Scegli Modello, Tavola, Finestra o Foglio.', 'Per una tavola scrivi il nome.'],
    opzioni: 'Finestra: entra in quella scelta, come un doppio clic. Foglio: ne esce, come Esc.',
    esempio: 'VAI Tavola Pianta',
    attenzione: 'Dentro una finestra si disegna nel Modello: ciò che cambi si vede in tutte le tavole.'
  },
  esegui(ctx, { dove, tavola, finestra }) {
    const l = ctx.lavoro;
    if (dove === 'modello') { if (l.tavola) tavVai(l, null); return { messaggio: 'Modello' }; }
    if (dove === 'foglio') { if (!l.tavola) throw erroreUtente('Non sei su una tavola'); if (l.finestra) tavEntra(l, null); return { messaggio: 'Foglio' }; }
    const t = tavDi({ doc: l.doc, lavoro: l }, tavola);
    if (l.tavola !== t.id) tavVai(l, t.id);
    if (dove === 'tavola') return { tavola: t.id, messaggio: 'Tavola ' + t.nome };
    const f = tavFinestraDi({ doc: l.doc, lavoro: l }, t, finestra);
    if (!f.centro && !l.lettura && !l.registro.proposta) l.registro.esegui('Ferma l\'inquadratura', v => v.tavola.cambia(t.id, { finestre: t.finestre.map(x => (x.id === f.id ? { ...x, centro: tavCentro(l.doc, x) } : x)) }));   // disegnandoci dentro, il centro del disegno si sposterebbe
    tavEntra(l, f.id);
    return { tavola: t.id, finestra: f.id, messaggio: 'Dentro ' + tavNomeFinestra(t, f) + ', scala 1:' + tavNumero(f.scala) };
  },
  *guida(ctx) {
    const dove = (yield chiedi.opzione('Dove', ['Modello', 'Tavola', 'Finestra', 'Foglio'], { predefinito: 'Modello' })).toLowerCase();
    ctx.esegui({ dove, ...(dove === 'tavola' ? { tavola: yield chiedi.testo('Nome della tavola') } : {}) });
  }
});

// ---------- CARTIGLIO E DATI ----------
const TAV_DATI = Object.keys(TAV_CAMPI).filter(k => k !== 'revisioni');
comando({
  nome: 'datitavola', sigla: 'DT', alias: ['CARTIGLIO'], titolo: 'Dati del cartiglio', gruppo: 'tavole', ordine: 60, tavolozza: 'altri',
  parametri: {
    campo: { tipo: 'scelta', valori: TAV_DATI, descrizione: 'Il dato: committente, oggetto, indirizzo, redatto, verificato e logo valgono per tutte le tavole; titolo, numero, scala e data per una sola' },
    valore: { tipo: 'testo', facoltativo: true, descrizione: 'Che cosa scrivere. Vuoto: lo toglie, e titolo, numero, scala e data tornano a compilarsi da soli. Il logo è un\'immagine come indirizzo data:' },
    tavola: TAV_PAR.tavola,
    solo: { tipo: 'booleano', facoltativo: true, descrizione: 'true scrive un dato comune solo in questa tavola' }
  },
  aiuto: {
    breve: 'Scrive un dato nel cartiglio. Quelli del progetto si scrivono una volta e valgono in tutte le tavole.',
    passi: ['Scegli il dato.', 'Scrivi il valore. Invio a vuoto lo toglie.'],
    opzioni: 'Titolo, numero, scala e data si compilano da soli: il nome della tavola, il suo posto, le scale delle finestre, il giorno dell\'ultima modifica. Se li scrivi, vale ciò che hai scritto.',
    esempio: 'DT Committente Comune di Esempio',
    attenzione: 'Il logo si sceglie dal pannello Tavola, con un file del computer.'
  },
  esegui(ctx, { campo, valore, tavola, solo }) {
    const doc = ctx.doc, def = TAV_CAMPI[campo], testo = (valore || '').trim();
    if (campo === 'logo' && testo && !tavEImmagine(testo)) throw erroreUtente('Il logo è un\'immagine PNG, JPEG o WebP: sceglila dal pannello Tavola', 'argomento');
    const dove = def.comune && !solo ? doc.datiTavole || {} : tavDi(ctx, tavola).dati, dati = testo ? { ...dove, [campo]: testo } : tavTogliUno(dove, campo);
    if ((dove[campo] || '') === testo) throw erroreUtente(def.titolo + ': è già così', 'vuoto');
    if (def.comune && !solo) ctx.t.op({ su: 'doc', fa: 'cambia', campi: { datiTavole: dati } }); else ctx.t.tavola.cambia(tavDi(ctx, tavola).id, { dati });
    return { messaggio: def.titolo + ': ' + (campo === 'logo' ? (testo ? 'cambiato' : 'tolto') : testo || (def.daSolo ? 'si compila da solo' : 'vuoto')) };
  },
  *guida(ctx) {
    const nomi = TAV_DATI.filter(k => k !== 'logo'), campo = (yield chiedi.opzione('Dato', nomi.map(k => k[0].toUpperCase() + k.slice(1)))).toLowerCase();
    const valore = yield chiedi.testo(TAV_CAMPI[campo].titolo + ' (Invio per toglierlo)', { facoltativo: true });
    ctx.esegui({ campo, valore: valore || '' });
  }
});

comando({
  nome: 'revisione', sigla: 'REV', titolo: 'Revisione', gruppo: 'tavole', ordine: 70, tavolozza: 'altri',
  parametri: {
    testo: { tipo: 'testo', facoltativo: true, descrizione: 'Che cosa è cambiato' },
    sigla: { tipo: 'testo', facoltativo: true, descrizione: 'La sigla; se manca, la lettera che segue l\'ultima' },
    data: { tipo: 'testo', facoltativo: true, descrizione: 'La data; se manca, oggi' },
    togli: { tipo: 'booleano', facoltativo: true, descrizione: 'true toglie la revisione con questa sigla, o l\'ultima' },
    tavola: TAV_PAR.tavola
  },
  aiuto: {
    breve: 'Aggiunge una revisione alla tavola, con sigla e data di oggi. Compare nei cartigli che hanno la tabella delle revisioni.',
    passi: ['Scrivi che cosa è cambiato.'],
    opzioni: 'Togli: toglie l\'ultima revisione.',
    esempio: 'REV Spostata la porta del bagno',
    attenzione: 'La tabella mostra le ultime revisioni che ci stanno.'
  },
  esegui(ctx, { testo, sigla, data, togli, tavola }) {
    const t = tavDi(ctx, tavola), ultima = t.revisioni[t.revisioni.length - 1];
    if (togli) {
      const via = sigla ? t.revisioni.find(r => r.sigla === sigla) : ultima;
      if (!via) throw erroreUtente('Nessuna revisione da togliere', 'vuoto');
      ctx.t.tavola.cambia(t.id, { revisioni: t.revisioni.filter(r => r !== via) });
      return { messaggio: 'Revisione ' + via.sigla + ' tolta' };
    }
    if (!testo || !testo.trim()) throw erroreUtente('Che cosa è cambiato? Scrivi il testo della revisione', 'argomento');
    const segue = ultima && /^[A-Y]$/.test(ultima.sigla) ? String.fromCharCode(ultima.sigla.charCodeAt(0) + 1) : ultima && /^\d+$/.test(ultima.sigla) ? String(Number(ultima.sigla) + 1) : ultima ? String(t.revisioni.length + 1) : 'A';
    const r = { sigla: (sigla || segue).trim(), data: data || tavData(Date.now()), testo: testo.trim() };
    ctx.t.tavola.cambia(t.id, { revisioni: [...t.revisioni, r] });
    return { sigla: r.sigla, messaggio: 'Revisione ' + r.sigla + ' del ' + r.data };
  },
  *guida(ctx) {
    const r = yield chiedi.testo('Che cosa è cambiato', { opzioni: ['Togli'] });
    ctx.esegui(r && r.opzione ? { togli: true } : { testo: r });
  }
});

comando({
  nome: 'salvacartiglio', sigla: 'SCART', titolo: 'Salva cartiglio', gruppo: 'tavole', ordine: 80, tavolozza: 'altri',
  parametri: {
    nome: { tipo: 'testo', descrizione: 'Il nome del cartiglio' },
    da: { tipo: 'testo', facoltativo: true, descrizione: 'Da quale cartiglio partire; se manca, quello della tavola' },
    disegno: { tipo: 'testo', facoltativo: true, descrizione: 'Il cartiglio in JSON: { posto: basso, destra o angolo, largo, alto, colonne: [{ largo, righe: [{ alto, celle: [{ largo, campo, testo, etichetta, h, all }] }] }] }, in millimetri. Se manca, una copia di quello di partenza' },
    tavola: TAV_PAR.tavola
  },
  aiuto: {
    breve: 'Salva un cartiglio con un nome tuo e lo mette nella tavola. Resta nel disegno e fra i tuoi, per gli altri disegni.',
    passi: ['Apri la tavola con il cartiglio da cui partire.', 'Scrivi il nome del cartiglio nuovo.', 'Per cambiare righe, colonne e celle usa Modifica cartiglio nel pannello Tavola.'],
    esempio: 'SCART Studio',
    attenzione: 'Un nome già usato fra i tuoi si sovrascrive in questo disegno. Gli altri disegni tengono il cartiglio con cui sono stati fatti.'
  },
  esegui(ctx, { nome, da, disegno, tavola }) {
    const doc = ctx.doc, t = tavDi(ctx, tavola), n = nome.trim();
    if (Object.keys(TAV_CARTIGLI).includes(n.toLowerCase()) || /^(nessuno|no)$/i.test(n)) throw erroreUtente('Il nome ' + n + ' è di un cartiglio dell\'app: scegline un altro', 'argomento');
    let base = tavCartiglio(doc, da || t.cartiglio);
    if (disegno) { try { base = JSON.parse(disegno); } catch (e) { throw erroreUtente('Il cartiglio non è scritto in JSON', 'argomento'); } }
    if (!base) throw erroreUtente('Da quale cartiglio parto? Questa tavola non ne ha uno', 'argomento');
    const { fisso, ...resto } = base, c = tavCartiglioControlla({ ...copia(resto), nome: n, titolo: n });
    if (!c) throw erroreUtente('Il cartiglio non ha celle', 'argomento');
    ctx.t.op({ su: 'doc', fa: 'cambia', campi: { cartigli: [...(doc.cartigli || []).filter(v => v.nome.toLowerCase() !== n.toLowerCase()), c] } });
    ctx.t.tavola.cambia(t.id, { cartiglio: n, ...(t.disposizione ? tavComponi(doc, { ...t, cartiglio: n }, t.disposizione) : {}) });
    return { cartiglio: n, messaggio: 'Cartiglio ' + n + ' salvato' };
  }
});
