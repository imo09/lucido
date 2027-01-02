// CONTROLLI A SCHERMO: il pannello con gli esiti del comando CT. Si apre con il comando e si rifà a ogni cambio del disegno, finché resta aperto.

Object.assign(ICONE, { controlli: 'M4 5h9M4 10h6M4 15h5M12.5 15.5l3 3L21 11' });
voceMenu({ menu: 'Strumenti', comando: 'controlli', ordine: 43 });

const CTL_STATO = { aperto: false, accessibile: false, mostra: 'errore' };   // mostra: il gruppo aperto nel pannello
function ctlMostra(si) { CTL_STATO.aperto = si; notizia('laterale'); pannelliAggiorna('documento'); }
CTL_PAGINA.mostra = accessibile => { CTL_STATO.accessibile = !!accessibile; CTL_STATO.mostra = 'errore'; ctlMostra(true); };
// ctlVai(esito): sceglie i suoi oggetti e porta la vista sul punto, con un po' di spazio intorno
function ctlVai(e) {
  const ids = e.ids.filter(id => docOggetto(W.doc, id));
  if (W.tavola) tavApri(null);
  W.selezione.solo(ids);
  const r = ids.reduce((x, id) => rqUnisci(x, oggettoIngombro(W.doc, docOggetto(W.doc, id))), e.punto ? rqDaPunti([e.punto]) : rqVuoto());
  if (!rqEVuoto(r)) { vistaInquadra(W.vista, rqAllarga(r, 1), 0.05); notizia('vista'); }
}
pannello({
  id: 'controlli', titolo: 'Controlli', ordine: 13, visibile: () => CTL_STATO.aperto, mostra: ctlMostra, aiuto: 'ctl-controlli', ascolta: ['documento', 'aperto', 'proposta', 'laterale'],
  azioni: () => el('button.bq', { type: 'button', id: 'ctl-chiudi', 'aria-label': 'Chiudi i controlli', title: 'Chiudi i controlli', onclick: () => ctlMostra(false) }, icona('chiudi')),
  disegna: () => {
    const r = ctlProva(W.doc, { accessibile: CTL_STATO.accessibile }), gruppi = CTL_ESITI.filter(e => r.conta[e]);
    const scelta = el('button.leg-scelta', { type: 'button', id: 'ctl-accessibile', 'aria-pressed': String(CTL_STATO.accessibile), testo: 'Accessibile', title: 'Anche le misure per chi usa la carrozzina', onclick: () => { CTL_STATO.accessibile = !CTL_STATO.accessibile; pannelliAggiorna('documento'); document.getElementById('ctl-accessibile').focus(); } });
    if (!r.controllate) return [el('p.pannello-nota', { testo: 'Servono locali chiusi dai muri. Con EV ognuno prende un nome, e dal nome si capisce a che cosa serve.' })];
    if (!gruppi.includes(CTL_STATO.mostra)) CTL_STATO.mostra = gruppi[0] || 'errore';
    let n = 0;
    const riga = e => { const k = ++n; return el('button.ctl-esito', { type: 'button', id: 'ctl-esito-' + k, 'data-esito': e.esito, title: e.regola ? e.titolo + '. ' + e.fonte : e.testo, onclick: () => ctlVai(e) },
      el('strong', { testo: ctlDove(e) }), el('span', { testo: e.testo + (e.volte ? ' (' + e.volte + ' volte)' : '') }), e.regola && el('small', { testo: e.regola + ', pag. ' + ctlRegola(e.regola)[4].fonte[1] + (e.daVerificare ? ', da verificare' : '') })); };
    return [el('div.ctl-testa', {}, ...gruppi.map(g => el('button.leg-scelta', { type: 'button', id: 'ctl-gruppo-' + g, 'aria-pressed': String(CTL_STATO.mostra === g), testo: conta(r.conta[g], ...CTL_DETTI[g]), onclick: () => { CTL_STATO.mostra = g; pannelliAggiorna('documento'); document.getElementById('ctl-gruppo-' + g).focus(); } })), scelta),
      ...(r.esiti.length ? r.esiti.filter(e => e.esito === CTL_STATO.mostra).map(riga) : [el('p.pannello-nota', { id: 'ctl-bene', testo: 'Nessun difetto in ' + conta(r.controllate, 'locale', 'locali') + '.' })]), ...r.avvisi.map(testo => el('p.pannello-nota', { testo }))];
  }
});
