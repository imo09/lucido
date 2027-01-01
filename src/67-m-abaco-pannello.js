// ABACO A SCHERMO: il pannello che compare quando è selezionato un abaco, le voci dei menu e le icone.
// Ogni gesto è un comando di 67-m-abaco-comandi.js o di 67-tipologie-comandi.js: si annulla e si ritrova nella storia.

Object.assign(ICONE, {
  abaco: 'M4 4h16v16H4zM4 8.5h16M4 14h16M9.5 8.5V20M15 8.5V20',
  'abaco-imposta': 'M4 4h16v16H4zM4 8.5h16M9 11.5h8M9 16h8M11.5 10v3M14.5 14.5v3',
  'abaco-riga': 'M20 11V4H4v16h7M4 8.5h16M4 14h6M9.5 8.5V14M12 20l.6-2.7L18.3 11.6l2.1 2.1L14.7 19.4z',
  'abaco-esporta': 'M20 10V4H4v16h7M4 8.5h16M4 14h7M9.5 8.5V20M16.5 13v7M13.5 17l3 3 3-3',
  abanota: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8 8.5h8M8 12h5',
  abameno: 'M5 12h14'
});
voceMenu({ menu: 'Inserisci', comando: 'abaco', ordine: 86 });
ABA_PAGINA.scarica = (nome, contenuto) => { scarica(nome, contenuto, 'text/csv;charset=utf-8'); avviso('Scaricato: ' + nome); };

// abaScelto() -> l'abaco selezionato, se nella selezione c'è solo lui
function abaScelto() { const scelti = W ? W.selezione.elenco() : [], o = scelti.length === 1 && docOggetto(W.doc, scelti[0]); return o && o.tipo === 'abaco' ? o : null; }
[['abaco-riga', 'Correggi una riga'], ['abaco-imposta', 'Imposta l\'abaco'], ['abaco-esporta', 'Esporta per Excel']].forEach(([comando, titolo], i) => voceContesto({ dove: 'selezione', comando, titolo, ordine: 34 + i, quando: () => !!abaScelto() }));

const ABA_STATO = { generi: false, righe: false };   // che cosa è aperto nel pannello
const ABA_IN_VISTA = 4;   // quanti generi stanno nella riga: gli altri si aprono con il più
// abaScrivi(pulsante, riga, campo): al posto del pulsante un campo. Invio scrive, Esc lascia, uscire scrive se è cambiato
function abaScrivi(pulsante, dove, o, r, cosa) {
  const prima = r[cosa];
  let chiuso = false;
  const chiudi = (scrivi, conFuoco) => {
    if (chiuso) return;
    chiuso = true;
    if (scrivi && campo.value.trim() !== prima) faiComando('abaco-riga', { abaco: o.id, riga: r.chiave, [cosa]: campo.value });
    if (campo.isConnected) campo.replaceWith(dove);
    const nuovo = document.getElementById(pulsante.id);
    if (conFuoco && nuovo) nuovo.focus();
  };
  const campo = el('input.leg-campo', { type: 'text', id: 'aba-campo', value: prima, placeholder: cosa === 'note' ? 'Nota' : r.letta, autocomplete: 'off', 'aria-label': (cosa === 'note' ? 'Nota di ' : 'Descrizione di ') + abaRigaTesto(r),
    onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); chiudi(true, true); } else if (e.key === 'Escape') { e.preventDefault(); chiudi(false, true); } }, onblur: () => chiudi(true, false) });
  dove.replaceWith(campo);
  campo.focus(); campo.select();
}

pannello({
  id: 'abaco', titolo: 'Abaco', ordine: 15, quando: () => !!abaScelto(), aiuto: 'edil-abaco', ascolta: ['documento', 'selezione', 'aperto', 'proposta'],
  azioni: () => abaScelto() && el('button.bq', { type: 'button', id: 'aba-esporta', 'aria-label': 'Esporta per Excel', title: 'Esporta in CSV, per Excel (ABE)', 'data-comando': 'abaco-esporta', onclick: () => faiComando('abaco-esporta', { abaco: abaScelto().id }) }, icona('scarica')),
  disegna: () => {
    const o = abaScelto();
    if (!o) return [];
    const imposta = campi => faiComando('abaco-imposta', { abaco: o.id, ...campi }), { tabelle } = abaTabelle(W.doc, o, { nascoste: true }), scelti = abaGeneriDi(o), ci = abaPresenti(W.doc, o), senza = legSomma(tabelle, t => t.senza);
    const breve = id => (ABA_FISSI.find(f => f[0] === id) || [])[1] || LIB_BREVI[id] || id, accendi = id => {
      const nuovi = scelti.includes(id) ? scelti.filter(g => g !== id) : [...scelti, id];
      if (nuovi.length) imposta({ elenca: nuovi.join(', ') }); else avviso('Un abaco elenca almeno una cosa');
    };
    const genere = ([id]) => el('button.leg-scelta', { type: 'button', id: 'aba-genere-' + id, 'aria-pressed': String(scelti.includes(id)), testo: breve(id), onclick: () => accendi(id) });
    const fuori = ci.slice(ABA_IN_VISTA), accesi = fuori.filter(g => scelti.includes(g[0])).length, apre = si => () => { ABA_STATO.generi = si; pannelliAggiorna('selezione'); const b = document.getElementById('aba-altri'); if (b) b.focus(); };
    const altri = fuori.length > 0 && el('button.leg-scelta.aba-altri', { type: 'button', id: 'aba-altri', 'aria-expanded': String(ABA_STATO.generi), title: ABA_STATO.generi ? 'Meno' : 'Altri generi', 'aria-label': ABA_STATO.generi ? 'Mostra meno generi' : 'Mostra altri ' + fuori.length + ' generi, ' + accesi + ' accesi', onclick: apre(!ABA_STATO.generi) }, icona(ABA_STATO.generi ? 'abameno' : 'aggiungi'));
    // tre righe nome e valore, ognuna apre il suo menu
    const riga = (id, titolo, valore, voci) => { const b = el('button.prop-valore', { type: 'button', id: 'aba-' + id, testo: valore, title: valore, 'aria-label': titolo + ': ' + valore + ', cambia', 'aria-haspopup': 'menu', onclick: () => menuApri(b, voci()) }); return el('div.prop', {}, el('dt', { testo: titolo }), el('dd', {}, b)); };
    const viste = new Set(tabelle.flatMap(t => abaColonne(o, t))), da = o.da || {}, possibili = Object.keys(ABA_COLONNE).filter(c => tabelle.some(t => abaVuole(ABA_COLONNE[c][1], t.genere)));
    let n = 0;
    const voce = r => {
      const k = ++n, testo = [r.codice && r.codice + (r.diverso ? ' *' : ''), r.descrizione].filter(Boolean).join(' '), correggi = altro => faiComando('abaco-riga', { abaco: o.id, riga: r.chiave, ...altro });
      const nome = el('button.leg-nome', { type: 'button', id: 'aba-riga-' + k, testo, title: abaRigaTesto(r) + (r.note ? '. ' + r.note : ''), 'aria-label': abaRigaTesto(r) + ', cambia la descrizione', onclick: () => abaScrivi(nome, nome, o, r, 'descrizione') });
      const nota = el('button.bl', { type: 'button', id: 'aba-nota-' + k, 'aria-pressed': String(!!r.note), 'aria-label': 'Nota di ' + testo, title: r.note ? 'Nota: ' + r.note : 'Scrivi una nota', onclick: () => abaScrivi(nota, nome, o, r, 'note') }, icona('abanota'));
      return el('div.leg-riga', { 'data-voce': r.chiave, 'data-nascosta': r.nascosta ? 'si' : 'no' }, nome, el('span.aba-quanti', { testo: String(r.quantita) }), nota,
        el('button.bl', { type: 'button', id: 'aba-occhio-' + k, 'aria-pressed': String(!r.nascosta), 'aria-label': (r.nascosta ? 'Mostra ' : 'Nascondi ') + testo, title: r.nascosta ? 'Mostra' : 'Nascondi', onclick: () => correggi({ nascosta: !r.nascosta }) }, icona('occhio')));
    };
    return [
      el('div.leg-scelte.aba-generi', { role: 'group', 'aria-label': 'Che cosa elencare' }, ...ci.slice(0, ABA_STATO.generi ? undefined : ABA_IN_VISTA).map(genere), altri),
      el('dl', {},
        riga('colonne', 'Colonne', String(viste.size), () => [...possibili.map(c => ({ titolo: ABA_COLONNE[c][0], segno: viste.has(c), fai: () => imposta({ colonne: (viste.has(c) ? '-' : '+') + c }) })), { separatore: true }, { titolo: 'Quelle di partenza', segno: !o.colonne, fai: () => imposta({ colonne: '' }) }]),
        riga('ordina', 'Ordine', 'per ' + (o.ordina === 'misura' ? 'misura' : 'codice'), () => ABA_ORDINI.map(v => ({ titolo: 'Per ' + v, segno: (o.ordina === 'misura' ? 'misura' : 'codice') === v, fai: () => imposta({ ordina: v }) }))),
        riga('da', 'Conta', legDaDove(o), () => [
          { titolo: 'Tutto il disegno', segno: !(da.lucidi || []).length && !da.zona && !da.tavola, fai: () => imposta({ tutto: true }) },
          { titolo: 'Una zona', segno: !!da.zona, fai: () => { if (avviaComando('abaco-imposta', 'pannello')) W.sessione.opzione('Zona'); } },
          ...W.doc.tavole.flatMap(t => [{ id: t.id, titolo: t.nome }, ...(t.finestre.length > 1 ? t.finestre.map((f, i) => ({ id: t.id + '/' + (i + 1), finestra: f.id, titolo: t.nome + ', ' + tavNomeFinestra(t, f) })) : [])].map(v => ({ titolo: 'Tavola ' + v.titolo, segno: da.tavola === t.id && (da.finestra || undefined) === v.finestra, fai: () => imposta({ finestra: v.id }) }))),
          { separatore: true },
          ...W.doc.lucidi.map(l => { const suoi = da.lucidi || [], c = suoi.includes(l.id); return { titolo: l.nome, tinta: l.colore, segno: c, fai: () => imposta({ lucidi: (c ? suoi.filter(id => id !== l.id) : [...suoi, l.id]).join(', ') }) }; })])),
      senza > 0 && el('button.leg-da.aba-ricava', { type: 'button', id: 'aba-ricava', 'data-comando': 'tipologia', title: 'Crea le tipologie che mancano: pezzi uguali, stesso codice (TP Ricava)', testo: 'Dai un codice a ' + conta(senza, 'pezzo', 'pezzi'), onclick: () => faiComando('tipologia', { azione: 'ricava' }) }),
      tabelle.length ? el('button.aba-apri', { type: 'button', id: 'aba-righe', 'aria-expanded': String(ABA_STATO.righe), testo: 'Righe e note', onclick: () => { ABA_STATO.righe = !ABA_STATO.righe; pannelliAggiorna('selezione'); const b = document.getElementById('aba-righe'); if (b) b.focus(); } }) : el('p.pannello-nota', { testo: 'Il disegno non ha ancora nulla da elencare' }),
      ...(ABA_STATO.righe ? tabelle.flatMap(t => [el('h3', { testo: t.titolo }), ...t.righe.map(voce)]) : [])
    ];
  }
});
