// IN ATTESA A SCHERMO: scrive da sola la proposta e la conversazione del disegno aperto, e le rimette al loro posto quando il disegno si riapre.
// Il motore è 31-attesa.js. Una proposta torna solo se il disegno è rimasto com'era quando è stata preparata (impronta del contenuto).
// Si cancella con "Nuova conversazione" (quella del disegno), dalle Impostazioni (tutte) o eliminando il disegno.

const ATTESA = { orologio: 0, ferma: null, impronte: new WeakMap(), aMeta: false, prossima: Promise.resolve() };

// attesaVoce() -> ciò che c'è da ricordare del disegno aperto, o null se non c'è nulla. Mentre l'assistente lavora la conversazione è a metà di uno scambio,
// e il servizio non la riprenderebbe: si tiene quella dell'ultimo momento in cui era intera.
async function attesaVoce() {
  const lavoro = W, p = lavoro.registro.proposta, conv = assConv && assConv.lavoro === lavoro ? assConv : null;
  if (!assLavora) ATTESA.ferma = conv && conv.messaggi.length ? { lavoro, dati: { messaggi: [...conv.messaggi], allegati: [...conv.allegati], verifiche: [...conv.verifiche], titolo: conv.titolo, impronta: conv.impronta } } : null;
  const conversazione = ATTESA.ferma && ATTESA.ferma.lavoro === lavoro ? ATTESA.ferma.dati : null;
  if (!p && !conversazione && !assVoci.length) return null;
  const voci = assVoci.map(v => (v.tipo === 'proposta' ? { ...v, proposta: null, immagine: '', viva: !!p && v.proposta === p } : v));
  const voce = { id: lavoro.doc.id, impronta: '', proposta: p && p.operazioni() ? attesaProposta(p) : null, sotto: conv ? conv.sotto.map(s => s.allegato) : [], conversazione, voci, aMeta: !!assLavora };
  if (voce.proposta) {
    if (!ATTESA.impronte.has(p)) ATTESA.impronte.set(p, p.superata() ? 'superata' : sincImpronta(lavoro.doc));
    voce.impronta = await ATTESA.impronte.get(p);
  }
  return voce;
}
// le scritture si fanno in fila, una dopo l'altra: l'ultima cosa vista è l'ultima scritta
function attesaSalva() {
  clearTimeout(ATTESA.orologio); ATTESA.orologio = 0;
  if (!W || archivioChiuso) return ATTESA.prossima;
  if (W.registro.proposta && disegnoDaSalvare) ATTESA.prossima = Promise.all([ATTESA.prossima, salvaDisegno()]);   // la proposta vale per il disegno com'è adesso: deve essere quello che si ritrova
  const id = W.doc.id, voce = attesaVoce();
  return ATTESA.prossima = ATTESA.prossima.then(async () => { const v = await voce; await (v ? attesaScrivi(v, assStato().chiave) : attesaTogli(id)); }).catch(() => {});
}
function attesaPoi() { clearTimeout(ATTESA.orologio); ATTESA.orologio = setTimeout(attesaSalva, 150); }
alla('proposta', p => { if (p) attesaPoi(); });
alla('assistente', attesaPoi);   // la conversazione è andata avanti (68-assistente.js)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ATTESA.orologio) attesaSalva(); });
alla('eliminato', id => attesaTogli(id));

// Il disegno si è aperto: si rimettono la proposta e la conversazione che aspettavano
alla('aperto', async () => {
  clearTimeout(ATTESA.orologio); ATTESA.orologio = 0; ATTESA.ferma = null;
  const lavoro = W;
  inCorso++;
  try {
    await ATTESA.prossima;
    const voce = await attesaLeggi(lavoro.doc.id);
    if (!voce) return;
    const stessa = !voce.proposta || await sincImpronta(lavoro.doc) === voce.impronta;
    if (lavoro !== W || lavoro.registro.proposta || lavoro.registro.aperta || assVoci.length || assLavora) return;   // nel frattempo si è andati avanti
    attesaRimetti(lavoro, voce, stessa);
  } finally { inCorso--; }
});
function attesaRimetti(lavoro, voce, stessa) {
  const p = voce.proposta && stessa ? attesaRiapri(lavoro.registro, voce.proposta) : null, voci = Array.isArray(voce.voci) ? voce.voci : [], persa = voce.proposta && !p;
  if (persa) for (const id of voce.sotto || []) if (!lavoro.doc.sottofondi.some(s => s.allegato === id)) allegatoTogli(id);
  if (voce.conversazione || voci.length) {
    assConv = { ...assConversazione(lavoro), ...voce.conversazione, sotto: p ? (voce.sotto || []).map(allegato => ({ proposta: p, allegato })) : [] };
    if (!p) assConv.verifiche = [];
    assVoci = voci.map(({ viva, ...v }) => (v.tipo !== 'proposta' ? v : viva && p ? { ...v, proposta: p } : v.stato === 'attesa' ? { ...v, stato: 'rifiutata' } : v));
    if (voce.aMeta) assVoci.push({ tipo: 'nota', testo: 'La pagina si è ricaricata a metà della risposta.' + (p ? ' Ciò che era già pronto è nella proposta.' : '') });
  }
  if (persa) { const testo = 'La proposta in attesa non è tornata: il disegno è cambiato. Va preparata di nuovo.'; if (assVoci.length) assVoci.push({ tipo: 'nota', testo }); lavoro.sessione.scrivi('nota', testo); }
  const carta = p && assVoci.find(v => v.proposta === p);
  if (p) for (const s of p.doc.sottofondi) if (s.allegato) rifPrepara(s.allegato, s.pagina);
  if (carta) { carta.riassunto = assRiassuntoProposta(assConv) || carta.riassunto; carta.immagine = assAnteprima(); }
  if (assRadice) assDisegna();
}

// ---------- Impostazioni ----------
async function attesaCancellaTutto() {
  clearTimeout(ATTESA.orologio); ATTESA.orologio = 0;
  if (assLavora) return void avviso('L\'assistente sta lavorando: prima fermalo');
  assNuova();
  await ATTESA.prossima;
  const bene = await attesaSvuota();
  if (W && W.registro.proposta) await attesaSalva();   // una proposta aperta resta: si decide con Accetta e Rifiuta
  avviso(bene ? 'Conversazioni cancellate' : 'Non cancellate: riprova');
}
