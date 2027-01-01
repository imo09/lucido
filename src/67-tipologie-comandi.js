// TIPOLOGIE, il comando: di quali strati sono fatti i muri, che misure hanno porte, finestre e pilastri. Non toccano la pagina: si provano con node (prove/tipologie.test.mjs).

function tplPerMuri(t) { if (!TPL_IN_PIEDI.includes(t.di)) throw erroreUtente('La tipologia ' + (t.codice || t.titolo) + ' non è di un muro: si inserisce come sezione, con il comando Inserisci', 'argomento'); return t; }
// tplScegli(doc, nome): la tipologia dei prossimi muri disegnati a mano
function tplScegli(doc, nome) {
  const t = tplCerca(doc, nome);
  if (!t) throw erroreUtente('La tipologia ' + nome + ' non c\'è, oppure il nome ne indica più di una');
  const voce = tplPerMuri(t.del || tplPronta(t.pronta));
  Object.assign(EDIL_ULTIMI, { tipologia: t.del ? t.del.codice : t.pronta, spessore: tplSpessore(voce) });
}
// tplPerVano(ctx, nome, tipo) -> la tipologia di una porta o di una finestra da disegnare, con le sue misure; errore se è di altro
function tplPerVano(doc, nome, tipo) {
  const t = (tplCerca(doc, nome) || {}).del;
  if (!t || t.di !== tipo) throw erroreUtente(t ? 'La tipologia ' + t.codice + ' non è di una ' + tipo : 'Nel disegno non c\'è la tipologia ' + nome, 'argomento');
  return t;
}
comando({
  nome: 'tipologia', sigla: 'TP', titolo: 'Tipologia', gruppo: 'edilizia', ordine: 18, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['assegna', 'nuova', 'modifica', 'ricava', 'rovescia', 'libera', 'elimina'], predefinito: 'assegna', descrizione: 'assegna: la dà agli oggetti; nuova: da strati, campi, una stratigrafia della libreria, o dal primo oggetto; modifica: la cambia, e con lei i suoi pezzi; ricava: crea e dà quelle che mancano, pezzi uguali stessa tipologia; rovescia: scambia le facce dei muri; libera: la toglie agli oggetti; elimina: dal disegno' },
    tipologia: { tipo: 'testo', facoltativo: true, descrizione: 'Il codice di una del disegno (M01, P01) o una stratigrafia della libreria: entra da sola' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Muri, porte, finestre o pilastri. Con ricava, se manca, tutti', invito: 'Seleziona muri, porte, finestre o pilastri' },
    strati: { tipo: 'testo', facoltativo: true, descrizione: 'Per i muri: materiale e spessore in cm, divisi da punto e virgola, dall\'esterno all\'interno: "intonaco 1,5; forati 8; intonaco 1,5"' },
    campi: { tipo: 'testo', facoltativo: true, descrizione: 'Per porte, finestre e pilastri, in metri: "larghezza 0,80; altezza 2,10; anta scorrevole", più dati liberi: "materiale legno; note REI 60"' },
    di: { tipo: 'scelta', valori: Object.keys(TPL_DI), predefinito: 'muro', descrizione: 'Per nuova: di che cosa' },
    titolo: { tipo: 'testo', facoltativo: true, descrizione: 'Per nuova e modifica' },
    codice: { tipo: 'testo', facoltativo: true, descrizione: 'Per nuova e modifica: se manca lo propone {{NOME}}, M01, P01, F01, ...' }
  },
  aiuto: {
    breve: 'Dice come sono fatti i pezzi che si ripetono: strati dei muri, misure di porte, finestre e pilastri. Se cambia, cambiano tutti i pezzi che la usano, tranne quelli modificati a mano.',
    passi: ['Seleziona muri, porte, finestre o pilastri, poi scrivi TP.', 'Scrivi il codice di una tipologia del disegno, oppure il nome di una stratigrafia della libreria.'],
    opzioni: 'Nuova: la crea dal primo oggetto selezionato e la dà a tutti quelli uguali fra i selezionati. Le stratigrafie di solai, tetti e contro terra si portano nel disegno dalla loro scheda, nel pannello Libreria. Ricava: la dà a tutto ciò che nel disegno non ce l\'ha. Modifica: cambia strati, misure e dati. Rovescia: scambia le facce dei muri. Libera: il pezzo resta com\'è, senza tipologia.',
    esempio: 'TP con un muro selezionato, poi M01 Invio',
    attenzione: 'Un pezzo ne prende le misure; se poi se ne cambia una a mano resta com\'è finché non gli si assegna di nuovo. Gli strati si vedono da 1:50 in giù, non nei muri curvi.'
  },
  esegui(ctx, { azione, tipologia, oggetti, strati, campi, di, titolo, codice }) {
    const { doc } = ctx, pezzi = (oggetti || []).map(id => docOggetto(doc, id)).filter(o => o && TPL_CAMPI[o.tipo]), libero = (c, tranne) => { const n = String(c).trim(); if (!n) throw erroreUtente('Il codice non può essere vuoto', 'argomento'); if (tplTutte(doc).some(t => t.id !== tranne && libChiave(t.codice) === libChiave(n))) throw erroreUtente('Il codice ' + n + ' è già di un\'altra tipologia', 'argomento'); return n; };
    const servono = tipo => { const m = tipo ? pezzi.filter(o => o.tipo === tipo) : pezzi; if (!m.length) throw erroreUtente('Servono ' + (tipo ? TPL_PAROLE[tipo][1] : 'muri, porte, finestre o pilastri') + ': fra gli oggetti indicati non ce ne sono', 'argomento'); return m; };
    const detta = t => t.codice + ' ' + t.titolo + (t.strati ? ', ' + misura(tplSpessore(t) * 100) + ' cm' : ', ' + tplTesto(t));
    // dai(pezzi, campi): le misure nuove, e la tipologia se è da dare. Rende i pezzi a cui non stanno nel muro, rimasti com'erano
    const dai = (quali, t, altro = {}) => quali.filter(o => { const c = TPL_STRATI.includes(o.tipo) ? { spessore: tplSpessore(t) } : tplVeste(doc, docOggetto(doc, o.id), t.campi); if (c) ctx.t.cambia(o.id, { ...c, ...altro }); return !c; });
    const stretti = n => (n ? '. ' + (n > 1 ? n + ' non ci stanno nel loro muro e restano com\'erano' : '1 non ci sta nel suo muro e resta com\'era') : '');
    if (azione === 'ricava') {
      const { nuove, dati, bloccati } = tplRicava(ctx, oggetti ? servono() : doc.oggetti);
      return { nuove: nuove.map(t => ({ tipologia: t.id, codice: t.codice, titolo: t.titolo, misure: tplMisure(t.campi) })), messaggio: (dati ? conta(nuove.length, 'tipologia nuova', 'tipologie nuove') + (nuove.length ? ' (' + nuove.map(t => t.codice).join(', ') + ')' : '') + ', date a ' + conta(dati, 'pezzo', 'pezzi') : 'Nessun pezzo senza tipologia') + (bloccati ? '. ' + conta(bloccati, 'pezzo è su un lucido bloccato', 'pezzi sono su lucidi bloccati') : '') };
    }
    if (azione === 'nuova' && tipologia && !strati && !campi && !pezzi.length) {   // una stratigrafia della libreria, di qualsiasi genere, diventa del disegno: da lì si modifica
      const c = tplCerca(doc, tipologia);
      if (!c) throw erroreUtente('La stratigrafia ' + tipologia + ' non c\'è, oppure il nome ne indica più di una. L\'elenco lo dà il comando LIBRERIA, categoria stratigrafie', 'argomento');
      const pronta = c.pronta && tplPronta(c.pronta), t = c.del || { id: docIdNuovo(doc, 'k'), codice: codice ? libero(codice) : tplCodice(doc, pronta.di), ...pronta, ...(titolo && titolo.trim() ? { titolo: titolo.trim() } : {}) };
      if (!c.del) tplScrivi(ctx, [...tplTutte(doc), t]);
      return { tipologia: t.id, codice: t.codice, ...(t.strati ? { spessore: tplSpessore(t) } : {}), messaggio: (c.del ? 'Nel disegno c\'è già ' : 'Ora è del disegno: ') + detta(t) };
    }
    if (azione === 'nuova') {
      const da = !strati && pezzi[0], letti = tplLeggiCampi(da ? tplDalPezzo(da).di : di, campi || ''), base = da ? tplDalPezzo(da) : { di };
      if (!da && !strati && (!campi || (!TPL_CAMPI[di]))) throw erroreUtente(tplPezzi(di) ? 'Servono le misure, per esempio: larghezza 0,80; altezza 2,10. Oppure un oggetto da cui prenderle' : 'Servono gli strati, per esempio: intonaco 1,5; forati 8; intonaco 1,5', 'argomento');
      const suoi = { ...base.campi, ...letti.campi, ...(tplPezzi(base.di) && base.di === 'porta' && !letti.campi.anta && !(base.campi || {}).anta ? { anta: 'battente' } : {}) }, dati = tplPieni(letti.dati), finto = { ...suoi, tipo: base.di };
      const t = tplControlla({ id: docIdNuovo(doc, 'k'), di: base.di, codice: codice ? libero(codice) : tplCodice(doc, base.di), titolo: (titolo || '').trim() || (tplPezzi(base.di) ? edilNome(finto) : base.titolo || TPL_DI[di][0]), ...(strati ? { strati: tplLeggiStrati(strati) } : { campi: tplPieni(suoi) }), ...(Object.keys(dati).length ? { dati } : {}) });
      tplScrivi(ctx, [...tplTutte(doc), t]);
      // da un oggetto: la prendono lui e, fra quelli indicati, quelli uguali a lui
      const uguali = da ? pezzi.filter(o => o.tipo === da.tipo && tplFirma(tplDalPezzo(o).campi) === tplFirma(base.campi)) : [], fuori = dai(uguali, t, { tipologia: t.id }), presi = uguali.filter(o => !fuori.includes(o));
      return { tipologia: t.id, codice: t.codice, ...(t.strati ? { spessore: tplSpessore(t) } : {}), cambiati: presi.map(o => o.id), messaggio: 'Tipologia ' + detta(t) + (t.strati ? ': ' + tplTesto(t) : '') + (presi.length ? ', a ' + tplPezziTesto(presi) : '') + stretti(fuori.length) };
    }
    if (azione === 'rovescia' || azione === 'libera') {
      const suoi = servono(azione === 'rovescia' ? 'muro' : '').filter(o => o.tipologia);
      for (const o of suoi) ctx.t.cambia(o.id, azione === 'libera' ? { tipologia: undefined, rovescio: undefined } : { rovescio: o.rovescio ? undefined : true });
      return { cambiati: suoi.map(o => o.id), messaggio: (tplPezziTesto(suoi) || 'Nessun pezzo') + (azione === 'libera' ? ' senza tipologia' : ' con gli strati rovesciati') };
    }
    if (!tipologia) throw erroreUtente('Serve la tipologia: un codice del disegno o un nome della libreria', 'argomento');
    const trovata = tplCerca(doc, tipologia);
    if (azione === 'assegna') {
      const vista = trovata && (trovata.del || tplPronta(trovata.pronta)), tipo = vista && tplPezzi(vista.di) ? vista.di : 'muro', quali = servono(tipo), t = tipo === 'muro' ? tplPerMuri(tplMetti(ctx, tipologia)) : vista;
      const fuori = dai(quali, t, { tipologia: t.id }), presi = quali.filter(o => !fuori.includes(o)), curvi = t.strati && presi.some(o => o.arco);
      if (!presi.length) throw erroreUtente('Con le misure di ' + t.codice + ', ' + tplMisure(t.campi) + ' m, ' + (fuori.length > 1 ? 'nessun pezzo ci sta' : 'il pezzo non ci sta') + ' nel suo muro');
      return { cambiati: presi.map(o => o.id), tipologia: t.id, codice: t.codice, messaggio: detta(t) + ', a ' + tplPezziTesto(presi) + stretti(fuori.length) + (curvi ? '. Nei muri curvi gli strati non si disegnano' : '') };
    }
    const t = trovata && trovata.del;
    if (!t) throw erroreUtente('Nel disegno non c\'è la tipologia ' + tipologia, 'argomento');
    const suoi = doc.oggetti.filter(o => o.tipologia === t.id);
    if (azione === 'elimina') {
      for (const o of suoi) ctx.t.cambia(o.id, { tipologia: undefined, rovescio: undefined });
      tplScrivi(ctx, tplTutte(doc).filter(x => x !== t));
      return { cambiati: suoi.map(o => o.id), messaggio: 'Tolta ' + t.codice + (suoi.length ? ': senza tipologia ' + tplPezziTesto(suoi) : '') };
    }
    if (!strati && !titolo && !codice && !campi) throw erroreUtente('Che cosa cambia? Servono strati, campi, titolo o codice', 'argomento');
    const letti = tplLeggiCampi(t.di, campi || ''), nuovi = { ...t.campi, ...letti.campi };
    if (t.strati && Object.keys(letti.campi).length) throw erroreUtente('Lo spessore di ' + t.codice + ' è la somma dei suoi strati: cambia quelli', 'argomento');
    const { strati: s0, campi: c0, dati: d0, ...resto } = t, dati = tplPieni({ ...d0, ...letti.dati }), corpo = strati ? { strati: tplLeggiStrati(strati), cambiata: true } : s0 ? { strati: s0 } : { campi: tplPieni(nuovi) };
    // un titolo che diceva solo che cos'è ("Porta scorrevole") segue l'anta
    const auto = tplPezzi(t.di) && t.titolo === edilNome({ ...c0, tipo: t.di }) ? { titolo: edilNome({ ...nuovi, tipo: t.di }) } : {};
    const nuova = tplControlla({ ...resto, ...auto, ...corpo, ...(Object.keys(dati).length ? { dati } : {}), ...(titolo ? { titolo: titolo.trim() } : {}), ...(codice ? { codice: libero(codice, t.id) } : {}) });
    // segue chi aveva le misure di prima; una misura che la tipologia non diceva e il pezzo sì è stata scritta a mano
    const seguono = suoi.filter(o => tplDelPezzo(doc, o) && (TPL_STRATI.includes(o.tipo) || Object.keys(nuova.campi).every(k => c0[k] !== undefined || k === 'vetrata' || o[k] === undefined)));
    tplScrivi(ctx, tplTutte(doc).map(x => (x === t ? nuova : x)));
    const mosso = nuova.strati ? Math.abs(tplSpessore(nuova) - tplSpessore(t)) >= 1e-6 : tplFirma(nuova.campi) !== tplFirma(c0), fuori = mosso ? dai(seguono, nuova) : [], fermi = suoi.length - seguono.length, presi = seguono.filter(o => !fuori.includes(o));
    return { cambiati: presi.map(o => o.id), tipologia: t.id, codice: nuova.codice, messaggio: detta(nuova) + ': ' + (TPL_CAMPI[t.di] ? conta(presi.length, { porta: 'porta aggiornata', finestra: 'finestra aggiornata', pilastro: 'pilastro aggiornato' }[t.di] || 'muro aggiornato', { porta: 'porte aggiornate', finestra: 'finestre aggiornate', pilastro: 'pilastri aggiornati' }[t.di] || 'muri aggiornati') : 'cambiata')
      + (fermi ? ', ' + conta(fermi, 'cambiato a mano resta com\'è', 'cambiati a mano restano come sono') : '') + stretti(fuori.length) };
  },
  *guida(ctx) {
    const scelti = (yield chiedi.oggetti('Seleziona muri, porte, finestre o pilastri')) || [];
    const r = yield chiedi.testo('Tipologia: un codice del disegno o un nome della libreria', { opzioni: ['Nuova', 'Ricava', 'Modifica', 'Rovescia', 'Libera'] });
    if (!r || !r.opzione) return void ctx.esegui({ azione: 'assegna', oggetti: scelti, tipologia: r });
    if (r.opzione === 'Ricava') return void ctx.esegui({ azione: 'ricava' });
    if (r.opzione !== 'Modifica') return void ctx.esegui({ azione: r.opzione.toLowerCase(), oggetti: scelti });
    const prima = scelti.map(id => tplDi(ctx.doc, docOggetto(ctx.doc, id).tipologia)).find(Boolean), nome = yield chiedi.testo('Codice della tipologia da cambiare', prima ? { predefinito: prima.codice } : {}), t = (tplCerca(ctx.doc, nome) || {}).del;
    if (!t) throw erroreUtente('Nel disegno non c\'è la tipologia ' + nome);
    ctx.di(t.codice + ' ' + t.titolo + ': ' + tplTesto(t));
    ctx.esegui(t.strati ? { azione: 'modifica', tipologia: t.codice, strati: yield chiedi.testo('Nuovi strati, per esempio: intonaco 1,5; forati 8; intonaco 1,5') } : { azione: 'modifica', tipologia: t.codice, campi: yield chiedi.testo('Che cosa cambia, per esempio: altezza 2,10; materiale legno') });
  }
});
