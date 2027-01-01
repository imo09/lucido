// COMANDO DEGLI STILI DI QUOTA: crearli, cambiarli, sceglierli, darli alle quote. Le funzioni qui non toccano la pagina: si provano con node (prove/disegno-stili.test.mjs).
// Il modello sta in 32-disegno-quote-stili.js, la finestra in 63-disegno-stili-finestra.js.

const DIS_PAGINA = { stili: null };   // la pagina ci mette la funzione che apre la finestra degli stili
const DIS_SEGNI_SCELTA = ['tratto', 'freccia', 'aperta', 'punto', 'nessuno'];   // come si scelgono: la freccia aperta nel disegno è una freccia con aperta: true
const disSegnoScelto = s => (s.segno === 'freccia' && s.aperta ? 'aperta' : s.segno);
const disSegnoCampi = segno => (segno === 'aperta' ? { segno: 'freccia', aperta: true } : { segno, aperta: undefined });
// i titoli dei campi facoltativi, per la finestra e per il dialogo; gli stessi nomi sono i parametri del comando
const DIS_STILE_TITOLI = { segnoLungo: 'Lunghezza del segno', segnoPenna: 'Spessore del segno', prosegue: 'Linea oltre il tratto', penna: 'Spessore della linea', colore: 'Colore della linea', pennaRif: 'Spessore dei riferimenti', coloreRif: 'Colore dei riferimenti',
  oltre: 'Riferimenti oltre la linea', distacco: 'Distacco dall\'oggetto', lungoRif: 'Lunghezza fissa', stacco: 'Distanza del testo', prefisso: 'Prefisso', suffisso: 'Suffisso', coloreTesto: 'Colore del testo' };
// ciò che, cambiando, può spostare i testi di una fila
const DIS_STILE_INGOMBRA = ['altezzaCarta', 'segno', 'aperta', 'segnoLungo', 'oltre', 'stacco', 'unita', 'decimali', 'prefisso', 'suffisso'];

// disStileCambia(ctx, vecchio, nuovo, corrente) -> quante quote senza stile l'hanno preso: scrive lo stile al posto di quello di prima (null: è nuovo)
function disStileCambia(ctx, vecchio, nuovo, corrente) {
  const scritti = disStiliScritti(ctx.doc), pulito = Object.fromEntries(Object.entries(nuovo).filter(([, v]) => v !== undefined));
  disScriviStili(ctx, scritti.some(s => vecchio && s.nome === vecchio.nome) ? scritti.map(s => (s.nome === vecchio.nome ? pulito : s)) : [...scritti, pulito], corrente);
  const prese = nuovo.nome === DIS_OBLIQUO ? disQuoteCambia(ctx, disPrendeObliquo) : 0;
  if (vecchio && DIS_STILE_INGOMBRA.some(k => vecchio[k] !== pulito[k])) disSistema(ctx, ctx.doc.oggetti.filter(o => o.tipo === 'quota' && o.stile === nuovo.nome).map(o => o.id), true);
  return prese;
}
const disPrese = n => (n ? '. ' + conta(n, 'quota già disegnata lo prende', 'quote già disegnate lo prendono') : '');
const disStileDetto = s => disSegnoScelto(s).replace('aperta', 'freccia aperta') + ', ' + misura(s.altezzaCarta) + ' mm, ' + s.unita + ', ' + conta(s.decimali, 'decimale', 'decimali');

const DIS_MM = (min, max, descrizione) => ({ tipo: 'numero', min, max, facoltativo: true, descrizione });
const disMmDi = (campo, descrizione) => DIS_MM(DIS_STILE_CAMPI[campo].min, DIS_STILE_CAMPI[campo].max, descrizione);
comando({
  nome: 'stilequota', sigla: 'DST', alias: ['DIMSTYLE'], titolo: 'Stili di quota', gruppo: 'annota', icona: 'stilequota', ordine: 27, tavolozza: 'altri',
  parametri: {
    azione: { tipo: 'scelta', valori: ['imposta', 'cambia', 'corrente', 'applica', 'rinomina', 'duplica', 'elimina'], predefinito: 'imposta', descrizione: 'imposta: crea o cambia lo stile e lo rende corrente; cambia: il corrente resta; corrente: vale per le quote nuove; applica: lo dà agli oggetti' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Tratto obliquo e Frecce ci sono sempre' },
    nuovo: { tipo: 'testo', facoltativo: true, descrizione: 'Con rinomina e duplica' },
    carta: { ...DIS_CARTA, max: 50, descrizione: 'Altezza del testo' },
    segno: { tipo: 'scelta', valori: DIS_SEGNI_SCELTA, facoltativo: true, descrizione: 'aperta: freccia senza riempimento' },
    segnoLungo: disMmDi('segnoLungo', 'Lunghezza del segno'),
    segnoPenna: disMmDi('segnoPenna', 'Spessore del segno'),
    prosegue: disMmDi('prosegue', 'Linea di quota oltre il tratto'),
    penna: disMmDi('penna', 'Spessore della linea di quota'),
    colore: { tipo: 'testo', facoltativo: true, descrizione: 'Un inchiostro: linea e segno' },
    pennaRif: disMmDi('pennaRif', 'Spessore delle linee di riferimento'),
    coloreRif: { tipo: 'testo', facoltativo: true, descrizione: 'Il loro colore' },
    oltre: disMmDi('oltre', 'Quanto passano la linea di quota'),
    distacco: disMmDi('distacco', 'Quanto stanno staccate dall\'oggetto'),
    lungoRif: disMmDi('lungoRif', 'La loro lunghezza, se fissa'),
    stacco: disMmDi('stacco', 'Fra linea e testo'),
    unita: { tipo: 'scelta', valori: Object.keys(DIS_UNITA), facoltativo: true, descrizione: 'Unità della misura' },
    decimali: { tipo: 'numero', min: 0, max: 3, facoltativo: true, descrizione: 'Da 0 a 3' },
    prefisso: { tipo: 'testo', facoltativo: true, descrizione: 'Prima della misura' },
    suffisso: { tipo: 'testo', facoltativo: true, descrizione: 'Dopo, per esempio " cm"' },
    coloreTesto: { tipo: 'testo', facoltativo: true, descrizione: 'Colore del testo' },
    togli: { tipo: 'testo', facoltativo: true, descrizione: 'Argomenti da riportare al valore automatico, separati da virgole' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Con applica: le quote' }
  },
  aiuto: {
    breve: 'Crea, cambia e sceglie gli stili di quota. Le misure sono in millimetri sulla carta; quelle che mancano seguono l\'altezza del testo.',
    passi: ['Scegli che cosa fare. Finestra apre tutti gli stili con la loro anteprima.', 'Scegli o scrivi il nome dello stile.', 'Con Imposta: segno, altezza in millimetri, unità e decimali, poi le altre misure. Invio a vuoto per finire.'],
    opzioni: 'Segni: Tratto a 45 gradi, Freccia, Aperta, Punto, Nessuno. Applica vale per le quote selezionate. Elimina, su uno stile pronto, lo riporta com\'era.',
    esempio: 'DST Imposta Esecutivo Freccia 2 cm 0 Invio',
    attenzione: 'Cambiando uno stile cambiano le sue quote; una con un\'altezza sua la tiene. Le quote di uno stile eliminato diventano Tratto obliquo.'
  },
  esegui(ctx, { azione, nome, nuovo, carta, segno, unita, decimali, togli, oggetti, ...altri }) {
    const doc = ctx.doc, pulito = (nome || '').trim(), c = disStileTrova(doc, pulito), serve = () => { if (!pulito) throw erroreUtente('Scrivi il nome dello stile', 'argomento'); if (!c) throw erroreUtente('Lo stile di quota ' + pulito + ' non c\'è. Ci sono: ' + disStili(doc).map(s => s.nome).join(', ')); return c; };
    const libero = n => { const x = (n || '').trim(); if (!x) throw erroreUtente('Scrivi il nome nuovo', 'argomento'); if (x.length > 40) throw erroreUtente('Il nome di uno stile ha al massimo 40 caratteri', 'argomento'); if (disStileTrova(doc, x)) throw erroreUtente('Lo stile di quota ' + x + ' c\'è già', 'argomento'); return x; };
    if (azione === 'imposta' || azione === 'cambia') {
      if (azione === 'cambia' || !pulito) serve();
      if (decimali !== undefined && !Number.isInteger(decimali)) throw erroreUtente('I decimali sono un numero intero da 0 a 3', 'argomento');
      const campi = Object.fromEntries(Object.entries(altri).filter(([, v]) => v !== undefined));
      for (const [k, v] of Object.entries(campi)) if (v === '') campi[k] = undefined; else if (!disStileCampo(k, v)) throw erroreUtente(DIS_STILE_TITOLI[k] + ': ' + (DIS_STILE_CAMPI[k].genere === 'colore' ? v + ' non è un colore. Ci sono: ' + INCHIOSTRI.join(', ') : 'al massimo ' + DIS_STILE_CAMPI[k].max + ' caratteri'), 'argomento');
      for (const k of (togli || '').split(',').map(x => x.trim()).filter(Boolean)) { if (!Object.hasOwn(DIS_STILE_TITOLI, k)) throw erroreUtente('togli: ' + k + ' non c\'è. Si tolgono: ' + Object.keys(DIS_STILE_TITOLI).join(', '), 'argomento'); campi[k] = undefined; }
      const stile = { ...(c || { ...DIS_PRONTI[0], nome: libero(pulito) }), ...(carta ? { altezzaCarta: carta } : {}), ...(segno ? disSegnoCampi(segno) : {}), ...(unita ? { unita } : {}), ...(decimali !== undefined ? { decimali } : {}), ...campi };
      const prese = disStileCambia(ctx, c || null, stile, azione === 'imposta' ? stile.nome : doc.stileQuota);
      return { stile: stile.nome, messaggio: 'Stile di quota ' + stile.nome + ': ' + disStileDetto(stile) + (azione === 'imposta' ? '. È quello corrente' : '') + disPrese(prese) };
    }
    if (azione === 'corrente') { const s = pulito ? serve().nome : DIS_OBLIQUO; disMettiCorrente(ctx, s); return { stile: s, messaggio: 'Stile di quota corrente: ' + s }; }
    if (azione === 'applica') {
      const s = pulito ? serve().nome : DIS_OBLIQUO, quote = (oggetti || []).map(id => docOggetto(doc, id)).filter(disEQuota);
      if (!quote.length) throw erroreUtente('Stile di quota: seleziona le quote a cui darlo', 'argomento');
      const aspetto = disStileDato(ctx, s);
      for (const o of quote) ctx.t.cambia(o.id, aspetto);
      disSistema(ctx, quote.map(o => o.id), true);
      return { stile: s, messaggio: conta(quote.length, 'quota', 'quote') + ' con lo stile ' + s };
    }
    serve();
    const scritti = disStiliScritti(doc), scritto = scritti.includes(c), corrente = doc.stileQuota;
    if (azione === 'duplica') { const n = libero(nuovo); disScriviStili(ctx, [...scritti, { ...c, nome: n }], corrente); return { stile: n, messaggio: 'Stile di quota ' + n + ', copia di ' + c.nome }; }
    if (azione === 'rinomina') {
      if (disStilePronto(c.nome)) throw erroreUtente(c.nome + ' è uno stile pronto e tiene il suo nome: duplicalo con un altro');
      const n = (nuovo || '').trim().toLowerCase() === c.nome.toLowerCase() ? nuovo.trim() : libero(nuovo);
      disScriviStili(ctx, scritti.map(s => (s === c ? { ...c, nome: n } : s)), corrente === c.nome ? n : corrente);
      disQuoteCambia(ctx, o => (o.stile === c.nome ? { stile: n } : null));
      return { stile: n, messaggio: 'Lo stile di quota ' + c.nome + ' ora si chiama ' + n };
    }
    if (disStilePronto(c.nome)) {
      if (!scritto) throw erroreUtente(c.nome + ' è uno stile pronto, già com\'era: resta sempre');
      const pronto = DIS_PRONTI.find(s => s.nome === c.nome), usato = corrente === c.nome || disQuoteTutte(doc).some(o => o.stile === c.nome);
      disScriviStili(ctx, usato ? scritti.map(s => (s === c ? pronto : s)) : scritti.filter(s => s !== c), corrente);
      disSistema(ctx, doc.oggetti.filter(o => o.tipo === 'quota' && o.stile === c.nome).map(o => o.id), true);
      return { stile: c.nome, messaggio: 'Stile di quota ' + c.nome + ' di nuovo com\'era' };
    }
    const obliquo = disStileDi(doc, DIS_OBLIQUO), segue = disStileScritto(doc, DIS_OBLIQUO);
    const sue = disQuoteCambia(ctx, o => { if (o.stile !== c.nome) return null; const alta = o.altezzaCarta || c.altezzaCarta; return segue ? { stile: DIS_OBLIQUO, altezzaCarta: alta === obliquo.altezzaCarta ? undefined : alta } : { stile: undefined, altezzaCarta: alta }; });
    disScriviStili(ctx, scritti.filter(s => s !== c), corrente === c.nome ? null : corrente);
    return { stile: DIS_OBLIQUO, messaggio: 'Stile di quota ' + c.nome + ' eliminato' + (sue ? '. ' + conta(sue, 'quota diventa ', 'quote diventano ') + DIS_OBLIQUO : '') };
  },
  *guida(ctx) {
    const pagina = DIS_PAGINA.stili, grande = t => t[0].toUpperCase() + t.slice(1);
    if (pagina && ctx.fonte !== 'riga' && ctx.fonte !== 'codice') return void pagina();
    ctx.di('Stili di quota: ' + disStili(ctx.doc).map(s => s.nome + (s.nome === disStileCorrente(ctx.doc) ? ' (corrente)' : '')).join(', '));
    const fai = yield chiedi.opzione('Che cosa fare', [...(pagina ? ['Finestra'] : []), 'Imposta', 'Corrente', 'Applica', 'Rinomina', 'Duplica', 'Elimina'], { predefinito: pagina ? 'Finestra' : 'Imposta' }), azione = fai.toLowerCase();
    if (fai === 'Finestra') return void pagina();
    const oggetti = azione !== 'applica' ? null : ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona le quote');
    const nome = azione === 'imposta' ? yield chiedi.testo('Nome dello stile', { predefinito: disStileCorrente(ctx.doc) }) : yield chiedi.opzione('Quale stile', disStili(ctx.doc).map(s => s.nome), { predefinito: disStileCorrente(ctx.doc) });
    if (azione !== 'imposta') return void ctx.esegui({ azione, nome, ...(oggetti ? { oggetti } : {}), ...(azione === 'rinomina' || azione === 'duplica' ? { nuovo: yield chiedi.testo('Nome nuovo') } : {}) });
    const c = disStileTrova(ctx.doc, nome) || DIS_PRONTI[0];
    const segno = (yield chiedi.opzione('Segno', DIS_SEGNI_SCELTA.map(grande), { predefinito: grande(disSegnoScelto(c)) })).toLowerCase();
    const carta = yield chiedi.numero('Altezza del testo sulla carta, in millimetri', { predefinito: c.altezzaCarta });
    const unita = yield chiedi.opzione('Unità', Object.keys(DIS_UNITA), { predefinito: c.unita });
    if (!ctx.esegui({ azione, nome, segno, carta, unita, decimali: yield chiedi.numero('Decimali, da 0 a 3', { predefinito: c.decimali }) })) return;
    for (;;) {
      const k = yield chiedi.opzione('Altro da regolare, oppure Invio', Object.keys(DIS_STILE_TITOLI), { facoltativo: true });
      if (k === null) return;
      const genere = DIS_STILE_CAMPI[k].genere, ora = disStileTrova(ctx.doc, nome)[k];
      const v = genere === 'mm' ? yield chiedi.numero(DIS_STILE_TITOLI[k] + ', in millimetri', { facoltativo: ora === undefined, predefinito: ora }) : genere === 'colore' ? yield chiedi.opzione(DIS_STILE_TITOLI[k], INCHIOSTRI, { facoltativo: true })
        : (yield chiedi.testo(DIS_STILE_TITOLI[k] + ', con _ al posto di uno spazio')).replace(/_/g, ' ');
      if (v !== null) ctx.esegui({ azione: 'cambia', nome, [k]: v });
    }
  }
});
