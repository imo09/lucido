// ISOLA: lavora su ciò che serve nascondendo il resto, un lucido alla volta. I comandi di questo file si provano con node.
// Nel disegno si nasconde un lucido, non un oggetto: isolare o nascondere un oggetto vuol dire isolare o nascondere il suo lucido.

const ISOLA_NASCOSTI = new WeakMap();   // documento -> i lucidi nascosti da ISOLA, per rimettere proprio quelli

comando({
  nome: 'isola', sigla: 'ISO', alias: ['LAYISO'], titolo: 'Isola', gruppo: 'lucidi', icona: 'isola', ordine: 20,
  parametri: {
    azione: { tipo: 'scelta', valori: ['isola', 'nascondi', 'mostra'], predefinito: 'isola', descrizione: 'isola: restano visibili solo i lucidi scelti; nascondi: si nascondono i lucidi scelti; mostra: tornano visibili quelli nascosti con ISOLA, o tutti se non ce ne sono' },
    oggetti: { tipo: 'oggetti', facoltativo: true, descrizione: 'Gli oggetti che indicano i lucidi; se mancano, quelli selezionati', invito: 'Seleziona oggetti dei lucidi che interessano' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Al posto degli oggetti, il nome di un lucido' }
  },
  aiuto: {
    breve: 'Lascia visibili solo i lucidi degli oggetti scelti, oppure li nasconde. Mostra rimette ciò che era nascosto.',
    passi: ['Scegli Isola, Nascondi o Mostra.', 'Seleziona gli oggetti che stanno sui lucidi che interessano e premi Invio.'],
    opzioni: 'Isola: nasconde tutti gli altri lucidi. Nascondi: nasconde quelli degli oggetti scelti. Mostra: rende visibili i lucidi nascosti con questo comando; se non ce ne sono, tutti.',
    esempio: 'ISO tutto Invio',
    attenzione: 'Si nascondono lucidi interi, non singoli oggetti. Se il lucido corrente resta nascosto, il corrente diventa uno di quelli isolati. È un passo di Annulla.'
  },
  esegui(ctx, { azione, oggetti, lucido }) {
    const { doc, t } = ctx, nomi = elenco => (elenco.length <= 3 ? elenco.map(l => l.nome).join(', ') : conta(elenco.length, 'lucido', 'lucidi'));
    if (azione === 'mostra') {
      const suoi = (ISOLA_NASCOSTI.get(doc) || []).map(id => docLucido(doc, id)).filter(l => l && !l.visibile), quali = suoi.length ? suoi : doc.lucidi.filter(l => !l.visibile);
      if (!quali.length) throw erroreUtente('Tutti i lucidi sono già visibili', 'vuoto');
      const testo = nomi(quali);
      for (const l of quali) t.lucido.cambia(l.id, { visibile: true });
      ISOLA_NASCOSTI.delete(doc);
      return { lucidi: quali.map(l => l.id), messaggio: 'Di nuovo visibili: ' + testo };
    }
    let scelti;
    if (lucido) scelti = [docLucido(doc, lucido)];
    else {
      const ids = oggetti || ctx.selezione.elenco();
      if (!ids.length) throw erroreUtente('Isola: nessun oggetto scelto', 'vuoto');
      const suoi = new Set(ids.map(id => docOggetto(doc, id).lucido));
      scelti = doc.lucidi.filter(l => suoi.has(l.id));
    }
    const via = (azione === 'isola' ? doc.lucidi.filter(l => !scelti.includes(l)) : scelti).filter(l => l.visibile), resta = azione === 'isola' ? scelti : [];
    if (!via.length && resta.every(l => l.visibile)) throw erroreUtente(azione === 'isola' ? 'Si vedono già solo questi lucidi: ' + nomi(scelti) : 'Già nascosto: ' + nomi(scelti), 'vuoto');
    const nascosti = nomi(via), restano = nomi(scelti);
    for (const l of resta) if (!l.visibile) t.lucido.cambia(l.id, { visibile: true });
    if (azione === 'isola' && !scelti.some(l => l.id === doc.corrente)) t.documento({ corrente: scelti[0].id });
    for (const l of via) t.lucido.cambia(l.id, { visibile: false });
    ISOLA_NASCOSTI.set(doc, [...new Set([...(ISOLA_NASCOSTI.get(doc) || []), ...via.map(l => l.id)])]);
    return { lucidi: via.map(l => l.id), messaggio: azione === 'isola' ? 'Si vede solo: ' + restano : 'Nascosto: ' + nascosti };
  },
  *guida(ctx) {
    const pronti = ctx.selezione.quanti() ? ctx.selezione.elenco() : null;
    const azione = (yield chiedi.opzione('Azione', ['Isola', 'Nascondi', 'Mostra'], { predefinito: 'Isola' })).toLowerCase();
    if (azione === 'mostra') return void ctx.esegui({ azione });
    ctx.esegui({ azione, oggetti: pronti || (yield chiedi.selezione('Seleziona oggetti dei lucidi che interessano')) });
  }
});
