// COMANDI DEI SOTTOFONDI: mettere sotto il modello un'immagine, una pagina di PDF o un disegno collegato, portarlo in scala,
// allinearlo, ritagliarlo, ricalcarlo. Non toccano la pagina: si provano con node.
// Lavorano sui contenuti già letti (36-riferimenti.js, RIF_CONTENUTI): se un contenuto non è ancora pronto il comando lo dice,
// chiede alla pagina di leggerlo e non scrive nulla; chi chiama riprova. Tutte le sigle cominciano per SF.

gruppoComandi({ id: 'sottofondi', titolo: 'Sottofondi', ordine: 55 });

const RIF_QUALE = { tipo: 'testo', facoltativo: true, descrizione: 'Il sottofondo, per id (s12) o per nome; si può omettere se ce n\'è uno solo' };
const rifNumeri = s => misura(s.larghezza * s.scala) + ' x ' + misura(s.altezza * s.scala) + ' m';

// rifChiedi(ctx, 'Sottofondo da scalare', filtro): la richiesta comune a tutti i comandi guidati. Se nel pannello ce n'è uno scelto, o
// se ce n'è uno solo, non chiede nulla; altrimenti si fa clic sul sottofondo oppure se ne scrive l'id.
function* rifChiedi(ctx, messaggio, filtro = () => true) {
  const tutti = ctx.doc.sottofondi.filter(filtro);
  if (!tutti.length) { ctx.di(ctx.doc.sottofondi.length ? 'Nessun sottofondo adatto a questo comando' : 'Nel disegno non ci sono sottofondi: mettine uno con SF'); return null; }
  const scelto = tutti.find(s => s.id === ctx.lavoro.sottofondoScelto);
  if (scelto) return scelto.id;
  if (tutti.length === 1) return tutti[0].id;
  for (;;) {
    const r = yield chiedi.punto(messaggio + ': fai clic sul sottofondo', { opzioni: tutti.map(s => s.id) });
    if (r && r.opzione) return r.opzione;
    const sotto = [...tutti].reverse().find(s => rifTocca(s, r));
    if (sotto) return sotto.id;
    ctx.di('In quel punto non c\'è un sottofondo: ' + tutti.map(s => s.id + ' ' + s.nome).join(', '));
  }
}
// la sagoma di un sottofondo con dei campi cambiati: è l'anteprima dei comandi che lo muovono
const rifSagoma = (s, campi) => { try { return [{ tipo: 'polilinea', chiusa: true, punti: rifContorno({ ...s, ...campi }) }]; } catch (e) { return []; } };
// rifDisegnoTrova('Pianta terra' | 'dmy9...') -> l'id di un disegno dell'archivio, dal nome o dall'id
function rifDisegnoTrova(quale) {
  const cercato = String(quale).trim().toLowerCase();
  const letti = [...RIF_CONTENUTI.values()].filter(c => c.vivo && c.doc);
  const noti = [...letti.map(c => ({ id: c.chiave, nome: c.doc.nome })), ...(RIF_GANCI.disegni ? RIF_GANCI.disegni() : [])];
  const trovato = noti.find(d => d.id === quale) || noti.find(d => d.nome.toLowerCase() === cercato);
  if (!trovato) throw erroreUtente('Il disegno ' + quale + ' non è nell\'archivio' + (noti.length ? '. Ci sono: ' + [...new Set(noti.map(d => d.nome))].join(', ') : ''), 'argomento');
  return trovato.id;
}
// il lucido dei sottofondi: nasce la prima volta che serve
function rifLucidoDi(ctx, lucido) {
  if (lucido) return lucido;
  const presente = docLucido(ctx.doc, RIF_LUCIDO);
  return presente ? presente.id : ctx.t.lucido.aggiungi({ nome: RIF_LUCIDO, colore: 'grigio', penna: 0.18 });
}

// ---------- SOTTOFONDO: mette sotto il modello un contenuto già in archivio ----------
comando({
  nome: 'sottofondo', sigla: 'SF', alias: ['XREF'], titolo: 'Sottofondo', gruppo: 'sottofondi', ordine: 10,
  parametri: {
    allegato: { tipo: 'testo', facoltativo: true, descrizione: 'L\'id di un allegato dell\'archivio: un\'immagine, un PDF o un disegno tenuto in copia' },
    disegno: { tipo: 'testo', facoltativo: true, descrizione: 'In alternativa: nome o id di un altro disegno dell\'archivio, da collegare' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome del sottofondo; se manca, quello del file' },
    pos: { tipo: 'punto', facoltativo: true, descrizione: 'Dove mettere l\'angolo in basso a sinistra; per un disegno collegato, dove mettere la sua origine. Se manca: 0;0' },
    larghezza: { tipo: 'distanza', facoltativo: true, descrizione: 'Quanto deve essere largo nel disegno; se manca, la misura dedotta dal file' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'Di quanto ruotarlo' },
    opacita: { tipo: 'numero', facoltativo: true, min: 5, descrizione: 'Quanto si vede, da 5 a 100 per cento' },
    pagina: { tipo: 'numero', predefinito: 1, min: 1, descrizione: 'Per un PDF: la pagina' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido di cui segue la visibilità; se manca, il lucido SOTTOFONDI' },
    bloccato: { tipo: 'booleano', facoltativo: true, descrizione: 'true lo blocca subito: non si sposta e non si scala' }
  },
  aiuto: {
    breve: 'Mette sotto il disegno un\'immagine, una pagina di PDF o un altro disegno, da leggere o da ricalcare.',
    passi: ['Scegli File, Disegno o Allegato.', 'File: scegli un\'immagine, un PDF o un disegno dal computer. Disegno: scegli un altro disegno dell\'archivio.', 'Il sottofondo compare al centro della vista: portalo in scala con SFS.'],
    opzioni: 'File: un\'immagine, un PDF o un file di disegno dal computer. Disegno: un disegno dell\'archivio, collegato e riletto quando cambia. Allegato: un contenuto già in archivio, dal suo id.',
    esempio: 'SF File Invio',
    attenzione: 'Un file si può anche trascinare sul disegno, e un\'immagine copiata si incolla con Ctrl+V. La misura di partenza è dedotta dal file: va sempre verificata con due punti e una misura nota.'
  },
  esegui(ctx, { allegato, disegno, nome, pos, larghezza, angolo, opacita, pagina, lucido, bloccato }) {
    const doc = ctx.doc;
    if (!allegato === !disegno) throw erroreUtente('Sottofondo: serve un allegato oppure un disegno, uno dei due', 'argomento');
    if (opacita !== undefined && opacita > 100) throw erroreUtente('"opacita": va da 5 a 100', 'argomento');
    const chiave = disegno ? rifDisegnoTrova(disegno) : allegato;
    if (chiave === doc.id) throw erroreUtente('Un disegno non si collega a se stesso', 'ciclo');
    const c = rifPronto(chiave, pagina), dati = {};
    let misure, nota = '', scalaLetta = null;
    if (c.genere === 'immagine') { misure = rifMisureImmagine(c.largoPx, c.altoPx, doc.scala); nota = 'misura di partenza da verificare con SFS'; }
    else if (c.genere === 'pdf') {
      const pg = c.pagina[pagina];
      scalaLetta = pg.scala ? pg.scala.scala : null;
      misure = rifMisurePdf(pg.largoPt, pg.altoPt, scalaLetta || doc.scala);
      dati.pagina = pagina;
      nota = 'pagina ' + pagina + ' di ' + c.pagine + (pg.foglio ? ', foglio ' + pg.foglio : '') + (scalaLetta ? ', scala letta dal testo 1:' + scalaLetta + (pg.scala.incerta ? ' (ce ne sono altre)' : '') : ', scala non scritta: presa quella del disegno, 1:' + doc.scala) + ', da verificare con SFS';
    } else {
      if (rifCatena(chiave, doc.id)) throw erroreUtente('Riferimento circolare: ' + (c.nome || chiave) + ' collega già questo disegno', 'ciclo');
      const m = rifMisureDisegno(c.doc);
      misure = { larghezza: m.larghezza, altezza: m.altezza }; dati.origine = m.origine; dati.spenti = [];
      nota = disegno ? 'collegato: si rilegge quando cambia' : 'tenuto in copia';
    }
    const scala = larghezza ? larghezza / misure.larghezza : 1, dove = pos || [0, 0];
    // per un disegno collegato pos è il posto della sua origine: l'angolo in basso a sinistra sta più in là
    const angoloBasso = dati.origine ? matPunto(matComponi(matScala(scala), matRuota(angolo), matTrasla(dove[0], dove[1])), dati.origine) : dove;
    const id = ctx.t.sottofondo.aggiungi({ genere: c.genere, nome: (nome && nome.trim()) || c.nome || chiave, allegato: disegno ? null : chiave, disegno: disegno ? chiave : null,
      pos: angoloBasso, scala, angolo: aNorma(angolo), opacita: (opacita === undefined ? (c.genere === 'disegno' ? 60 : 50) : opacita) / 100, bloccato: !!bloccato,
      lucido: rifLucidoDi(ctx, lucido), ...misure, ...dati });
    const s = doc.sottofondi.find(v => v.id === id);
    return { sottofondo: id, genere: c.genere, larghezza: s.larghezza * s.scala, altezza: s.altezza * s.scala, scalaLetta, creati: [],
      messaggio: 'Sottofondo ' + id + ' messo: ' + s.nome + ', ' + rifNumeri(s) + (nota ? ', ' + nota : '') };
  },
  *guida(ctx) {
    const cosa = yield chiedi.opzione('Che cosa mettere sotto', ['File', 'Disegno', 'Allegato'], { predefinito: 'File' });
    if (cosa === 'Allegato') {
      const noti = RIF_GANCI.allegati ? RIF_GANCI.allegati() : [];
      if (noti.length) ctx.di('Allegati di questo disegno: ' + noti.map(a => a.id + ' ' + a.nome).join(', '));
      return void ctx.esegui({ allegato: yield chiedi.testo('Id dell\'allegato') });
    }
    if (RIF_GANCI.scegli) { RIF_GANCI.scegli(cosa === 'Disegno' ? 'disegno' : 'file'); return void ctx.di(cosa === 'Disegno' ? 'Scegli il disegno da collegare' : 'Scegli il file: immagine, PDF o disegno'); }
    if (cosa === 'Disegno') return void ctx.esegui({ disegno: yield chiedi.testo('Nome del disegno da collegare') });
    ctx.di('Qui non si può scegliere un file: indica un allegato o un disegno dell\'archivio');
  }
});

// ---------- SOTTOFONDI: l'elenco, per chi legge e per l'assistente ----------
comando({
  nome: 'sottofondi', sigla: 'SFL', titolo: 'Elenco dei sottofondi', gruppo: 'sottofondi', ordine: 20, solaLettura: true, subito: true,
  parametri: {},
  aiuto: {
    breve: 'Elenca i sottofondi del disegno con posizione, scala e stato, e gli allegati che si possono mettere sotto.',
    passi: ['Scrivi SFL e Invio: l\'elenco compare nella storia dei comandi.'],
    esempio: 'SFL Invio',
    attenzione: 'Le stesse cose si vedono nel pannello Sottofondi. L\'assistente usa questo comando per sapere che cosa c\'è sotto il disegno.'
  },
  esegui(ctx) {
    const sottofondi = ctx.doc.sottofondi.map(s => rifDescrivi(ctx.doc, s)), allegati = RIF_GANCI.allegati ? RIF_GANCI.allegati() : [];
    return { sottofondi, allegati, messaggio: sottofondi.length ? conta(sottofondi.length, 'sottofondo', 'sottofondi') + ': ' + sottofondi.map(s => s.id + ' ' + s.nome + ' (' + s.genere + ', ' + misura(s.larghezza) + ' x ' + misura(s.altezza) + ' m' + (s.bloccato ? ', bloccato' : '') + (s.visibile ? '' : ', nascosto') + ')').join('; ') : 'Nessun sottofondo in questo disegno' };
  }
});

// ---------- SCALA-SOTTOFONDO: due punti sul sottofondo e la distanza vera ----------
comando({
  nome: 'sottofondo-scala', sigla: 'SFS', alias: ['SCALA-SOTTOFONDO'], titolo: 'Scala il sottofondo', gruppo: 'sottofondi', ordine: 30,
  parametri: {
    sottofondo: RIF_QUALE,
    da: { tipo: 'punto', descrizione: 'Primo punto di una misura nota, indicato sul sottofondo' },
    a: { tipo: 'punto', descrizione: 'Secondo punto della stessa misura' },
    misura: { tipo: 'distanza', descrizione: 'La distanza vera fra i due punti' }
  },
  aiuto: {
    breve: 'Porta un sottofondo alla scala giusta: indichi due punti di cui conosci la distanza e scrivi la misura vera.',
    passi: ['Fai clic sul primo punto di una misura nota, per esempio un capo di una parete quotata.', 'Fai clic sul secondo punto.', 'Scrivi la distanza vera, per esempio 4,40, e Invio.'],
    esempio: 'SFS 1,20;0,80 7,35;0,80 4,40 Invio',
    attenzione: 'Il primo punto resta fermo, il resto si ingrandisce o si riduce intorno. Per indicare i punti con precisione ingrandisci e spegni SNAP e ORTO. Conviene scegliere la misura più lunga che c\'è. Si torna indietro con Annulla.'
  },
  esegui(ctx, { sottofondo, da, a, misura: vera }) {
    const s = rifLibero(rifSottofondo(ctx.doc, sottofondo)), campi = rifScalato(s, da, a, vera);
    ctx.t.sottofondo.cambia(s.id, { pos: campi.pos, scala: campi.scala });
    const dopo = ctx.doc.sottofondi.find(v => v.id === s.id);
    return { sottofondo: s.id, fattore: campi.fattore, larghezza: dopo.larghezza * dopo.scala, altezza: dopo.altezza * dopo.scala, cambiati: [],
      messaggio: 'Sottofondo ' + s.nome + ' in scala: la misura letta ' + misura(pDist(da, a)) + ' m ora vale ' + misura(vera) + ' m, il sottofondo misura ' + rifNumeri(dopo) };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da scalare', s => !s.bloccato);
    if (!id) return;
    const s = ctx.doc.sottofondi.find(v => v.id === id);
    const da = yield chiedi.punto('Primo punto di una misura nota, sul sottofondo');
    const a = yield chiedi.punto('Secondo punto', { anteprima: p => [{ tipo: 'linea', da, a: p }] });
    if (pUguali(da, a)) return void ctx.di('I due punti coincidono: comando chiuso');
    ctx.di('Fra i due punti il sottofondo misura ' + misura(pDist(da, a)) + ' m');
    const vera = yield chiedi.distanza('Distanza vera fra i due punti', { anteprima: () => [{ tipo: 'linea', da, a }] });
    ctx.esegui({ sottofondo: s.id, da, a, misura: vera });
  }
});

// ---------- ALLINEA: due coppie di punti ----------
comando({
  nome: 'sottofondo-allinea', sigla: 'SFA', alias: ['ALLINEA-SOTTOFONDO'], titolo: 'Allinea il sottofondo', gruppo: 'sottofondi', ordine: 40,
  parametri: {
    sottofondo: RIF_QUALE,
    da1: { tipo: 'punto', descrizione: 'Primo punto sul sottofondo' },
    a1: { tipo: 'punto', descrizione: 'Dove deve andare il primo punto' },
    da2: { tipo: 'punto', descrizione: 'Secondo punto sul sottofondo' },
    a2: { tipo: 'punto', descrizione: 'Dove deve andare il secondo punto' },
    scala: { tipo: 'booleano', predefinito: true, descrizione: 'true: scala il sottofondo perché anche il secondo punto arrivi a destinazione; false: solo sposta e ruota' }
  },
  aiuto: {
    breve: 'Sposta, ruota e scala un sottofondo perché due suoi punti vadano su due punti del disegno.',
    passi: ['Fai clic su un punto del sottofondo, poi sul punto del disegno su cui deve andare.', 'Fai lo stesso con un secondo punto.', 'Scegli se scalare: Sì porta anche il secondo punto a destinazione, No sposta e ruota soltanto.'],
    opzioni: 'Sì: sposta, ruota e scala. No: sposta e ruota, la scala resta quella di prima.',
    esempio: 'SFA 0;0 2;1 4,40;0 6,40;1 Sì Invio',
    attenzione: 'Serve per raddrizzare una scansione storta e per portare un rilievo sopra un disegno che c\'è già. Si torna indietro con Annulla.'
  },
  esegui(ctx, { sottofondo, da1, a1, da2, a2, scala }) {
    const s = rifLibero(rifSottofondo(ctx.doc, sottofondo)), campi = rifAllineato(s, da1, a1, da2, a2, scala);
    ctx.t.sottofondo.cambia(s.id, { pos: campi.pos, scala: campi.scala, angolo: campi.angolo });
    return { sottofondo: s.id, fattore: campi.fattore, giro: campi.giro, cambiati: [],
      messaggio: 'Sottofondo ' + s.nome + ' allineato: ruotato di ' + gradi(campi.giro) + (scala ? ', scalato di ' + misura(campi.fattore, 3) : '') };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da allineare', s => !s.bloccato);
    if (!id) return;
    const s = ctx.doc.sottofondi.find(v => v.id === id);
    const da1 = yield chiedi.punto('Primo punto sul sottofondo');
    const a1 = yield chiedi.punto('Dove deve andare', { anteprima: p => [{ tipo: 'linea', da: da1, a: p }, ...rifSagoma(s, rifSpostato(s, da1, p))] });
    const da2 = yield chiedi.punto('Secondo punto sul sottofondo', { anteprima: () => [{ tipo: 'linea', da: da1, a: a1 }] });
    const a2 = yield chiedi.punto('Dove deve andare', { anteprima: p => pUguali(p, a1) || pUguali(da1, da2) ? [] : [{ tipo: 'linea', da: da2, a: p }, ...rifSagoma(s, rifAllineato(s, da1, a1, da2, p, true))] });
    const scala = (yield chiedi.opzione('Scalare il sottofondo sui due punti', ['Sì', 'No'], { predefinito: 'Sì' })) === 'Sì';
    ctx.esegui({ sottofondo: s.id, da1, a1, da2, a2, scala });
  }
});

// ---------- sposta e ruota ----------
comando({
  nome: 'sottofondo-sposta', sigla: 'SFM', titolo: 'Sposta il sottofondo', gruppo: 'sottofondi', ordine: 50,
  parametri: { sottofondo: RIF_QUALE, da: { tipo: 'punto', descrizione: 'Punto di partenza' }, a: { tipo: 'punto', descrizione: 'Punto di arrivo' } },
  aiuto: {
    breve: 'Sposta un sottofondo da un punto a un altro.',
    passi: ['Indica il punto di partenza.', 'Indica il punto di arrivo, con un clic o con le coordinate: @2;0 lo sposta di 2 m a destra.'],
    esempio: 'SFM 0;0 @2;0 Invio',
    attenzione: 'Un sottofondo bloccato non si sposta: si sblocca dal pannello Sottofondi.'
  },
  esegui(ctx, { sottofondo, da, a }) {
    const s = rifLibero(rifSottofondo(ctx.doc, sottofondo));
    if (pUguali(da, a)) throw erroreUtente('I due punti coincidono: il sottofondo resta dov\'è', 'argomento');
    ctx.t.sottofondo.cambia(s.id, rifSpostato(s, da, a));
    return { sottofondo: s.id, cambiati: [], messaggio: 'Sottofondo ' + s.nome + ' spostato di ' + coppia(pMeno(a, da)) + ' m' };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da spostare', s => !s.bloccato);
    if (!id) return;
    const s = ctx.doc.sottofondi.find(v => v.id === id);
    const da = yield chiedi.punto('Punto di partenza');
    const a = yield chiedi.punto('Punto di arrivo', { da, anteprima: p => [{ tipo: 'linea', da, a: p }, ...rifSagoma(s, rifSpostato(s, da, p))] });
    ctx.esegui({ sottofondo: s.id, da, a });
  }
});
comando({
  nome: 'sottofondo-ruota', sigla: 'SFR', titolo: 'Ruota il sottofondo', gruppo: 'sottofondi', ordine: 60,
  parametri: { sottofondo: RIF_QUALE, centro: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto intorno a cui ruotare; se manca, il centro del sottofondo' }, angolo: { tipo: 'angolo', descrizione: 'Di quanto ruotare, in senso antiorario' } },
  aiuto: {
    breve: 'Ruota un sottofondo intorno a un punto.',
    passi: ['Indica il centro della rotazione.', 'Scrivi l\'angolo, oppure fai clic per indicarlo con il cursore.'],
    esempio: 'SFR 0;0 90 Invio',
    attenzione: 'Gli angoli sono in gradi, antiorari. Per raddrizzare una scansione storta è più comodo SFA, con due punti.'
  },
  esegui(ctx, { sottofondo, centro, angolo }) {
    const s = rifLibero(rifSottofondo(ctx.doc, sottofondo));
    ctx.t.sottofondo.cambia(s.id, rifRuotato(s, centro || rqCentro(rifIngombro(s)), angolo));
    return { sottofondo: s.id, cambiati: [], messaggio: 'Sottofondo ' + s.nome + ' ruotato di ' + gradi(angolo) };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da ruotare', s => !s.bloccato);
    if (!id) return;
    const s = ctx.doc.sottofondi.find(v => v.id === id);
    const centro = yield chiedi.punto('Centro della rotazione');
    const angolo = yield chiedi.angolo('Angolo', { da: centro, anteprima: p => pUguali(p, centro) ? [] : [{ tipo: 'linea', da: centro, a: p }, ...rifSagoma(s, rifRuotato(s, centro, pAngolo(centro, p)))] });
    ctx.esegui({ sottofondo: s.id, centro, angolo });
  }
});

// ---------- RITAGLIA: un riquadro, oppure via il ritaglio ----------
comando({
  nome: 'sottofondo-ritaglia', sigla: 'SFT', titolo: 'Ritaglia il sottofondo', gruppo: 'sottofondi', ordine: 70,
  parametri: {
    sottofondo: RIF_QUALE,
    da: { tipo: 'punto', facoltativo: true, descrizione: 'Primo angolo del riquadro da tenere' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Angolo opposto' },
    togli: { tipo: 'booleano', facoltativo: true, descrizione: 'true toglie il ritaglio e mostra di nuovo tutto' }
  },
  aiuto: {
    breve: 'Mostra solo un riquadro del sottofondo, nascondendo il resto.',
    passi: ['Indica un angolo del riquadro da tenere.', 'Indica l\'angolo opposto.'],
    opzioni: 'Togli: via il ritaglio, il sottofondo si vede di nuovo intero.',
    esempio: 'SFT 0;0 12;8 Invio',
    attenzione: 'Il ritaglio non cancella nulla: il contenuto resta intero in archivio.'
  },
  esegui(ctx, { sottofondo, da, a, togli }) {
    const s = rifLibero(rifSottofondo(ctx.doc, sottofondo));
    if (togli) {
      if (!s.ritaglio) throw erroreUtente('Il sottofondo ' + s.nome + ' non è ritagliato', 'vuoto');
      ctx.t.sottofondo.cambia(s.id, { ritaglio: null });
      return { sottofondo: s.id, cambiati: [], messaggio: 'Sottofondo ' + s.nome + ': ritaglio tolto' };
    }
    if (!da || !a) throw erroreUtente('Ritaglio: servono due angoli opposti, oppure togli', 'argomento');
    ctx.t.sottofondo.cambia(s.id, { ritaglio: rifRitaglio({ ...s, ritaglio: null }, da, a) });
    return { sottofondo: s.id, cambiati: [], messaggio: 'Sottofondo ' + s.nome + ' ritagliato' };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da ritagliare', s => !s.bloccato);
    if (!id) return;
    const s = ctx.doc.sottofondi.find(v => v.id === id);
    const da = yield chiedi.punto('Primo angolo del riquadro da tenere', { opzioni: s.ritaglio ? ['Togli'] : [] });
    if (da.opzione) return void ctx.esegui({ sottofondo: s.id, togli: true });
    const a = yield chiedi.punto('Angolo opposto', { anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
    ctx.esegui({ sottofondo: s.id, da, a });
  }
});

// ---------- IMPOSTA: tutto ciò che il pannello cambia passa da qui ----------
const RIF_ORDINI = ['sopra', 'sotto', 'in-cima', 'in-fondo'];
comando({
  nome: 'sottofondo-imposta', sigla: 'SFI', titolo: 'Imposta il sottofondo', gruppo: 'sottofondi', ordine: 80,
  parametri: {
    sottofondo: RIF_QUALE,
    opacita: { tipo: 'numero', facoltativo: true, min: 5, descrizione: 'Quanto si vede, da 5 a 100 per cento' },
    visibile: { tipo: 'booleano', facoltativo: true, descrizione: 'false lo nasconde' },
    bloccato: { tipo: 'booleano', facoltativo: true, descrizione: 'true impedisce di spostarlo, scalarlo e ritagliarlo' },
    ordine: { tipo: 'scelta', valori: RIF_ORDINI, facoltativo: true, descrizione: 'Fra i sottofondi: sopra e sotto lo spostano di un posto, in-cima e in-fondo del tutto' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Il nuovo nome' },
    pagina: { tipo: 'numero', facoltativo: true, min: 1, descrizione: 'Per un PDF: la pagina da mostrare' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido di cui segue la visibilità' },
    lucidoEsterno: { tipo: 'testo', facoltativo: true, descrizione: 'Per un disegno collegato: il nome di un suo lucido da accendere o spegnere' },
    acceso: { tipo: 'booleano', facoltativo: true, descrizione: 'Con lucidoEsterno: true lo mostra, false lo nasconde' },
    allegato: { tipo: 'testo', facoltativo: true, descrizione: 'Collega di nuovo il sottofondo a un altro allegato dello stesso genere' }
  },
  aiuto: {
    breve: 'Cambia opacità, visibilità, blocco, ordine, nome o pagina di un sottofondo, e accende o spegne i lucidi di un disegno collegato.',
    passi: ['Scegli che cosa cambiare: Opacità, Visibile, Bloccato, Ordine, Nome, Pagina.', 'Scrivi o scegli il nuovo valore.'],
    opzioni: 'Opacità: da 5 a 100. Ordine: Sopra, Sotto, In-cima, In-fondo, fra i sottofondi. Pagina: per i PDF con più pagine.',
    esempio: 'SFI Opacità 30 Invio',
    attenzione: 'Gli stessi gesti stanno nel pannello Sottofondi. Ogni cambiamento è un passo di Annulla.'
  },
  esegui(ctx, { sottofondo, opacita, visibile, bloccato, ordine, nome, pagina, lucido, lucidoEsterno, acceso, allegato }) {
    const doc = ctx.doc, s = rifSottofondo(doc, sottofondo), campi = {}, fatto = [];
    if (opacita !== undefined) { if (opacita > 100) throw erroreUtente('"opacita": va da 5 a 100', 'argomento'); campi.opacita = opacita / 100; fatto.push('opacità ' + Math.round(opacita) + ' per cento'); }
    if (visibile !== undefined) { campi.visibile = visibile; fatto.push(visibile ? 'visibile' : 'nascosto'); }
    if (bloccato !== undefined) { campi.bloccato = bloccato; fatto.push(bloccato ? 'bloccato' : 'sbloccato'); }
    if (nome !== undefined) { if (!nome.trim()) throw erroreUtente('Il nome non può essere vuoto', 'argomento'); campi.nome = nome.trim(); fatto.push('ora si chiama ' + nome.trim()); }
    if (lucido !== undefined) { campi.lucido = lucido; fatto.push('sul lucido ' + docLucido(doc, lucido).nome); }
    if (pagina !== undefined) {
      if (s.genere !== 'pdf') throw erroreUtente('Solo un PDF ha le pagine', 'argomento');
      const c = rifPronto(rifChiave(s), pagina), prima = c.pagina[s.pagina], dopo = c.pagina[pagina], k = prima ? s.larghezza / prima.largoPt : rifMisurePdf(1, 1, doc.scala).larghezza;
      Object.assign(campi, { pagina, larghezza: dopo.largoPt * k, altezza: dopo.altoPt * k, ritaglio: null });
      fatto.push('pagina ' + pagina + ' di ' + c.pagine);
    }
    if (allegato !== undefined) {
      const c = rifPronto(allegato, s.genere === 'pdf' ? s.pagina : undefined);
      if (c.genere !== s.genere) throw erroreUtente('L\'allegato è di un altro genere (' + c.genere + '): qui serve ' + s.genere, 'argomento');
      Object.assign(campi, { allegato, disegno: null });
      if (c.genere === 'immagine') campi.altezza = s.larghezza * c.altoPx / c.largoPx;
      fatto.push('collegato di nuovo a ' + (c.nome || allegato));
    }
    if (lucidoEsterno !== undefined) {
      if (s.genere !== 'disegno') throw erroreUtente('Solo un disegno collegato ha i suoi lucidi', 'argomento');
      const c = rifContenuto(s), suo = c && c.doc && docLucido(c.doc, lucidoEsterno);
      if (!suo) throw erroreUtente('Il riferimento ' + s.nome + ' non ha un lucido ' + lucidoEsterno, 'argomento');
      const spenti = new Set(s.spenti || []), mostra = acceso === undefined ? spenti.has(suo.nome) : acceso;
      if (mostra) spenti.delete(suo.nome); else spenti.add(suo.nome);
      campi.spenti = [...spenti]; fatto.push('lucido ' + suo.nome + (mostra ? ' acceso' : ' spento'));
    }
    if (Object.keys(campi).length) ctx.t.sottofondo.cambia(s.id, campi);
    if (ordine !== undefined) {
      const posto = doc.sottofondi.findIndex(v => v.id === s.id), ultimo = doc.sottofondi.length - 1;
      const nuovo = { sopra: Math.min(ultimo, posto + 1), sotto: Math.max(0, posto - 1), 'in-cima': ultimo, 'in-fondo': 0 }[ordine];
      if (nuovo !== posto) { const voce = doc.sottofondi[posto]; ctx.t.op({ su: 'sottofondi', fa: 'togli', id: s.id }); ctx.t.op({ su: 'sottofondi', fa: 'aggiungi', voce, indice: nuovo }); }
      fatto.push(nuovo === posto ? 'già ' + (nuovo === ultimo ? 'sopra' : 'sotto') + ' a tutti gli altri' : { sopra: 'portato sopra di un posto', sotto: 'portato sotto di un posto', 'in-cima': 'portato sopra a tutti', 'in-fondo': 'portato sotto a tutti' }[ordine]);
    }
    if (!fatto.length) throw erroreUtente('Sottofondo: manca che cosa cambiare (opacita, visibile, bloccato, ordine, nome, pagina, lucido, lucidoEsterno, allegato)', 'argomento');
    return { sottofondo: s.id, cambiati: [], messaggio: 'Sottofondo ' + s.nome + ': ' + fatto.join(', ') };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da impostare');
    if (!id) return;
    const s = ctx.doc.sottofondi.find(v => v.id === id);
    const cosa = yield chiedi.opzione('Che cosa cambiare', ['Opacità', 'Visibile', 'Bloccato', 'Ordine', 'Nome', ...(s.genere === 'pdf' ? ['Pagina'] : [])]);
    if (cosa === 'Opacità') ctx.esegui({ sottofondo: id, opacita: yield chiedi.numero('Opacità, da 5 a 100', { predefinito: Math.round(s.opacita * 100), min: 5 }) });
    else if (cosa === 'Ordine') ctx.esegui({ sottofondo: id, ordine: (yield chiedi.opzione('Ordine fra i sottofondi', ['Sopra', 'Sotto', 'In-cima', 'In-fondo'])).toLowerCase() });
    else if (cosa === 'Nome') ctx.esegui({ sottofondo: id, nome: yield chiedi.testo('Nuovo nome') });
    else if (cosa === 'Pagina') ctx.esegui({ sottofondo: id, pagina: yield chiedi.numero('Pagina', { predefinito: s.pagina, min: 1 }) });
    else ctx.esegui({ sottofondo: id, [cosa.toLowerCase()]: (yield chiedi.opzione(cosa, ['Sì', 'No'])) === 'Sì' });
  }
});

// ---------- TOGLI ----------
comando({
  nome: 'sottofondo-togli', sigla: 'SFX', titolo: 'Togli il sottofondo', gruppo: 'sottofondi', ordine: 90,
  parametri: { sottofondo: RIF_QUALE },
  aiuto: {
    breve: 'Toglie un sottofondo dal disegno.',
    passi: ['Indica il sottofondo, se ce n\'è più d\'uno.'],
    esempio: 'SFX Invio',
    attenzione: 'Si torna indietro con Annulla: il contenuto resta in archivio.'
  },
  esegui(ctx, { sottofondo }) {
    const s = rifSottofondo(ctx.doc, sottofondo);
    ctx.t.sottofondo.togli(s.id);
    if (ctx.lavoro.sottofondoScelto === s.id) ctx.lavoro.sottofondoScelto = null;
    return { sottofondo: s.id, tolti: [], messaggio: 'Sottofondo ' + s.nome + ' tolto' };
  },
  *guida(ctx) { const id = yield* rifChiedi(ctx, 'Sottofondo da togliere'); if (id) ctx.esegui({ sottofondo: id }); }
});

// ---------- INQUADRA: la vista va sul sottofondo ----------
comando({
  nome: 'sottofondo-inquadra', sigla: 'SFQ', titolo: 'Inquadra il sottofondo', gruppo: 'sottofondi', ordine: 100, solaLettura: true,
  parametri: { sottofondo: RIF_QUALE },
  aiuto: {
    breve: 'Porta la vista su un sottofondo, tutto intero.',
    passi: ['Indica il sottofondo, se ce n\'è più d\'uno.'],
    esempio: 'SFQ Invio',
    attenzione: 'Zoom Estensioni guarda solo gli oggetti del disegno: un sottofondo lontano si ritrova con questo comando.'
  },
  esegui(ctx, { sottofondo }) {
    const s = rifSottofondo(ctx.doc, sottofondo);
    vistaInquadra(ctx.vista, rifIngombro(s));
    notizia('vista');
    return { sottofondo: s.id };
  },
  *guida(ctx) { const id = yield* rifChiedi(ctx, 'Sottofondo da inquadrare'); if (id) ctx.esegui({ sottofondo: id }); }
});

// ---------- RICARICA: un disegno collegato si rilegge ----------
comando({
  nome: 'sottofondo-ricarica', sigla: 'SFC', titolo: 'Ricarica il riferimento', gruppo: 'sottofondi', ordine: 110,
  parametri: { sottofondo: RIF_QUALE, rileggi: { tipo: 'booleano', predefinito: true, descrizione: 'false: non rilegge l\'origine, aggiorna solo le misure del riferimento a ciò che è già stato letto' } },
  aiuto: {
    breve: 'Rilegge un disegno collegato dalla sua origine e ne aggiorna l\'ingombro.',
    passi: ['Indica il riferimento, se ce n\'è più d\'uno.'],
    esempio: 'SFC Invio',
    attenzione: 'Un disegno dell\'archivio si rilegge già da solo quando viene salvato. Un file tenuto in copia non si rilegge: va collegato di nuovo scegliendo il file dal pannello Sottofondi.'
  },
  esegui(ctx, { sottofondo, rileggi }) {
    const s = rifSottofondo(ctx.doc, sottofondo);
    if (s.genere !== 'disegno') throw erroreUtente('Solo un disegno collegato si ricarica', 'argomento');
    const partito = rileggi && s.disegno && RIF_GANCI.ricarica ? (RIF_GANCI.ricarica(s.disegno, s.id), true) : false;
    const c = rifContenuto(s);
    if (!c || c.stato !== 'pronto') { if (partito) return { sottofondo: s.id, messaggio: 'Riferimento ' + s.nome + ': rilettura avviata' }; return void rifPronto(rifChiave(s)); }
    // l'ingombro è cambiato: origine e misure si aggiornano, e la posizione si corregge perché nulla si sposti nel disegno
    const m = rifMisureDisegno(c.doc), vecchia = ePunto(s.origine) ? s.origine : m.origine;
    if (!pUguali(vecchia, m.origine) || Math.abs(m.larghezza - s.larghezza) > 1e-9 || Math.abs(m.altezza - s.altezza) > 1e-9)
      ctx.t.sottofondo.cambia(s.id, { origine: m.origine, larghezza: m.larghezza, altezza: m.altezza, pos: matPunto(rifMatrice({ ...s, origine: vecchia }), m.origine) });
    return { sottofondo: s.id, cambiati: [], messaggio: 'Riferimento ' + s.nome + (partito ? ': rilettura avviata' : ': ' + conta(c.doc.oggetti.length, 'oggetto', 'oggetti') + ', ' + misura(m.larghezza * s.scala) + ' x ' + misura(m.altezza * s.scala) + ' m') };
  },
  *guida(ctx) { const id = yield* rifChiedi(ctx, 'Riferimento da ricaricare', s => s.genere === 'disegno'); if (id) ctx.esegui({ sottofondo: id }); }
});

// ---------- UNISCI: il riferimento diventa oggetti veri ----------
comando({
  nome: 'sottofondo-unisci', sigla: 'SFU', alias: ['UNISCI-RIFERIMENTO', 'XBIND'], titolo: 'Unisci il riferimento', gruppo: 'sottofondi', ordine: 120,
  parametri: {
    sottofondo: RIF_QUALE,
    lucidi: { tipo: 'scelta', valori: ['prefisso', 'uniti'], predefinito: 'prefisso', descrizione: 'prefisso: i lucidi del riferimento entrano come NOME-LUCIDO; uniti: finiscono sui lucidi con lo stesso nome' }
  },
  aiuto: {
    breve: 'Trasforma un disegno collegato in oggetti veri di questo disegno, e toglie il collegamento.',
    passi: ['Indica il riferimento, se ce n\'è più d\'uno.', 'Scegli come trattare i lucidi: Prefisso o Uniti.'],
    opzioni: 'Prefisso: ogni lucido del riferimento diventa un lucido nuovo, con il nome del riferimento davanti. Uniti: gli oggetti vanno sui lucidi che hanno lo stesso nome, creati se mancano.',
    esempio: 'SFU Prefisso Invio',
    attenzione: 'Entrano solo gli oggetti dei lucidi accesi del riferimento, compresi quelli dei riferimenti che contiene. I blocchi entrano con il nome del riferimento davanti. Dopo l\'unione il disegno non segue più i cambiamenti dell\'origine. È un passo solo di Annulla.'
  },
  esegui(ctx, { sottofondo, lucidi }) {
    const s = rifSottofondo(ctx.doc, sottofondo);
    if (s.genere !== 'disegno') throw erroreUtente('Solo un disegno collegato si unisce. Per un PDF con tracciati c\'è SFV', 'argomento');
    rifPronto(rifChiave(s));
    const esito = rifUnisci(ctx.t, ctx.doc, s, lucidi);
    if (ctx.lavoro.sottofondoScelto === s.id) ctx.lavoro.sottofondoScelto = null;
    return { ...esito, messaggio: 'Riferimento ' + s.nome + ' unito: ' + conta(esito.creati.length, 'oggetto', 'oggetti') + ' su ' + conta(esito.lucidi.length, 'lucido', 'lucidi') +
      (esito.blocchi.length ? ', ' + conta(esito.blocchi.length, 'blocco', 'blocchi') : '') + (esito.saltati ? ', ' + conta(esito.saltati, 'oggetto non convertito', 'oggetti non convertiti') : '') + (esito.avvisi.length ? '. ' + esito.avvisi.join('; ') : '') };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Riferimento da unire', s => s.genere === 'disegno');
    if (!id) return;
    ctx.esegui({ sottofondo: id, lucidi: (yield chiedi.opzione('Lucidi del riferimento', ['Prefisso', 'Uniti'], { predefinito: 'Prefisso' })).toLowerCase() });
  }
});

// ---------- ESTRAI-VETTORI: i tracciati di un PDF diventano oggetti ----------
const RIF_TETTO_OGGETTI = 30000;
comando({
  nome: 'sottofondo-vettori', sigla: 'SFV', alias: ['ESTRAI-VETTORI'], titolo: 'Estrai i vettori dal PDF', gruppo: 'sottofondi', ordine: 130,
  parametri: {
    sottofondo: RIF_QUALE,
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui mettere gli oggetti; se manca, quello corrente' },
    da: { tipo: 'punto', facoltativo: true, descrizione: 'Primo angolo della zona da estrarre; senza zona, tutta la pagina' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Angolo opposto della zona' },
    riempimenti: { tipo: 'booleano', facoltativo: true, descrizione: 'true prende anche i contorni delle figure piene (campiture, lettere tracciate)' },
    testi: { tipo: 'booleano', facoltativo: true, descrizione: 'true porta anche le scritte del PDF come testi' }
  },
  aiuto: {
    breve: 'Trasforma linee e curve di un PDF vettoriale in linee e polilinee del disegno, sul lucido scelto.',
    passi: ['Indica il PDF, se c\'è più di un sottofondo.', 'Scrivi il lucido su cui mettere gli oggetti, o Invio per quello corrente.', 'Indica due angoli della zona da estrarre, oppure Tutto.'],
    opzioni: 'Tutto: l\'intera pagina, dentro il ritaglio se c\'è.',
    esempio: 'SFV MURI Tutto Invio',
    attenzione: 'Prima porta il PDF in scala: gli oggetti nascono dove il sottofondo sta in quel momento. Le curve diventano polilinee; spessori, colori, tratteggi e lucidi del PDF non si leggono, e tutto finisce su un lucido solo. Un PDF fatto da una scansione non ha tracciati: si ricalca a mano. È un passo solo di Annulla.'
  },
  esegui(ctx, { sottofondo, lucido, da, a, riempimenti, testi }) {
    const s = rifSottofondo(ctx.doc, sottofondo);
    if (s.genere !== 'pdf') throw erroreUtente('I vettori si estraggono solo da un PDF', 'argomento');
    const chiave = rifChiave(s), pagina = rifPronto(chiave, s.pagina).pagina[s.pagina];
    if (!pagina.tracciati) { if (RIF_GANCI.prepara) RIF_GANCI.prepara(chiave, s.pagina, { vettori: true }); throw erroreUtente('I tracciati del PDF si stanno ancora leggendo: riprova fra un momento', 'non-pronto'); }
    if (!!da !== !!a) throw erroreUtente('La zona ha bisogno di due angoli opposti', 'argomento');
    const oggetti = rifVettori(s, pagina, { zona: da ? rqDaPunti([da, a]) : null, riempimenti, testi });
    if (!oggetti.length) throw erroreUtente(pagina.tracciati.length ? 'Nella zona indicata non ci sono tracciati interi' : 'Questa pagina non ha tracciati: è una scansione, si ricalca a mano', 'vuoto');
    if (oggetti.length > RIF_TETTO_OGGETTI) throw erroreUtente('Sono ' + oggetti.length + ' oggetti, troppi in una volta (al massimo ' + RIF_TETTO_OGGETTI + '): indica una zona con da e a', 'troppi');
    const creati = oggetti.map(o => ctx.t.aggiungi({ ...o, ...(lucido ? { lucido } : {}) }));
    const quante = tipo => oggetti.filter(o => o.tipo === tipo).length, l = docLucido(ctx.doc, lucido || ctx.doc.corrente);
    return { creati, sottofondo: s.id, troncato: !!pagina.troncato,
      messaggio: conta(creati.length, 'oggetto estratto', 'oggetti estratti') + ' dal PDF sul lucido ' + l.nome + ': ' + conta(quante('linea'), 'linea', 'linee') + ', ' + conta(quante('polilinea'), 'polilinea', 'polilinee') +
        (quante('testo') ? ', ' + conta(quante('testo'), 'testo', 'testi') : '') + (pagina.troncato ? '. La pagina ha più tracciati di quanti se ne leggono: il resto manca' : '') };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'PDF da cui estrarre', s => s.genere === 'pdf');
    if (!id) return;
    const lucido = yield chiedi.testo('Lucido su cui mettere gli oggetti', { predefinito: docLucido(ctx.doc, ctx.doc.corrente).nome });
    const da = yield chiedi.punto('Primo angolo della zona da estrarre', { opzioni: ['Tutto'], facoltativo: true });
    if (da === null || da.opzione) return void ctx.esegui({ sottofondo: id, lucido });
    const a = yield chiedi.punto('Angolo opposto', { anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
    ctx.esegui({ sottofondo: id, lucido, da, a });
  }
});

// ---------- IMMAGINE DI UNA ZONA: ciò che l'assistente guarda per ricalcare ----------
comando({
  nome: 'sottofondo-immagine', sigla: 'SFZ', titolo: 'Immagine di una zona', gruppo: 'sottofondi', ordine: 140, solaLettura: true,
  parametri: {
    sottofondo: RIF_QUALE,
    da: { tipo: 'punto', facoltativo: true, descrizione: 'Primo angolo della zona, nelle coordinate del disegno; senza zona, tutto il sottofondo' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Angolo opposto della zona' },
    lato: { tipo: 'numero', predefinito: 1024, min: 64, descrizione: 'Il lato lungo dell\'immagine, in pixel (al massimo 2000)' },
    disegno: { tipo: 'booleano', facoltativo: true, descrizione: 'true disegna sopra anche gli oggetti del disegno, per controllare un ricalco' }
  },
  aiuto: {
    breve: 'Dà l\'immagine di una zona del sottofondo con le sue coordinate, da guardare per ricalcare.',
    passi: ['Indica due angoli della zona, oppure Invio per tutto il sottofondo.'],
    esempio: 'SFZ 0;0 6;4 Invio',
    attenzione: 'Serve soprattutto all\'assistente: l\'esito porta l\'immagine, il riquadro in metri e quanti pixel vale un metro, così un punto visto nell\'immagine diventa un punto del disegno. Per un PDF la prima risposta può essere sgranata: una seconda chiamata sulla stessa zona è nitida.'
  },
  esegui(ctx, { sottofondo, da, a, lato, disegno }) {
    const s = rifSottofondo(ctx.doc, sottofondo);
    if (!!da !== !!a) throw erroreUtente('La zona ha bisogno di due angoli opposti', 'argomento');
    rifPronto(rifChiave(s), s.genere === 'pdf' ? s.pagina : undefined);
    if (!RIF_GANCI.immagine) throw erroreUtente('L\'immagine di una zona si ottiene solo con l\'app aperta', 'no');
    const tutto = rifIngombro(s), zona = da ? rqDaPunti([da, a]) : tutto;
    if (zona.x2 - zona.x1 < 1e-6 || zona.y2 - zona.y1 < 1e-6) throw erroreUtente('La zona ha bisogno di due angoli opposti', 'argomento');
    const esito = RIF_GANCI.immagine(ctx.lavoro, s, zona, Math.min(2000, Math.round(lato)), !!disegno);
    return { sottofondo: s.id, ...esito, messaggio: 'Immagine di ' + s.nome + ': ' + esito.largo + ' x ' + esito.alto + ' pixel, da ' + coppia(esito.da) + ' a ' + coppia(esito.a) + ' m' + (esito.nitida ? '' : ', sgranata: ripeti per averla nitida') };
  },
  *guida(ctx) {
    const id = yield* rifChiedi(ctx, 'Sottofondo da guardare');
    if (!id) return;
    const da = yield chiedi.punto('Primo angolo della zona', { opzioni: ['Tutto'], facoltativo: true });
    if (da === null || da.opzione) return void ctx.esegui({ sottofondo: id });
    const a = yield chiedi.punto('Angolo opposto', { anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [da, [p[0], da[1]], p, [da[0], p[1]]] }] });
    ctx.esegui({ sottofondo: id, da, a });
  }
});
