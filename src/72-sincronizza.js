// SINCRONIZZAZIONE, la pagina: quando parte un giro, che cosa succede al disegno aperto, la sezione delle Impostazioni, gli avvisi.
// Il motore è in 39-sincronizza.js, le chiamate in 39-sincronizza-dropbox.js. Senza la chiave dell'app (dropbox.json) resta solo la
// sezione, che dice che cosa manca: nessun giro, nessuna richiesta.

const SINC = {
  fase: 'spenta',        // 'spenta' (non collegata) | 'attesa' | 'corso' | 'ok' | 'rete' | 'errore'
  errore: '',            // la frase da mostrare, con fase 'errore'
  esito: null,           // l'ultimo esito (39-sincronizza.js)
  notizie: [],           // le ultime cose da sapere, a parole: copie, eliminazioni, ritorni
  giro: null,            // la promessa del giro in corso
  ancora: false,         // durante un giro ne è stato chiesto un altro
  chiesto: false,        // lo ha chiesto chi usa l'app: l'esito si dice
  nonPrima: 0,           // Dropbox ha chiesto di aspettare: fino a quest'ora non parte nulla da solo
  miei: 0,               // sto aggiornando io l'elenco dei disegni: non è una modifica da mandare
  scritti: new Map(),    // disegni scritti da poco: { modificato, quando }
  orologio: 0, tentativi: 0, avvisato: ''
};
const SINC_PAUSA = 30000, SINC_OGNI = 120000;       // dopo una modifica; ad app in vista senza modifiche

// ---------- il disegno aperto ----------
// impegnato: c'è qualcosa in corso che un disegno cambiato sotto le mani farebbe perdere
const sincImpegnato = () => !W || disegnoDaSalvare || disegnoNonSalvato || !!salvataggioInCorso || altraScheda || archivioChiuso || inCorso > 0 || !!W.registro.aperta || !!W.registro.proposta || !!W.sessione.attiva()
  || (typeof assLavora !== 'undefined' && !!assLavora) || !!document.querySelector('dialog[open]');
const sincDiAltreSchede = (tipo, id) => { if (canale) canale.postMessage({ tipo, id, scheda: SCHEDA }); };
// un altro documento al posto di quello aperto, con la stessa vista
function sincRiapri(doc) {
  const vista = W.vista, nome = W.doc.nome;
  lavoroApri(doc);
  Object.assign(W.vista, vista);
  disegnoSalvatoAlle = doc.modificato;
  if (nome !== doc.nome && !location.hash.slice(1)) disegna();
  notizia('salvataggio');
}
Object.assign(SINC_GANCI, {
  async prepara() {
    if (salvataggioInCorso) await salvataggioInCorso;
    if (W && (disegnoDaSalvare || disegnoNonSalvato) && !altraScheda && !archivioChiuso) await salvaDisegno();
  },
  aperto: id => !!W && W.doc.id === id,
  // Prima cambia ciò che è aperto, poi si scrive: così un salvataggio che parte in quel momento scrive già la versione nuova.
  async sostituisci(doc, modificato) {
    if (sincImpegnato() || W.doc.id !== doc.id || W.doc.modificato !== modificato) return 'occupato';
    SINC.scritti.delete(doc.id);
    sincRiapri(doc);
    const lavoro = W, scrittura = magazzinoSalva(doc, { tenere: true, se: modificato });
    salvataggioInCorso = scrittura;
    const riuscito = await scrittura;
    if (salvataggioInCorso === scrittura) salvataggioInCorso = null;
    if (riuscito) { sincDiAltreSchede('salvato', doc.id); avviso('Aggiornato da un altro dispositivo'); return 'ok'; }
    // non si scrive, o un'altra scheda lo ha cambiato: si torna a ciò che è salvato davvero
    const letto = await magazzinoLeggi(doc.id);
    if (letto.esito === 'ok' && W === lavoro && !W.registro.fatti.length) sincRiapri(letto.doc);
    return letto.esito === 'ok' && letto.doc.modificato !== modificato ? 'occupato' : 'archivio';
  },
  // Il disegno aperto prende subito l'id della copia: da qui in poi ciò che si disegna si salva lì, e l'annulla continua a funzionare.
  async copia(id, modificato, idCopia, nome) {
    if (sincImpegnato() || W.doc.id !== id || W.doc.modificato !== modificato) return 'occupato';
    const lavoro = W, primo = W.doc.nome, chiama = (nuovo, detto) => {
      lavoro.doc.id = nuovo;
      lavoro.registro.esegui('Copia per conflitto', t => t.documento({ nome: detto }));
      if (W === lavoro) { try { localStorage.setItem('{{NOME}}-ultimo', nuovo); } catch (e) { /* si riaprirà il più recente */ } if (!location.hash.slice(1)) disegna(); }
    };
    chiama(idCopia, nome);
    if (await salvaDisegno()) return 'ok';
    if (lavoro.doc.id === idCopia && (await magazzinoLeggi(idCopia)).esito === 'assente') chiama(id, primo);
    return 'archivio';
  },
  scritto(id, modificato) {
    SINC.scritti.set(id, { modificato, quando: Date.now() });
    sincDiAltreSchede('salvato', id);
    sincRicontrolla();
  },
  eliminato: id => sincDiAltreSchede('eliminato', id),
  allegato(id) { if (W && typeof rifPrepara === 'function') for (const s of W.doc.sottofondi) if (s.allegato === id) rifPrepara(id, s.pagina, { daCapo: true }); }
});
// Un disegno aperto proprio mentre arrivava la sua versione nuova può essere quella vecchia: lo si rilegge. Se è già stato toccato,
// si scorda l'allineamento, e il prossimo giro lo tratta come un conflitto: restano tutti e due.
async function sincRicontrolla() {
  const id = W && W.doc.id, scritto = id && SINC.scritti.get(id);
  if (!scritto || Date.now() - scritto.quando > 15000 || W.doc.modificato === scritto.modificato) return;
  const letto = await magazzinoLeggi(id);
  if (letto.esito !== 'ok' || !W || W.doc.id !== id || letto.doc.modificato === W.doc.modificato || letto.doc.modificato !== scritto.modificato) return;
  if (sincImpegnato()) sincScorda(id); else sincRiapri(letto.doc);
}

// ---------- i giri ----------
function sincFase(fase, errore = '') { SINC.fase = fase; SINC.errore = errore; notizia('sincronizza'); }
// una scheda sola alla volta: due giri insieme farebbero lo stesso lavoro due volte
const sincDaSola = fn => navigator.locks ? navigator.locks.request('{{NOME}}-sincronizza', { ifAvailable: true }, serratura => serratura ? fn() : null) : fn();
function sincProgramma(ritardo = SINC_PAUSA) {
  if (!sincPossibile() || !sincConto()) return;
  clearTimeout(SINC.orologio);
  SINC.orologio = setTimeout(() => sincParti(), ritardo);
  if (['ok', 'spenta'].includes(SINC.fase)) sincFase('attesa');
}
// sincParti(chiesto) -> promessa. chiesto = true se lo ha chiesto chi usa l'app: allora l'esito si dice sempre.
function sincParti(chiesto = false) {
  if (!sincPossibile() || !sincConto()) return Promise.resolve();
  if (!chiesto && Date.now() < SINC.nonPrima) return Promise.resolve();
  if (chiesto) SINC.chiesto = true;
  if (SINC.giro) { SINC.ancora = true; return SINC.giro; }
  clearTimeout(SINC.orologio);
  SINC.giro = (async () => {
    do { const detto = SINC.chiesto; SINC.ancora = SINC.chiesto = false; await sincUnGiro(detto); } while (SINC.chiesto || (SINC.ancora && SINC.fase === 'ok'));
  })().finally(() => { SINC.giro = null; notizia('sincronizza'); });
  return SINC.giro;
}
async function sincUnGiro(chiesto) {
  if (!navigator.onLine) { sincFase('rete'); if (chiesto) avviso('Senza rete: si riprova da soli'); return; }
  if (inCorso > 0 && !chiesto) { sincFase('attesa'); sincProgramma(5000); return; }   // un'importazione o un'apertura in corso: dopo
  sincFase('corso');
  let esito = null, errore = null;
  try { esito = await sincDaSola(sincGiro); } catch (e) { if (!(e instanceof SincErrore)) { sincFase('errore', 'Qualcosa non è andato: ricarica la pagina'); throw e; } errore = e; esito = e.esito || null; }
  if (esito) {
    SINC.esito = esito;
    SINC.miei++;
    try { await aggiornaIndice(); } finally { SINC.miei--; }
    sincRacconta(esito);
  }
  const riprova = () => sincProgramma(Math.min(15 * 60000, SINC_PAUSA * 2 ** SINC.tentativi++));
  if (errore) {
    if (errore.tipo === 'rete') { sincFase('rete'); riprova(); if (chiesto) avviso('Dropbox non si raggiunge'); return; }
    if (errore.tipo === 'limite') { const fra = Math.max(SINC_PAUSA, Number(errore.dettaglio) * 1000 || 0); SINC.nonPrima = Date.now() + fra - 1000; sincFase('attesa'); sincProgramma(fra); if (chiesto) avviso(errore.message); return; }
    if (errore.tipo === 'scollegato') sincVoceScrivi(SINC_CONTO, null); else riprova();
    sincFase('errore', errore.message);
    if (chiesto || SINC.avvisato !== errore.message) { SINC.avvisato = errore.message; avviso(errore.tipo === 'scollegato' ? 'Dropbox va collegato di nuovo' : errore.message, { durata: 6 }); }
    return;
  }
  if (!esito) { sincFase('attesa'); sincProgramma(); if (chiesto) avviso('Ci sta pensando un\'altra scheda'); return; }
  SINC.tentativi = SINC.nonPrima = 0;
  if (esito.problemi.length) {
    const testo = esito.problemi[0].testo;
    sincFase('errore', conta(esito.problemi.length, 'disegno non allineato', 'disegni non allineati'));
    if (chiesto || SINC.avvisato !== testo) { SINC.avvisato = testo; avviso(testo, { durata: 6 }); }
    clearTimeout(SINC.orologio); SINC.orologio = setTimeout(() => sincParti(), SINC_OGNI);
    return;
  }
  SINC.avvisato = '';
  if (esito.ancora || esito.inUso.length) { sincFase('attesa'); sincProgramma(); if (chiesto) avviso(esito.inUso.length ? 'Prima finisci il comando in corso' : 'Da finire fra poco'); return; }
  sincFase('ok');
  if (chiesto) avviso('Disegni allineati con Dropbox');
}
// ciò che chi usa l'app deve sapere: una riga nella sezione, e un avviso
function sincRacconta(e) {
  const righe = [...e.copie.map(n => 'Cambiato su due dispositivi, tenute le due versioni. La copia: ' + n), ...e.eliminati.map(n => 'Eliminato, come sull\'altro dispositivo: ' + n),
    ...e.tornati.map(n => 'Tornato: eliminato qui, ma cambiato altrove: ' + n), ...e.rimessi.map(n => 'Tenuto: eliminato altrove, ma cambiato qui: ' + n)];
  SINC.notizie = [...righe, ...SINC.notizie].slice(0, 6);
  const mostra = { testo: 'Disegni', fai: () => { location.hash = '#disegni'; } };
  if (e.copie.length) avviso('Due versioni: c\'è una copia', { azione: mostra, durata: 10 });
  if (e.tornati.length + e.rimessi.length) avviso(conta(e.tornati.length + e.rimessi.length, 'disegno rimesso', 'disegni rimessi'), { azione: mostra, durata: 10 });
  if (e.eliminati.length) avviso(conta(e.eliminati.length, 'disegno eliminato altrove', 'disegni eliminati altrove'), { durata: 6 });
}

// ---------- la sezione delle Impostazioni ----------
const sincRiga = (testo, id) => el('li', { testo, id });
// il titolo con la sua "i", e sotto il resto: fuori dal campo, perché un campo alto spingerebbe il riquadro di aiuto fuori dallo schermo
const sincCampo = (titolo, aiuto, ...corpo) => el('div.sinc-pila', {}, campo(titolo, aiuto), corpo);
async function sincPremiCollega(pulsante) {
  pulsante.disabled = true;
  if (W && (disegnoDaSalvare || disegnoNonSalvato) && !await salvaDisegno()) { pulsante.disabled = false; return; }   // si lascia la pagina: prima si salva
  try { await sincCollega(); } catch (e) { pulsante.disabled = false; avviso(e instanceof SincErrore ? e.message : 'Il collegamento non riesce qui', { durata: 6 }); }
}
function sincPremiScollega() {
  const f = finestra('Scollega Dropbox',
    el('h2', { testo: 'Scollegare Dropbox?' }),
    el('p', { testo: 'I disegni restano su questo dispositivo e su Dropbox. Da qui in poi non si allineano più.' }),
    el('div.azioni', {}, el('button.btn', { type: 'button', testo: 'Annulla', onclick: () => f.close() }),
      el('button.btn.principale', { type: 'button', id: 'sinc-scollega-si', testo: 'Scollega', onclick: async () => {
        f.close(); clearTimeout(SINC.orologio);
        if (SINC.giro) await SINC.giro.catch(() => {});
        const riuscito = await sincScollega();
        SINC.notizie = []; SINC.esito = null;
        sincFase(riuscito ? 'spenta' : SINC.fase);
        avviso(riuscito ? 'Dropbox scollegato' : 'Non si è scollegato: riprova');
      } })));
}
function sincFrase() {
  const ultimo = sincStato().ultimo;
  return { corso: 'Allineamento in corso', rete: 'Senza rete: riparte da solo quando torna', attesa: 'Ci sono modifiche da mandare: partono da sole', errore: SINC.errore, ok: 'Tutto allineato' }[SINC.fase] + (ultimo && SINC.fase !== 'corso' ? '. Ultima volta: ' + quando(ultimo) : '');
}
function sincSezione() {
  const conto = sincConto(), dati = { corso: 'In corso', rete: 'Senza rete', attesa: 'In attesa', errore: 'Da guardare', ok: 'Allineata' };
  if (!sincPossibile()) return sezione('sincronizza', 'Sincronizzazione', 'Spenta',
    sincCampo('Dropbox', info('sincronizza'), el('ul.sinc-righe', { id: 'sinc-manca' },
      sincRiga('Non si può ancora accendere: manca la chiave che fa riconoscere questa app a Dropbox. La aggiunge chi pubblica l\'app.'),
      sincRiga('Nel frattempo i disegni restano solo su questo dispositivo. Per portarli altrove c\'è la copia di sicurezza, qui sopra.'))));
  if (!conto) return sezione('sincronizza', 'Sincronizzazione', SINC.fase === 'errore' ? 'Da guardare' : 'Non collegata',
    sincCampo('Dropbox', info('sincronizza'),
      el('ul.sinc-righe', {}, SINC.fase === 'errore' && sincRiga(SINC.errore, 'sinc-stato'),
        sincRiga('I disegni e i loro allegati vanno nella cartella che Dropbox riserva a {{NOME}}. Il resto del tuo Dropbox l\'app non lo vede.'),
        sincRiga('Collega lo stesso Dropbox su ogni dispositivo. Ad app chiusa non parte nulla.')),
      el('div.azioni', {}, el('button.btn.principale', { type: 'button', id: 'sinc-collega', testo: 'Collega Dropbox', onclick: e => sincPremiCollega(e.currentTarget) }))));
  const e = SINC.esito, fermi = e ? [...e.problemi.map(p => p.nome + ': ' + p.testo), ...e.daChiudere.map(n => n + ': eliminato su un altro dispositivo. Sparisce quando apri un altro disegno; se lo cambi, resta'), ...e.inUso.map(n => n + ': aspetta che finisca il comando in corso')] : [];
  return sezione('sincronizza', 'Sincronizzazione', dati[SINC.fase] || 'In attesa',
    sincCampo('Dropbox', info('sincronizza'),
      el('ul.sinc-righe', {}, sincRiga('Collegato' + (conto.nome || conto.email ? ': ' + [conto.nome, conto.email].filter(Boolean).join(', ') : ''), 'sinc-conto'), sincRiga(sincFrase(), 'sinc-stato')),
      el('div.azioni', {}, el('button.btn.principale', { type: 'button', id: 'sinc-ora', disabled: SINC.fase === 'corso', testo: SINC.fase === 'errore' || SINC.fase === 'rete' ? 'Riprova' : 'Sincronizza ora', onclick: () => sincParti(true) }),
        el('button.btn', { type: 'button', id: 'sinc-scollega', testo: 'Scollega', onclick: sincPremiScollega }))),
    fermi.length > 0 && sincCampo('Lasciati com\'erano', info('sincConflitti'), el('ul.sinc-righe', { id: 'sinc-fermi' }, fermi.map(t => sincRiga(t)))),
    SINC.notizie.length > 0 && sincCampo('Da sapere', info('sincConflitti'), el('ul.sinc-righe', { id: 'sinc-notizie' }, SINC.notizie.map(t => sincRiga(t)))));
}
sezioneImpostazioni({ id: 'sincronizza', ordine: 40, vista: sincSezione });
// si rifà la sezione sola, e chi la sta usando da tastiera non perde il posto
alla('sincronizza', () => {
  const vecchia = document.getElementById('sincronizza');
  if (!vecchia) return;
  const fuoco = vecchia.contains(document.activeElement) && document.activeElement.id;
  if (vecchia.querySelector('.riquadro')) return;    // un aiuto aperto resta: la sezione si aggiorna alla prossima notizia
  vecchia.replaceWith(sincSezione());
  if (fuoco && document.getElementById(fuoco)) document.getElementById(fuoco).focus();
});

// ---------- avvio ----------
// Il ritorno da Dropbox si legge subito, prima che l'app guardi l'indirizzo (90-avvio.js): poi si continua a disegno aperto.
const SINC_RITORNO = sincPossibile() ? sincRitorno() : null;
if (sincPossibile()) {
  voceMenu({ menu: 'File', id: 'sincronizza', titolo: 'Sincronizza ora', icona: 'sincronizza', ordine: 64, attiva: () => !!sincConto(), fai: () => sincParti(true) });
  if (SINC_RITORNO) sezioniAperte.add('sincronizza');
  let partita = false;
  alla('aperto', async () => {
    if (partita) { sincRicontrolla(); if (SINC.esito && SINC.esito.daChiudere.length) sincProgramma(2000); return; }
    partita = true;
    if (SINC_RITORNO) {
      try { sincContoNuovo((await sincCompleta(SINC_RITORNO)).conto); avviso('Dropbox collegato'); sincFase('attesa'); await sincChiSono(); notizia('sincronizza'); }
      catch (e) { if (!(e instanceof SincErrore)) throw e; avviso(e.message, { durata: 6 }); }
    }
    if (sincConto()) { sincFase('attesa'); sincProgramma(1500); }
  });
  // un salvataggio, un disegno nuovo, rinominato o eliminato, qui o in un'altra scheda, passano tutti dall'elenco
  alla('indice', () => {
    if (partita && !SINC.miei) sincProgramma();
    const conto = document.querySelector('#dati .sezione-riassunto');   // un giro può cambiare quanti sono mentre si guardano le Impostazioni
    if (conto) conto.textContent = riassuntoDati(D);
  });
  alla('sincronizza-voce', () => sincProgramma());
  addEventListener('online', () => sincParti());
  addEventListener('offline', () => { if (sincConto()) sincFase('rete'); });
  // tornando sull'app si guarda che cosa è cambiato altrove; lasciandola parte ciò che aspettava, dopo il salvataggio
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' || SINC.fase === 'attesa') sincParti(); });
  setInterval(() => { if (document.visibilityState === 'visible') sincParti(); }, SINC_OGNI);
  // collegato o scollegato da un'altra scheda
  addEventListener('storage', e => { if (e.key === SINC_CONTO) { if (!sincConto()) { clearTimeout(SINC.orologio); sincFase('spenta'); } else if (SINC.fase === 'spenta') sincProgramma(1500); } });
}
