// TIPOLOGIE, il comando: di quali strati sono fatti i muri. Non toccano la pagina: si provano con node (prove/tipologie.test.mjs).

function tplPerMuri(t) { if (!TPL_IN_PIEDI.includes(t.di)) throw erroreUtente('La tipologia ' + (t.codice || t.titolo) + ' non è di un muro: si inserisce come sezione, con il comando Inserisci', 'argomento'); return t; }
// tplScegli(doc, nome): la tipologia dei prossimi muri disegnati a mano
function tplScegli(doc, nome) {
  const t = tplCerca(doc, nome);
  if (!t) throw erroreUtente('La tipologia ' + nome + ' non c\'è, oppure il nome ne indica più di una');
  const voce = tplPerMuri(t.del || tplPronta(t.pronta));
  Object.assign(EDIL_ULTIMI, { tipologia: t.del ? t.del.codice : t.pronta, spessore: tplSpessore(voce) });
}
comando({
  nome: 'tipologia', sigla: 'TP', titolo: 'Tipologia', gruppo: 'edilizia', ordine: 18, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['assegna', 'nuova', 'modifica', 'rovescia', 'libera', 'elimina'], predefinito: 'assegna', descrizione: 'assegna: dà la tipologia ai muri indicati; nuova: la crea dagli strati; modifica: ne cambia strati, titolo o codice, e con lei tutti i suoi muri; rovescia: scambia le due facce dei muri indicati; libera: toglie la tipologia ai muri; elimina: la toglie dal disegno' },
    tipologia: { tipo: 'testo', facoltativo: true, descrizione: 'Il codice di una del disegno (M01), oppure il nome di una stratigrafia della libreria: entra nel disegno da sola' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'I muri, per assegna, rovescia e libera', invito: 'Seleziona i muri' },
    strati: { tipo: 'testo', facoltativo: true, descrizione: 'Per nuova e modifica: materiale e spessore in cm, divisi da punto e virgola, dall\'esterno all\'interno: "intonaco 1,5; forati 8; intonaco 1,5"' },
    di: { tipo: 'scelta', valori: Object.keys(TPL_DI), predefinito: 'muro', descrizione: 'Per nuova: di che cosa' },
    titolo: { tipo: 'testo', facoltativo: true, descrizione: 'Per nuova e modifica' },
    codice: { tipo: 'testo', facoltativo: true, descrizione: 'Per nuova e modifica: se manca lo propone {{NOME}}, M01, M02, ...' }
  },
  aiuto: {
    breve: 'Dice di quali strati sono fatti i muri. La stessa tipologia vale per tutti i muri che la usano: se cambiano i suoi strati cambiano anche loro. Gli strati si vedono da 1:50 in giù.',
    passi: ['Seleziona i muri, poi scrivi TP.', 'Scrivi il codice di una tipologia del disegno, oppure il nome di una stratigrafia della libreria.'],
    opzioni: 'Rovescia: scambia la faccia esterna con quella interna. Libera: il muro resta com\'è, senza strati.',
    esempio: 'TP con un muro selezionato, poi M01 Invio',
    attenzione: 'Dando una tipologia a un muro il suo spessore diventa quello degli strati. Un muro a cui poi si cambia lo spessore a mano resta com\'è: non segue più la tipologia finché non la si assegna di nuovo. Nei muri curvi gli strati non si disegnano.'
  },
  esegui(ctx, { azione, tipologia, oggetti, strati, di, titolo, codice }) {
    const muri = () => { const m = (oggetti || []).map(id => docOggetto(ctx.doc, id)).filter(o => o && o.tipo === 'muro'); if (!m.length) throw erroreUtente('Servono i muri: nella selezione non ce n\'è nessuno', 'argomento'); return m; };
    const libero = (c, tranne) => { const n = String(c).trim(); if (!n) throw erroreUtente('Il codice non può essere vuoto', 'argomento'); if (tplTutte(ctx.doc).some(t => t.id !== tranne && libChiave(t.codice) === libChiave(n))) throw erroreUtente('Il codice ' + n + ' è già di un\'altra tipologia', 'argomento'); return n; };
    if (azione === 'nuova') {
      if (!strati) throw erroreUtente('Servono gli strati, per esempio: intonaco 1,5; forati 8; intonaco 1,5', 'argomento');
      const t = tplControlla({ id: docIdNuovo(ctx.doc, 'k'), di, codice: codice ? libero(codice) : tplCodice(ctx.doc, di), titolo: (titolo || '').trim() || TPL_DI[di][0], strati: tplLeggiStrati(strati) });
      tplScrivi(ctx, [...tplTutte(ctx.doc), t]);
      return { tipologia: t.id, codice: t.codice, spessore: tplSpessore(t), messaggio: 'Tipologia ' + t.codice + ' ' + t.titolo + ', ' + misura(tplSpessore(t) * 100) + ' cm: ' + tplTesto(t) };
    }
    if (azione === 'rovescia' || azione === 'libera') {
      const suoi = muri().filter(o => o.tipologia);
      for (const o of suoi) ctx.t.cambia(o.id, azione === 'libera' ? { tipologia: undefined, rovescio: undefined } : { rovescio: o.rovescio ? undefined : true });
      return { cambiati: suoi.map(o => o.id), messaggio: conta(suoi.length, 'muro', 'muri') + (azione === 'libera' ? ' senza tipologia' : ' con gli strati rovesciati') };
    }
    if (!tipologia) throw erroreUtente('Serve la tipologia: un codice del disegno o un nome della libreria', 'argomento');
    if (azione === 'assegna') {
      const quali = muri(), t = tplPerMuri(tplMetti(ctx, tipologia)), curvi = quali.filter(o => o.arco).length;
      for (const o of quali) ctx.t.cambia(o.id, { tipologia: t.id, spessore: tplSpessore(t) });
      return { cambiati: quali.map(o => o.id), tipologia: t.id, codice: t.codice, messaggio: t.codice + ' ' + t.titolo + ', ' + misura(tplSpessore(t) * 100) + ' cm, a ' + conta(quali.length, 'muro', 'muri') + (curvi ? '. Nei muri curvi gli strati non si disegnano' : '') };
    }
    const trovata = tplCerca(ctx.doc, tipologia), t = trovata && trovata.del;
    if (!t) throw erroreUtente('Nel disegno non c\'è la tipologia ' + tipologia, 'argomento');
    const suoi = ctx.doc.oggetti.filter(o => o.tipologia === t.id), seguono = suoi.filter(o => tplDelMuro(ctx.doc, o));
    if (azione === 'elimina') {
      for (const o of suoi) ctx.t.cambia(o.id, { tipologia: undefined, rovescio: undefined });
      tplScrivi(ctx, tplTutte(ctx.doc).filter(x => x !== t));
      return { cambiati: suoi.map(o => o.id), messaggio: 'Tolta ' + t.codice + (suoi.length ? ': ' + conta(suoi.length, 'muro resta', 'muri restano') + ' senza strati' : '') };
    }
    if (!strati && !titolo && !codice) throw erroreUtente('Che cosa cambia? Servono strati, titolo o codice', 'argomento');
    const nuova = tplControlla({ ...t, ...(strati ? { strati: tplLeggiStrati(strati), cambiata: true } : {}), ...(titolo ? { titolo: titolo.trim() } : {}), ...(codice ? { codice: libero(codice, t.id) } : {}) }), s = tplSpessore(nuova);
    tplScrivi(ctx, tplTutte(ctx.doc).map(x => (x === t ? nuova : x)));
    if (Math.abs(s - tplSpessore(t)) >= 1e-6) for (const o of seguono) ctx.t.cambia(o.id, { spessore: s });
    const fermi = suoi.length - seguono.length;
    return { cambiati: seguono.map(o => o.id), tipologia: t.id, codice: nuova.codice, messaggio: nuova.codice + ' ' + nuova.titolo + ', ' + misura(s * 100) + ' cm: ' + conta(seguono.length, 'muro aggiornato', 'muri aggiornati') + (fermi ? ', ' + conta(fermi, 'cambiato a mano resta com\'è', 'cambiati a mano restano come sono') : '') };
  },
  *guida(ctx) {
    const muri = (yield chiedi.oggetti('Seleziona i muri')) || [];
    const r = yield chiedi.testo('Tipologia: un codice del disegno o un nome della libreria', { opzioni: ['Rovescia', 'Libera'] });
    if (r && r.opzione) return void ctx.esegui({ azione: r.opzione.toLowerCase(), oggetti: muri });
    ctx.esegui({ azione: 'assegna', oggetti: muri, tipologia: r });
  }
});
