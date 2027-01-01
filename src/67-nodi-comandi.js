// NODI, il comando: un nodo costruttivo con gli strati scelti. Non tocca la pagina: i comandi si provano con node (prove/nodi.test.mjs). Motore: 37-nodi.js.

const NOS_ULTIMI = { nodo: 'NODO-SOLAIO-CAPPOTTO' };
// nosQuale(doc, 'solaio e parete con cappotto') -> { nodo, voce, b }: il nodo della libreria, o uno del disegno con i suoi ruoli di adesso
function nosQuale(doc, testo) {
  const b = libTrova(doc, testo), nodo = nosNodo(b);
  if (nodo) return { nodo, voce: nosVoce(nodo), b };
  throw erroreUtente(b ? (b.titolo || b.nome) + ' non ha stratigrafie da scegliere: si mette con il comando Inserisci' : 'Il nodo ' + testo + ' non c\'è, oppure il nome ne indica più di uno. L\'elenco lo dà il comando LIBRERIA, categoria nodi', 'argomento');
}
const nosTestoRuoli = (doc, ruoli, b) => Object.entries(ruoli).map(([r, id]) => { const t = nosTipologia(doc, id, b); return r + ' ' + (t ? nosTitolo(t) : id); }).join(', ');
// i nodi fra gli oggetti dati, per blocco: [{ b, nodo, ids }]
function nosScelti(doc, ids) {
  const per = new Map();
  for (const o of ids.map(id => docOggetto(doc, id))) { const b = o && o.tipo === 'inserimento' && libDi(doc, o.blocco), nodo = nosNodo(b); if (nodo) per.set(o.blocco, { b, nodo, ids: [...(per.get(o.blocco) || { ids: [] }).ids, o.id] }); }
  return [...per.values()];
}
comando({
  nome: 'nodo', sigla: 'NOD', titolo: 'Nodo costruttivo', gruppo: 'blocchi', ordine: 15, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['inserisci', 'cambia', 'rifai'], predefinito: 'inserisci', descrizione: 'cambia: altri strati ai nodi indicati; rifai: li ridisegna' },
    nodo: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome, per esempio NODO-SOLAIO-CAPPOTTO. Con cambia: il nodo da mettere al posto dei blocchi indicati, se è un altro' },
    ruoli: { tipo: 'testo', facoltativo: true, descrizione: 'Le stratigrafie, divise da punto e virgola: "parete M01; solaio S-XLAM". M01, del disegno, si segue; un nome della libreria resta fisso. Chi manca resta com\'è' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Con inserisci: dove' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'La rotazione' },
    specchio: { tipo: 'booleano', predefinito: false, descrizione: 'true ribalta da destra a sinistra' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'I nodi, per cambia e rifai' }
  },
  aiuto: {
    breve: 'Inserisce un nodo costruttivo con gli strati scelti, o li cambia a quelli già inseriti. Se una tipologia del disegno cambia, i nodi che la usano si rifanno da soli.',
    passi: ['Scrivi NOD e il nome del nodo, oppure sceglilo dal pannello Libreria.', 'Per ogni ruolo (parete, solaio, ...) scrivi il codice di una tipologia del disegno o il nome di una stratigrafia della libreria; Invio lascia quella proposta.', 'Indica il punto.'],
    opzioni: 'Cambia: dà altri strati ai nodi selezionati. Rifai: li ridisegna con gli strati di adesso. Ruota e Specchia girano il nodo prima di posarlo.',
    esempio: 'NOD NODO-BATTISCOPA Invio, poi Invio per ogni ruolo e un clic sul disegno',
    attenzione: 'Ogni nodo accetta solo gli strati che può disegnare: se una stratigrafia non va, il comando dice che cosa manca. Un nodo la cui tipologia viene eliminata resta com\'è.'
  },
  esegui(ctx, { azione, nodo, ruoli, punto, angolo, specchio, oggetti }) {
    const doc = ctx.doc;
    if (azione === 'inserisci') {
      if (!nodo || !punto) throw erroreUtente('Servono il nome del nodo e il punto', 'argomento');
      const q = nosQuale(doc, nodo), scelti = nosLeggi(doc, q.voce, ruoli, q.b.ruoli), nome = nosMetti(ctx, q.nodo, scelti, { da: q.b });
      const id = ctx.t.aggiungi({ tipo: 'inserimento', blocco: nome, pos: punto, angolo, scala: 1, ...(specchio ? { specchio: true } : {}), ...libSulLucido(ctx, null, 'DETTAGLI') });
      NOS_ULTIMI.nodo = q.nodo;
      return { creati: [id], blocco: nome, ruoli: scelti, messaggio: nome + ' in ' + coppia(punto) + ': ' + nosTestoRuoli(doc, scelti, q.b) + (libScelta(libDi(doc, nome), doc.scala).livello ? '' : '. In scala 1:' + doc.scala + ' non si disegna') };
    }
    const q = azione === 'cambia' && nodo && nosQuale(doc, nodo), blocchi = q ? (oggetti || []).map(id => docOggetto(doc, id)).filter(o => o.tipo === 'inserimento') : [];
    if (blocchi.some(o => nosNodo(libDi(doc, o.blocco)) !== q.nodo)) {   // un altro nodo al posto di blocchi qualsiasi: restano dove sono, girati come sono
      const scelti = nosLeggi(doc, q.voce, ruoli, q.b.ruoli), nome = nosMetti(ctx, q.nodo, scelti, { da: q.b }), cambiati = blocchi.filter(o => o.blocco !== nome).map(o => o.id);
      for (const id of cambiati) ctx.t.cambia(id, { blocco: nome });
      return { cambiati, blocco: nome, messaggio: conta(cambiati.length, 'blocco sostituito', 'blocchi sostituiti') + ' con ' + nome + ': ' + nosTestoRuoli(doc, scelti, q.b) };
    }
    const suoi = nosScelti(doc, oggetti || []);
    if (!suoi.length) throw erroreUtente('Servono i nodi: nella selezione non ce n\'è nessuno con delle stratigrafie', 'argomento');
    if (azione === 'rifai') {
      const fatti = suoi.map(({ b, nodo: n }) => (b.origine.nodo ? nosMetti(ctx, n, b.ruoli, { da: b, rifai: b.nome }) : (libMetti(ctx, b), b.nome)));
      return { blocchi: fatti, messaggio: conta(fatti.length, 'nodo rifatto', 'nodi rifatti') + ': ' + fatti.join(', ') };
    }
    if (!ruoli) throw erroreUtente('Che cosa cambia? Servono i ruoli, per esempio: ' + Object.keys(suoi[0].b.ruoli)[0] + ' M01', 'argomento');
    const cambiati = [], detti = [];
    for (const { b, nodo: n, ids } of suoi) {
      const nuovi = nosLeggi(doc, nosVoce(n), ruoli, b.ruoli);
      if (nosStessi(b.ruoli, nuovi) && nosFermo(doc, b)) continue;
      // se è l'unico posto in cui il blocco è usato, cambia lui e tiene il suo nome; altrimenti gli altri inserimenti restano com'erano
      const solo = b.origine.nodo && !nosStessi(nosVoce(n)[8].ruoli, nuovi) && !nosUguale(doc, n, nuovi) && doc.oggetti.filter(o => o.tipo === 'inserimento' && o.blocco === b.nome).length === ids.length && !Object.values(doc.blocchi).some(x => libDentro(x).includes(b.nome));
      const nome = nosMetti(ctx, n, nuovi, { da: b, rifai: solo ? b.nome : undefined });
      if (nome !== b.nome) for (const id of ids) ctx.t.cambia(id, { blocco: nome });
      cambiati.push(...ids); detti.push(nome + ': ' + nosTestoRuoli(doc, nuovi, b));
    }
    if (!cambiati.length) throw erroreUtente('Quei nodi hanno già quegli strati', 'vuoto');
    return { cambiati, messaggio: conta(cambiati.length, 'nodo cambiato', 'nodi cambiati') + '. ' + detti.join('. ') };
  },
  *guida(ctx) {
    const doc = ctx.doc, r = yield chiedi.testo('Nome del nodo', { predefinito: NOS_ULTIMI.nodo, opzioni: ['Cambia', 'Rifai'] });
    let q, oggetti = null;
    if (r.opzione) {
      oggetti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona i nodi');
      if (r.opzione === 'Rifai') return void ctx.esegui({ azione: 'rifai', oggetti });
      const suoi = nosScelti(doc, oggetti);
      if (!suoi.length) throw erroreUtente('Fra gli oggetti scelti non c\'è nessun nodo con delle stratigrafie');
      if (new Set(suoi.map(x => x.nodo)).size > 1) throw erroreUtente('Scegli nodi dello stesso tipo: questi hanno ruoli diversi');
      q = { ...suoi[0], voce: nosVoce(suoi[0].nodo) };
    } else q = nosQuale(doc, r);
    let ruoli = { ...q.b.ruoli };
    for (const ruolo of Object.keys(ruoli)) for (;;) {
      const t = nosTipologia(doc, ruoli[ruolo], q.b), s = yield chiedi.testo('Strati, ' + ruolo, { predefinito: t && t.codice ? t.codice : ruoli[ruolo], opzioni: nosScelte(doc, q.voce, ruolo).disegno.map(x => x.codice).slice(0, 6) });
      const detto = s.opzione || s;
      if (t && t.codice === detto) break;   // Invio: resta quella, anche se nel disegno non c'è più
      try { const prova = nosLeggi(doc, q.voce, ruolo + ' ' + detto, ruoli); nosControlla(doc, q.voce, { ...q.voce[8].ruoli, [ruolo]: prova[ruolo] }); ruoli = prova; break; } catch (e) { if (!e.utente) throw e; ctx.di(e.message); }
    }
    const testo = Object.entries(ruoli).filter(([k, id]) => id !== q.b.ruoli[k]).map(([k, id]) => k + ' ' + id).join('; ');
    if (oggetti) return void ctx.esegui({ azione: 'cambia', oggetti, ruoli: testo || Object.keys(ruoli)[0] + ' ' + Object.values(ruoli)[0] });
    const b = nosStessi(q.b.ruoli, ruoli) ? q.b : nosBlocco(doc, q.nodo, ruoli, q.b);
    let angolo = 0, specchio = false;
    for (;;) {
      const p = yield chiedi.punto('Punto d\'inserimento di ' + q.voce[1].toLowerCase(), { opzioni: ['Ruota', 'Specchia'], anteprima: x => nosAnteprima(doc, b, x, angolo, specchio) });
      if (p.opzione === 'Ruota') angolo = aNorma(angolo + 90);
      else if (p.opzione) specchio = !specchio;
      else return void ctx.esegui({ azione: 'inserisci', nodo: q.b.nome, ruoli: testo, punto: p, angolo, specchio });
    }
  }
});
