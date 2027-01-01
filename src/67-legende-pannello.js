// LEGENDE A SCHERMO: il pannello che compare quando è selezionata una legenda, le voci dei menu e l'icona.
// Ogni gesto è un comando di 67-legende-comandi.js: si annulla e si ritrova nella storia.

Object.assign(ICONE, {
  legenda: 'M4 4h5v4H4zM4 10h5v4H4zM4 16h5v4H4zM12 6h8M12 12h8M12 18h8',
  legsu: 'M6 14l6-6 6 6',
  leggiu: 'M6 10l6 6 6-6'
});
voceMenu({ menu: 'Inserisci', id: 'tabelle', titolo: 'Legenda e abaco', icona: 'legenda', raccoglie: true, ordine: 85 });
voceMenu({ menu: 'Inserisci', comando: 'legenda', dentro: 'tabelle', ordine: 10 });

// legScelta() -> la legenda selezionata, se nella selezione c'è solo lei
function legScelta() {
  const scelti = W ? W.selezione.elenco() : [], o = scelti.length === 1 && docOggetto(W.doc, scelti[0]);
  return o && o.tipo === 'legenda' ? o : null;
}
// legScrivi(pulsante, voce): al posto della descrizione un campo. Invio scrive, Esc lascia, uscire dal campo scrive se è cambiata; vuoto torna alla descrizione letta.
function legScrivi(pulsante, o, v) {
  let chiuso = false;
  const chiudi = (scrivi, conFuoco) => {
    if (chiuso) return;
    chiuso = true;
    if (scrivi && campo.value.trim() !== v.descrizione) faiComando('legenda-voce', { legenda: o.id, voce: v.chiave, descrizione: campo.value });
    if (campo.isConnected) campo.replaceWith(pulsante);
    const nuovo = document.getElementById(pulsante.id);
    if (conFuoco && nuovo) nuovo.focus();
  };
  const campo = el('input.leg-campo', { type: 'text', id: 'leg-campo', value: v.descrizione, placeholder: v.letta, autocomplete: 'off', 'aria-label': 'Descrizione di ' + v.letta,
    onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); chiudi(true, true); } else if (e.key === 'Escape') { e.preventDefault(); chiudi(false, true); } }, onblur: () => chiudi(true, false) });
  pulsante.replaceWith(campo);
  campo.focus(); campo.select();
}
// legDaDove(legenda) -> "Tutto il disegno", "MURI, ARREDI", "Una zona"
function legDaDove(o) {
  const da = o.da || {}, lucidi = (da.lucidi || []).map(id => docLucido(W.doc, id)).filter(Boolean).map(l => l.nome);
  return [legFinestraTesto(W.doc, da), lucidi.join(', '), da.zona && 'una zona'].filter(Boolean).join(', ') || 'Tutto il disegno';
}

pannello({
  id: 'legenda', titolo: 'Legenda', ordine: 15, quando: () => !!legScelta(), aiuto: 'legende', ascolta: ['documento', 'selezione', 'aperto', 'proposta'],
  azioni: () => legScelta() && el('button.bq', { type: 'button', id: 'leg-aggiungi', 'aria-label': 'Aggiungi una voce a mano', title: 'Aggiungi una voce a mano (LEA)', 'data-comando': 'legenda-aggiungi', onclick: () => avviaComando('legenda-aggiungi', 'pannello') }, icona('aggiungi')),
  disegna: () => {
    const o = legScelta();
    if (!o) return [];
    const fonti = legFontiDi(o), imposta = campi => faiComando('legenda-imposta', { legenda: o.id, ...campi }), gruppi = legGruppi(W.doc, o, { nascoste: true }).filter(g => g.voci.length);
    const scelta = (id, titolo, accesa, fai) => el('button.leg-scelta', { type: 'button', id: 'leg-' + id, 'aria-pressed': String(accesa), testo: titolo, onclick: fai });
    const da = o.da || {}, daDove = el('button.leg-da', { type: 'button', id: 'leg-da', 'aria-haspopup': 'menu', title: legDaDove(o), 'aria-label': 'Conta: ' + legDaDove(o) + ', cambia', testo: legDaDove(o), onclick: () => menuApri(daDove, [
      { titolo: 'Tutto il disegno', segno: !(da.lucidi || []).length && !da.zona && !da.tavola, fai: () => imposta({ tutto: true }) },
      { titolo: 'Una zona', segno: !!da.zona, fai: () => { if (avviaComando('legenda-imposta', 'pannello')) W.sessione.opzione('Zona'); } },
      ...W.doc.tavole.flatMap(t => [{ id: t.id, titolo: t.nome }, ...(t.finestre.length > 1 ? t.finestre.map((f, i) => ({ id: t.id + '/' + (i + 1), finestra: f.id, titolo: t.nome + ', ' + tavNomeFinestra(t, f) })) : [])].map(v => ({ titolo: 'Tavola ' + v.titolo, segno: da.tavola === t.id && (da.finestra || undefined) === v.finestra, fai: () => imposta({ finestra: v.id }) }))),
      { separatore: true },
      ...W.doc.lucidi.map(l => { const scelti = da.lucidi || [], c = scelti.includes(l.id); return { titolo: l.nome, tinta: l.colore, segno: c, fai: () => imposta({ lucidi: (c ? scelti.filter(id => id !== l.id) : [...scelti, l.id]).join(', ') }) }; })]) });
    let n = 0;
    const riga = (g, v, i) => {
      const k = ++n, correggi = altro => faiComando('legenda-voce', { legenda: o.id, voce: v.chiave, ...altro }), piccolo = (id, testo, segno, spento, fai, premuto) => el('button.bl', { type: 'button', id: `leg-${id}-${k}`, 'aria-pressed': premuto, 'aria-label': testo + ' ' + v.descrizione, title: testo, disabled: spento, onclick: fai }, icona(segno));
      const nome = el('button.leg-nome', { type: 'button', id: 'leg-voce-' + k, testo: v.descrizione, title: v.descrizione + (v.descrizione === v.letta ? '' : ' (nel disegno: ' + v.letta + ')'), 'aria-label': v.descrizione + ', cambia la descrizione', onclick: () => legScrivi(nome, o, v) });
      return el('div.leg-riga', { 'data-voce': v.chiave, 'data-nascosta': v.nascosta ? 'si' : 'no' }, nome,
        piccolo('su', 'Sposta su', 'legsu', i === 0, () => correggi({ posto: i })), piccolo('giu', 'Sposta giù', 'leggiu', i === g.voci.length - 1, () => correggi({ posto: i + 2 })),
        v.mano ? piccolo('togli', 'Togli', 'cestino', false, () => correggi({ togli: true })) : piccolo('occhio', v.nascosta ? 'Mostra' : 'Nascondi', 'occhio', false, () => correggi({ nascosta: !v.nascosta }), String(!v.nascosta)));
    };
    return [
      el('h3', { testo: 'Elenca' }),
      filaCorta({ id: 'leg-fonti', etichetta: 'Che cosa elencare', molte: true, pulsanti: legFonti().map(f => scelta('fonte-' + f.nome, f.titolo, fonti.includes(f.nome), () => {
        const nuove = fonti.includes(f.nome) ? fonti.filter(x => x !== f.nome) : [...fonti, f.nome];
        if (nuove.length) imposta({ fonti: nuove.join(', ') }); else avviso('Una legenda elenca almeno una cosa');
      })) }),
      el('h3', { testo: 'Mostra' }),
      el('div.leg-scelte', { role: 'group', 'aria-label': 'Che cosa mostrare' }, [['conteggio', 'Conteggi'], ['superficie', 'Superfici'], ['lunghezza', 'Lunghezze'], ['cornice', 'Cornice']].map(([c, t]) => scelta(c, t, o[c], () => imposta({ [c]: !o[c] })))),
      el('h3', { testo: 'Conta' }), daDove,
      ...gruppi.flatMap(g => [el('h3', { testo: g.titolo }), ...g.voci.map((v, i) => riga(g, v, i))]),
      !gruppi.length && el('p.pannello-nota', { testo: 'Il disegno non ha ancora nulla da elencare' })
    ];
  }
});
