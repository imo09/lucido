// COMANDI DELLA LIBRERIA: scaladisegno, sostituisciblocco, aggiornablocchi, libreriapersonale, tracciato, superficie, puntoquotato.
// Non toccano la pagina: si provano con node (prove/libreria-comandi.test.mjs). I dati stanno in 37-libreria-*.js.

const LIB_ULTIMI = { segno: 'siepe', superficie: 'prato', quota: 0 };
// La pagina ci mette le sue due funzioni (67-libreria-pannello.js): salvare un file e sceglierne uno.
const LIB_PAGINA = { scarica: null, scegli: null };
const LIB_SCALE = ['1:20', '1:50', '1:100', '1:200', '1:500', '1:1000', '1:2000', '1:5000', '1:10000'];
// libLeggiScala('1:50') -> 50; anche '50'. NaN se non è una scala
const libLeggiScala = testo => { const m = /^(?:1\s*[:/]\s*)?(\d+(?:[.,]\d+)?)$/.exec(String(testo).trim()); return m ? Number(m[1].replace(',', '.')) : NaN; };
const libMaiuscola = s => s[0].toUpperCase() + s.slice(1);

// ---------- SCALA DEL DISEGNO ----------
comando({
  nome: 'scaladisegno', sigla: 'SD', alias: ['CANNOSCALE'], titolo: 'Scala del disegno', gruppo: 'blocchi', ordine: 60,
  parametri: { scala: { tipo: 'testo', descrizione: 'La scala nuova, per esempio 1:50 oppure 50. Da 1 a 100000' } },
  aiuto: {
    breve: 'Cambia la scala del disegno. Porte, finestre, blocchi, linee e superfici della libreria prendono il dettaglio di quella scala; le misure vere non cambiano.',
    passi: ['Scrivi la scala, per esempio 1:50, oppure scegline una fra le opzioni.'],
    opzioni: 'Le scale più usate, da 1:20 a 1:10000. Si può scrivere qualsiasi altra scala.',
    esempio: 'SD 1:50',
    attenzione: 'I testi e le quote già scritti restano alti come sono. I simboli con una misura fissa sulla carta cambiano grandezza nel disegno.'
  },
  esegui(ctx, { scala }) {
    const n = libLeggiScala(scala);
    if (!(n >= 1 && n <= 100000)) throw erroreUtente('Scala non valida: scrivi per esempio 1:50. Va da 1:1 a 1:100000', 'argomento');
    if (n === ctx.doc.scala) return { scala: n, messaggio: 'Il disegno è già in scala 1:' + n };
    ctx.t.documento({ scala: n });
    const spariti = ctx.doc.oggetti.filter(o => o.tipo === 'inserimento' && libDi(ctx.doc, o.blocco) && !libScelta(libDi(ctx.doc, o.blocco), n).livello).length;
    return { scala: n, livello: libLivello(n), messaggio: 'Scala del disegno 1:' + n + (spariti ? '. A questa scala ' + (spariti === 1 ? '1 blocco non si disegna' : spariti + ' blocchi non si disegnano') : '') };
  },
  *guida(ctx) {
    const r = yield chiedi.testo('Nuova scala', { opzioni: LIB_SCALE, predefinito: '1:' + ctx.doc.scala });
    ctx.esegui({ scala: r.opzione || r });
  }
});

// ---------- SOSTITUISCI BLOCCO ----------
comando({
  nome: 'sostituisciblocco', sigla: 'SB', titolo: 'Sostituisci blocco', gruppo: 'blocchi', ordine: 40, tavolozza: 'altri',
  parametri: {
    oggetti: { tipo: 'oggetti', descrizione: 'I blocchi inseriti da sostituire', invito: 'Seleziona i blocchi da sostituire' },
    blocco: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome del blocco nuovo, per esempio DOCCIA-90X90' },
    variante: { tipo: 'scelta', valori: ['successiva', 'precedente'], facoltativo: true, descrizione: 'In alternativa al nome: la misura o il tipo accanto, nella stessa famiglia' },
    tutti: { tipo: 'booleano', predefinito: false, descrizione: 'true: sostituisce anche tutti gli altri inserimenti degli stessi blocchi nel disegno' }
  },
  aiuto: {
    breve: 'Mette un altro blocco al posto di quelli inseriti, nello stesso punto e con la stessa rotazione: un\'altra misura, un altro tipo, un altro mobile.',
    passi: ['Seleziona i blocchi da cambiare e premi Invio.', 'Scrivi il nome del blocco nuovo, oppure scegli Successiva o Precedente per scorrere le varianti della stessa famiglia.'],
    opzioni: 'Successiva e Precedente: la variante accanto, finché non premi Invio. Tutti: cambia anche gli altri inserimenti degli stessi blocchi.',
    esempio: 'SB tutto Invio LAVABO-80',
    attenzione: 'Restano il punto d\'inserimento, l\'angolo, il fattore di scala, lo specchio e il lucido. Un blocco più grande può uscire dallo spazio che c\'è: guardalo dopo il cambio.'
  },
  esegui(ctx, { oggetti, blocco, variante, tutti }) {
    const doc = ctx.doc, scelti = oggetti.map(id => docOggetto(doc, id)).filter(o => o.tipo === 'inserimento');
    if (!scelti.length) throw erroreUtente('Fra gli oggetti scelti non c\'è nessun blocco inserito');
    if (!blocco && !variante) throw erroreUtente('Serve il nome del blocco nuovo, oppure la variante successiva o precedente', 'argomento');
    const nuovo = blocco && libTrova(doc, blocco);
    if (blocco && !nuovo) throw erroreUtente('Il blocco ' + blocco + ' non c\'è, oppure il nome ne indica più di uno. L\'elenco lo dà il comando LIBRERIA', 'argomento');
    const nomi = new Set(scelti.map(o => o.blocco)), presi = tutti ? doc.oggetti.filter(o => o.tipo === 'inserimento' && nomi.has(o.blocco) && lucidoUsabile(doc, o)) : scelti, cambiati = [], messi = new Set();
    for (const o of presi) {
      const giro = nuovo ? [] : libVarianti(doc, o.blocco), posto = giro.indexOf(o.blocco), b = nuovo || (giro.length > 1 ? libDi(doc, giro[(posto + (variante === 'precedente' ? giro.length - 1 : 1)) % giro.length]) : null);
      if (!b || b.nome === o.blocco) continue;
      libMetti(ctx, b); ctx.t.cambia(o.id, { blocco: b.nome }); cambiati.push(o.id); messi.add(b.titolo || b.nome);
    }
    if (!cambiati.length) throw erroreUtente(nuovo ? 'Quei blocchi sono già ' + nuovo.nome : 'Quei blocchi non hanno altre varianti', 'vuoto');
    return { cambiati, blocchi: [...messi], messaggio: conta(cambiati.length, 'blocco sostituito', 'blocchi sostituiti') + ': ora ' + [...messi].join(', ') };
  },
  *guida(ctx) {
    const oggetti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona i blocchi da sostituire');
    let tutti = false, fatto = false;
    for (;;) {
      const r = yield chiedi.testo(fatto ? 'Blocco nuovo (Invio per finire)' : 'Blocco nuovo', { opzioni: ['Successiva', 'Precedente', ...(tutti ? [] : ['Tutti'])], facoltativo: fatto });
      if (r === null) return;
      if (r.opzione === 'Tutti') { tutti = true; continue; }
      const esito = ctx.esegui(r.opzione ? { oggetti, variante: r.opzione.toLowerCase(), tutti } : { oggetti, blocco: r, tutti });
      if (esito && !r.opzione) return;
      fatto = fatto || !!esito;
      if (!esito && r.opzione) return;
    }
  }
});

// ---------- AGGIORNA BLOCCHI ----------
comando({
  nome: 'aggiornablocchi', sigla: 'AB', titolo: 'Aggiorna i blocchi', gruppo: 'blocchi', ordine: 50, tavolozza: 'altri', subito: true,
  parametri: { blocco: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome di un blocco solo del disegno; se manca, tutti quelli che hanno una versione più nuova' } },
  aiuto: {
    breve: 'Rifà i blocchi del disegno che vengono dalla libreria, quando la libreria ne ha un disegno più nuovo o con più dettagli per le varie scale.',
    passi: ['Scrivi AB e Invio: tutti gli inserimenti di quei blocchi prendono il disegno nuovo.'],
    esempio: 'AB Invio',
    attenzione: 'I disegni già fatti non cambiano da soli: succede solo con questo comando, e Annulla riporta com\'era. I blocchi fatti nel disegno non si toccano.'
  },
  esegui(ctx, { blocco }) {
    const doc = ctx.doc, b = blocco && (doc.blocchi[blocco] || doc.blocchi[libChiave(blocco)]);
    if (blocco && !b) throw erroreUtente('Il blocco ' + blocco + ' non è nel disegno', 'argomento');
    const fatti = [];
    for (const suo of b ? [b] : Object.values(doc.blocchi)) {
      if (nosNodo(suo) && suo.origine.nodo) {   // un nodo con gli strati scelti si rifà con i suoi; se non si può più, resta com'è
        if ((suo.origine.edizione || 1) < LIB_EDIZIONE) try { fatti.push(nosMetti(ctx, suo.origine.nodo, suo.ruoli, { da: suo, rifai: suo.nome })); } catch (e) { if (!e.utente) throw e; ctx.di(suo.nome + ' resta com\'è. ' + e.message); }
        continue;
      }
      const nuovo = libAggiornabile(suo);
      if (!nuovo) continue;
      const pronto = disDaBlocco(ctx, texDaBlocco(ctx, libPerDisegno(doc, nuovo))), campi = Object.fromEntries(Object.keys(suo).filter(k => !(k in pronto)).map(k => [k, undefined]));
      for (const d of libConAnnidati(nuovo, n => libDi(doc, n)).slice(0, -1)) if (!doc.blocchi[d.nome]) ctx.t.blocco.aggiungi(disDaBlocco(ctx, texDaBlocco(ctx, libPerDisegno(doc, d))));
      ctx.t.blocco.cambia(suo.nome, { ...campi, ...pronto, nome: suo.nome }); fatti.push(suo.nome);
    }
    return { blocchi: fatti, messaggio: fatti.length ? conta(fatti.length, 'blocco aggiornato', 'blocchi aggiornati') + ': ' + fatti.join(', ') : 'I blocchi del disegno sono già aggiornati' };
  }
});

// ---------- LIBRERIA PERSONALE ----------
comando({
  nome: 'libreriapersonale', sigla: 'LP', titolo: 'Libreria personale', gruppo: 'blocchi', ordine: 25, tavolozza: 'altri', solaLettura: true,
  parametri: {
    azione: { tipo: 'scelta', valori: ['elenco', 'salva', 'togli', 'esporta', 'importa'], predefinito: 'elenco', descrizione: 'elenco: i blocchi personali; salva: ci mette un blocco del disegno; togli: ne toglie uno; esporta: li scrive in un file; importa: li legge da un file' },
    blocco: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome del blocco da salvare, togliere o esportare da solo' },
    contenuto: { tipo: 'testo', facoltativo: true, descrizione: 'Con importa: il testo del file della libreria. Se manca, l\'app chiede di scegliere il file' }
  },
  aiuto: {
    breve: 'I tuoi blocchi, pronti in tutti i disegni. Con la sincronizzazione arrivano anche sugli altri tuoi dispositivi; a chi non è collegato si danno con un file.',
    passi: ['Crea il blocco con B, poi scrivi LP, scegli Salva e scrivi il suo nome.', 'In un altro disegno lo trovi nel pannello Libreria, categoria Personali, e lo inserisci con I.', 'Con Esporta scarichi il file, con Importa lo leggi altrove.'],
    opzioni: 'Elenco, Salva, Togli, Esporta, Importa.',
    esempio: 'LP Salva CUCINA-TIPO',
    attenzione: 'Salvare di nuovo un blocco con lo stesso nome lo sostituisce. I disegni che lo usano non cambiano finché non si usa AB. Se lo stesso blocco cambia su due dispositivi restano tutti e due: uno prende la data nel nome. Tolto da un dispositivo, sparisce anche dagli altri. La copia di sicurezza comprende anche questi blocchi.'
  },
  esegui(ctx, { azione, blocco, contenuto }) {
    if (ctx.fonte === 'assistente' && azione !== 'elenco' && azione !== 'esporta') throw erroreUtente('La libreria personale la cambia solo chi disegna: ' + azione + ' si fa dalla riga di comando con LP');
    libPersonaliLeggi();   // ogni volta: può averla cambiata un'altra scheda o un altro dispositivo
    const suoi = LIB_PERSONALI.blocchi, trova = () => { const n = Object.keys(suoi).find(k => k === blocco) || Object.keys(suoi).find(k => libChiave(k) === libChiave(blocco || '')); if (!n) throw erroreUtente(blocco ? 'Nella libreria personale non c\'è ' + blocco : 'Serve il nome del blocco', 'argomento'); return n; };
    if (azione === 'salva') {
      const b = blocco && (ctx.doc.blocchi[blocco] || Object.values(ctx.doc.blocchi).find(x => libChiave(x.nome) === libChiave(blocco)));
      if (!b) throw erroreUtente(blocco ? 'Nel disegno non c\'è un blocco ' + blocco + ': crealo con B' : 'Serve il nome di un blocco del disegno', 'argomento');
      if (libBlocco(b.nome)) throw erroreUtente(b.nome + ' è già un blocco della libreria');
      const nuovi = libConAnnidati(b, n => ctx.doc.blocchi[n]).filter(x => !libBlocco(x.nome));
      libPersonaliScrivi({ ...suoi, ...Object.fromEntries(nuovi.map(x => [x.nome, libPersonaleDa(disConBlocco(ctx.doc, texConBlocco(ctx.doc, x)))])) });
      return { blocco: b.nome, blocchi: Object.keys(LIB_PERSONALI.blocchi), messaggio: b.nome + ' è nella libreria personale' + (nuovi.length > 1 ? ', con i blocchi che contiene' : '') };
    }
    if (azione === 'togli') {
      const n = trova(), usato = Object.values(suoi).find(x => x.nome !== n && libDentro(x).includes(n));
      if (usato) throw erroreUtente(n + ' serve al blocco ' + usato.nome + ': togli prima quello');
      const { [n]: via, ...resto } = suoi; libPersonaliScrivi(resto);
      return { blocco: n, blocchi: Object.keys(resto), messaggio: n + ' tolto dalla libreria personale. I disegni che lo usano restano com\'erano' };
    }
    if (azione === 'esporta') {
      const scelti = blocco ? libConAnnidati(suoi[trova()], n => suoi[n]) : Object.values(suoi);
      if (!scelti.length) throw erroreUtente('La libreria personale è vuota', 'vuoto');
      const file = { nome: 'libreria' + (blocco ? '-' + libChiave(blocco).toLowerCase() : '-personale') + '.json', contenuto: libFileScrivi(scelti) };
      if (LIB_PAGINA.scarica && ctx.fonte !== 'assistente') LIB_PAGINA.scarica(file.nome, file.contenuto);
      return { file, messaggio: conta(scelti.length, 'blocco esportato', 'blocchi esportati') + ' in ' + file.nome };
    }
    if (azione === 'importa') {
      if (!contenuto) { if (!LIB_PAGINA.scegli || ctx.fonte === 'assistente') throw erroreUtente('Serve il contenuto del file della libreria', 'argomento'); LIB_PAGINA.scegli(); return { messaggio: 'Scegli il file della libreria' }; }
      const { blocchi, scartati } = libFileLeggi(contenuto), rifatti = blocchi.filter(b => suoi[b.nome]).length;
      if (!blocchi.length) throw erroreUtente('Nel file non c\'è nessun blocco che si possa usare', 'vuoto');
      libPersonaliScrivi({ ...suoi, ...Object.fromEntries(blocchi.map(b => { const prima = suoi[b.nome]; return [b.nome, { ...b, categoria: 'personali', origine: { libreria: 'personale', nome: b.nome, edizione: Math.max((b.origine && b.origine.edizione) || 1, prima && prima.origine ? prima.origine.edizione + 1 : 1) } }]; })) });
      return { blocchi: blocchi.map(b => b.nome), scartati, messaggio: conta(blocchi.length, 'blocco importato', 'blocchi importati') + (rifatti ? ', ' + rifatti + ' al posto di quelli di prima' : '') + (scartati.length ? '. Lasciati fuori: ' + scartati.join(', ') : '') };
    }
    const elenco = Object.values(suoi).map(b => libVoce({ ...b, categoria: 'personali', libreria: true }, !!ctx.doc.blocchi[b.nome]));
    return { blocchi: elenco, messaggio: elenco.length ? conta(elenco.length, 'blocco personale', 'blocchi personali') + ': ' + elenco.map(v => v.nome).join(', ') : 'La libreria personale è vuota' };
  },
  *guida(ctx) {
    const azione = (yield chiedi.opzione('Che cosa fare', ['Elenco', 'Salva', 'Togli', 'Esporta', 'Importa'], { predefinito: 'Elenco' })).toLowerCase();
    const blocco = ['salva', 'togli'].includes(azione) ? yield chiedi.testo('Nome del blocco') : null;
    ctx.esegui({ azione, ...(blocco ? { blocco } : {}) });
  }
});

// ---------- TRACCIATO: siepi, recinzioni, strade, confini, curve di livello ----------
gruppoComandi({ id: 'esterni', titolo: 'Esterni', ordine: 17 });
comando({
  nome: 'tracciato', sigla: 'TT', titolo: 'Tracciato', gruppo: 'esterni', ordine: 10,
  parametri: {
    segno: { tipo: 'scelta', valori: Object.keys(LIB_LINEE), predefinito: 'siepe', descrizione: 'Che cosa rappresenta la linea' },
    punti: { tipo: 'punti', min: 2, descrizione: 'I punti della linea: per una strada o una siepe, il suo asse' },
    chiusa: { tipo: 'booleano', predefinito: false, descrizione: 'true la chiude sul primo punto' },
    larghezza: { tipo: 'distanza', facoltativo: true, descrizione: 'La larghezza in metri, per le linee che ne hanno una; se manca, quella di partenza' },
    morbida: { tipo: 'booleano', facoltativo: true, descrizione: 'true fa passare una curva per i punti. Se manca lo è per i corsi d\'acqua e le curve di livello' },
    quota: { tipo: 'numero', min: -100000, facoltativo: true, descrizione: 'Solo per le curve di livello: la quota da scrivere sulla linea' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, quello consigliato (VERDE, STRADE, CONFINI, ...), creato se non c\'è' }
  },
  aiuto: {
    breve: 'Disegna una linea che rappresenta qualcosa: siepe, recinzione, strada, sentiero, ferrovia, corso d\'acqua, curva di livello, scarpata, confine.',
    passi: ['Scegli che cosa rappresenta.', 'Indica i punti uno dopo l\'altro, poi Invio. Per una strada o una siepe i punti sono il suo asse.'],
    opzioni: 'Larghezza: quanto è larga. Morbida o Spezzata: una curva per i punti, oppure tratti dritti. Quota: per le curve di livello. Chiudi: torna al primo punto. Indietro: toglie l\'ultimo punto.',
    esempio: 'TT Siepe 0;0 6;0 6;4 Invio',
    attenzione: 'L\'aspetto segue la scala: da vicino la forma vera, da lontano un segno, oltre una certa scala nulla. I segni sono convenzioni dell\'app, non quelli di una legenda ufficiale. Larghezze da verificare con le norme del luogo.'
  },
  esegui(ctx, { segno, punti, chiusa, larghezza, morbida, quota, lucido }) {
    const voce = LIB_LINEE[segno], soli = punti.filter((p, i) => !i || !pUguali(p, punti[i - 1]));
    if (soli.length < 2) throw erroreUtente('Servono almeno due punti diversi', 'argomento');
    if (chiusa && soli.length < 3) throw erroreUtente('Per chiudere servono almeno tre punti', 'argomento');
    if (larghezza && !voce.larghezza) throw erroreUtente(voce.titolo + ': non ha una larghezza', 'argomento');
    if (quota !== undefined && !voce.quota) throw erroreUtente('La quota vale solo per le curve di livello', 'argomento');
    const o = { tipo: 'tracciato', segno, punti: soli, chiusa, morbida: morbida === undefined ? !!voce.morbida : morbida, ...(voce.larghezza ? { larghezza: larghezza || voce.larghezza } : {}), ...(quota !== undefined ? { quota } : {}), ...libSulLucido(ctx, lucido, voce.lucido) };
    const lunga = libLunga(o.morbida ? libMorbida(soli, chiusa) : soli, chiusa), niente = !libFase(LIB_LINEE, segno, ctx.doc.scala);
    return { creati: [ctx.t.aggiungi(o)], lunghezza: arrotonda(lunga), messaggio: voce.titolo + ', ' + misura(lunga) + ' m' + (niente ? '. In scala 1:' + ctx.doc.scala + ' non si disegna' : '') };
  },
  *guida(ctx) {
    const segno = (yield chiedi.opzione('Che cosa rappresenta', Object.keys(LIB_LINEE).map(libMaiuscola), { predefinito: libMaiuscola(LIB_ULTIMI.segno) })).toLowerCase(), voce = LIB_LINEE[segno], punti = [];
    let larghezza = voce.larghezza || undefined, morbida = !!voce.morbida, quota, chiusa = false;
    for (;;) {
      const forma = altri => ({ tipo: 'tracciato', segno, punti: [...punti, ...altri], chiusa: false, morbida, ribalta: false, ...(larghezza ? { larghezza } : {}) });
      const opzioni = [...(voce.larghezza ? ['Larghezza'] : []), morbida ? 'Spezzata' : 'Morbida', ...(voce.quota ? ['Quota'] : []), ...(punti.length ? ['Indietro'] : []), ...(punti.length > 2 ? ['Chiudi'] : [])];
      const r = yield chiedi.punto(punti.length ? 'Punto successivo' : 'Primo punto', { opzioni, facoltativo: punti.length > 1, da: punti[punti.length - 1], anteprima: p => punti.length ? [forma([p])] : [] });
      if (r === null) break;
      if (r.opzione === 'Larghezza') larghezza = yield chiedi.distanza('Larghezza', { predefinito: larghezza });
      else if (r.opzione === 'Morbida') morbida = true;
      else if (r.opzione === 'Spezzata') morbida = false;
      else if (r.opzione === 'Quota') quota = yield chiedi.numero('Quota', { predefinito: LIB_ULTIMI.quota });
      else if (r.opzione === 'Indietro') punti.pop();
      else if (r.opzione === 'Chiudi') { chiusa = true; break; }
      else punti.push(r);
    }
    if (ctx.esegui({ segno, punti, chiusa, morbida, ...(larghezza ? { larghezza } : {}), ...(quota !== undefined ? { quota } : {}) })) Object.assign(LIB_ULTIMI, { segno }, quota !== undefined ? { quota } : {});
  }
});

// ---------- SUPERFICIE: prati, acqua, pavimentazioni, edifici ----------
comando({
  nome: 'superficie', sigla: 'SUP', titolo: 'Superficie', gruppo: 'esterni', ordine: 20,
  parametri: {
    superficie: { tipo: 'scelta', valori: Object.keys(LIB_SUPERFICI), predefinito: 'prato', descrizione: 'Che cosa rappresenta la superficie' },
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'I vertici del contorno' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'In alternativa ai punti: gli oggetti che fanno da contorno' },
    dentro: { tipo: 'punti', min: 1, facoltativo: true, descrizione: 'In alternativa: uno o più punti, ognuno dentro un\'area chiusa del disegno' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, quello consigliato, creato se non c\'è' }
  },
  aiuto: {
    breve: 'Riempie un contorno con il motivo di ciò che rappresenta: prato, bosco, acqua, ghiaia, autobloccanti, edificio.',
    passi: ['Scegli che cosa rappresenta.', 'Indica i vertici del contorno, poi Invio.'],
    opzioni: 'Interno: invece dei vertici basta un clic dentro un\'area già chiusa. Oggetti: si scelgono gli oggetti che fanno da contorno, come nel comando Tratteggio.',
    esempio: 'SUP Prato 0;0 6;0 6;4 0;4 Invio',
    attenzione: 'Il motivo cambia con la scala, e oltre una certa scala non si disegna. Il contorno non viene disegnato: se serve, si aggiunge con una polilinea. Con Interno e Oggetti segue il contorno quando cambia.'
  },
  esegui(ctx, { superficie, punti, oggetti, dentro, lucido }) {
    if (!punti && !oggetti && !dentro) throw erroreUtente('Servono i vertici del contorno, oppure gli oggetti che lo formano', 'argomento');
    const { aree } = disAree(ctx.doc, dentro ? { dentro } : oggetti ? { oggetti } : { punti }), voce = LIB_SUPERFICI[superficie], fase = voce.fasi[0];
    const dove = libSulLucido(ctx, lucido, voce.lucido), niente = !libFase(LIB_SUPERFICI, superficie, ctx.doc.scala), area = aree.reduce((s, a) => s + disAreaNetta(a), 0);
    // motivo e passo valgono per chi non conosce "superficie": sono quelli della prima fase, a 1:100
    const creati = aree.map(a => ctx.t.aggiungi({ tipo: 'tratteggio', ...a, superficie, motivo: fase.motivo, passo: arrotonda((fase.passo || 100) * (fase.carta ? 0.1 : 1)), angolo: 0, ...dove }));
    return { creati, area, messaggio: voce.titolo + ', ' + misura(area) + ' m²' + (niente ? '. In scala 1:' + ctx.doc.scala + ' non si disegna' : '') };
  },
  *guida(ctx) {
    const superficie = (yield chiedi.opzione('Che cosa rappresenta', Object.keys(LIB_SUPERFICI).map(libMaiuscola), { predefinito: libMaiuscola(LIB_ULTIMI.superficie) })).toLowerCase(), punti = [];
    for (;;) {
      const r = yield chiedi.punto(punti.length ? 'Vertice successivo' : 'Primo vertice', { opzioni: punti.length ? [] : ['Interno', 'Oggetti'], facoltativo: punti.length > 2, da: punti[punti.length - 1], anteprima: p => punti.length > 1 ? [{ tipo: 'tratteggio', contorno: [...punti, p], superficie, motivo: 'linee', passo: 0.5, angolo: 0 }, { tipo: 'polilinea', chiusa: true, punti: [...punti, p] }] : punti.length ? [{ tipo: 'linea', da: punti[0], a: p }] : [] });
      if (r === null) break;
      if (r.opzione) { const come = r.opzione === 'Interno' ? { dentro: (yield* disChiediAree(ctx)).dentro } : { oggetti: yield chiedi.selezione('Seleziona il contorno') }; if (ctx.esegui({ superficie, ...come })) LIB_ULTIMI.superficie = superficie; return; }
      punti.push(r);
    }
    if (ctx.esegui({ superficie, punti })) LIB_ULTIMI.superficie = superficie;
  }
});

// ---------- PUNTO QUOTATO ----------
comando({
  nome: 'puntoquotato', sigla: 'PQ', titolo: 'Punto quotato', gruppo: 'esterni', ordine: 30,
  parametri: {
    punto: { tipo: 'punto', descrizione: 'Dove sta il punto' },
    quota: { tipo: 'numero', min: -100000, descrizione: 'La quota in metri' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, TERRITORIO, creato se non c\'è' }
  },
  aiuto: {
    breve: 'Segna un punto con la sua quota altimetrica scritta accanto.',
    passi: ['Indica il punto.', 'Scrivi la quota. Il comando continua con il punto successivo, finché non premi Invio.'],
    esempio: 'PQ 3;2 12,50 Invio',
    attenzione: 'Il segno e la scritta hanno una misura fissa sulla carta. La quota è un dato scritto a mano: non si calcola dalle curve di livello.'
  },
  esegui(ctx, { punto, quota, lucido }) {
    return { creati: [ctx.t.aggiungi({ tipo: 'puntoquotato', pos: punto, quota, ...libSulLucido(ctx, lucido, 'TERRITORIO') })], messaggio: 'Quota ' + misura(quota) + ' in ' + coppia(punto) };
  },
  *guida(ctx) {
    for (let primo = true; ; primo = false) {
      const punto = yield chiedi.punto(primo ? 'Punto' : 'Punto successivo', { facoltativo: !primo });
      if (punto === null) return;
      const quota = yield chiedi.numero('Quota', { predefinito: LIB_ULTIMI.quota });
      if (ctx.esegui({ punto, quota })) LIB_ULTIMI.quota = quota;
    }
  }
});
