// MODELLO DELL'EDIFICIO A SCHERMO: il pannello Edificio con i piani, le zone disegnate sul Modello, le voci dei menu e le icone.
// Ogni gesto è un comando di 67-modello-comandi.js: si annulla e si ritrova nella storia.

Object.assign(ICONE, {
  edificio: 'M4 20V9l8-5 8 5v11zM4 14.5h16M10 20v-5.5h4V20M9 11.5h.1M15 11.5h.1',
  piano: 'M3.5 20h17M3.5 14h17M3.5 8h17M6 20V8M18 20V8M10 4.5l2-2 2 2M12 2.5V8',
  solaio: 'M3 9l9-4 9 4-9 4zM3 9v3.5l9 4 9-4V9M12 13v3.5',
  tetto: 'M2.5 13L12 5l9.5 8M5 11v8.5h14V11M12 5v4',
  trave: 'M3 7h18v4.5H3zM6 11.5V20M18 11.5V20',
  'piano-copia': 'M4 19h11v-4H4zM9 11h11V7H9zM17.5 19v-4M15.5 17h4'
});
voceMenu({ menu: 'Inserisci', comando: 'trave', dentro: 'edilizia', ordine: 145.5 });
voceMenu({ menu: 'Inserisci', comando: 'solaio', dentro: 'edilizia', ordine: 148 });
voceMenu({ menu: 'Inserisci', comando: 'tetto', dentro: 'edilizia', ordine: 149 });
voceMenu({ menu: 'Inserisci', comando: 'piano', dentro: 'edilizia', ordine: 149.5 });
voceMenu({ menu: 'Strumenti', comando: 'edificio', ordine: 42 });

const MDL_STATO = { aperto: '' };   // il piano aperto nel pannello
// mdlInquadra(piano): porta la vista sulla sua zona
function mdlInquadra(p) {
  const r = mdlRq(p);
  if (!r) return;
  vistaInquadra(W.vista, r, 0.05);
  notizia('vista');
}
// mdlCampo(pulsante, piano, 'quota'): al posto del valore un campo. Invio scrive, Esc lascia, uscire scrive se è cambiato
function mdlCampo(pulsante, p, chiave) {
  const numero = ['quota', 'altezza'].includes(chiave), prima = numero ? misura(p[chiave]) : p[chiave];
  let chiuso = false;
  const chiudi = (scrivi, conFuoco) => {
    if (chiuso) return;
    chiuso = true;
    const testo = campo.value.trim(), v = numero ? leggiMisura(testo) : testo;
    if (scrivi && testo && testo !== prima) { if (numero && !Number.isFinite(v)) avviso('"' + testo + '" non è un numero'); else faiComando('piano', { azione: 'modifica', piano: p.id, [chiave]: v }); }
    if (campo.isConnected) campo.replaceWith(pulsante);
    const nuovo = document.getElementById(pulsante.id);
    if (conFuoco && nuovo) nuovo.focus();
  };
  const campo = el('input.leg-campo', { type: 'text', id: 'mdl-campo', value: prima, autocomplete: 'off', inputmode: numero ? 'decimal' : 'text', 'aria-label': chiave[0].toUpperCase() + chiave.slice(1) + ' di ' + mdlDetto(p),
    onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); chiudi(true, true); } else if (e.key === 'Escape') { e.preventDefault(); chiudi(false, true); } }, onblur: () => chiudi(true, false) });
  pulsante.replaceWith(campo);
  campo.focus(); campo.select();
}
pannello({
  id: 'edificio', titolo: 'Edificio', ordine: 12, quando: () => !!W && mdlPiani(W.doc).length > 0, aiuto: 'mdl-piani', ascolta: ['documento', 'aperto', 'proposta'],
  azioni: () => [el('button.bq', { type: 'button', id: 'mdl-copia', 'aria-label': 'Copia l\'ultimo piano un livello più su', title: 'Copia l\'ultimo piano un livello più su (PI Copia)', 'data-comando': 'piano', onclick: () => faiComando('piano', { azione: 'copia' }) }, icona('piano-copia')),
    el('button.bq', { type: 'button', id: 'mdl-nuovo', 'aria-label': 'Nuovo piano', title: 'Nuovo piano (PI)', 'data-comando': 'piano', onclick: () => { if (avviaComando('piano', 'pannello')) W.sessione.opzione('Nuovo'); } }, icona('aggiungi'))],
  disegna: () => {
    const r = mdlRiassunto(W.doc), piani = mdlPiani(W.doc);
    const riga = (p, n) => {
      const suo = r.piani.find(x => x.piano === p.id), aperto = MDL_STATO.aperto === p.id, dato = (chiave, titolo, valore) => { const b = el('button.prop-valore', { type: 'button', id: 'mdl-' + chiave + '-' + n, testo: valore, title: valore, 'aria-label': titolo + ': ' + valore + ', cambia', onclick: () => mdlCampo(b, p, chiave) }); return el('div.prop', {}, el('dt', { testo: titolo }), el('dd', {}, b)); };
      const nome = el('button.leg-nome', { type: 'button', id: 'mdl-piano-' + n, testo: mdlDetto(p), title: 'Inquadra ' + mdlDetto(p), 'aria-expanded': String(aperto), onclick: () => { MDL_STATO.aperto = aperto ? '' : p.id; if (!aperto) mdlInquadra(p); pannelliAggiorna('documento'); const b = document.getElementById('mdl-piano-' + n); if (b) b.focus(); } });
      return el('div.mdl-piano', { 'data-aperto': aperto ? 'si' : 'no' }, el('div.leg-riga', {}, nome, el('span.mdl-quota', { testo: mdlQuota(p.quota) })),
        aperto && el('dl', {}, dato('quota', 'Quota', mdlQuota(p.quota) + ' m'), dato('altezza', 'Altezza', misura(p.altezza) + ' m'), dato('codice', 'Codice', p.codice), dato('titolo', 'Titolo', p.titolo || 'nessuno'),
          el('div.prop', {}, el('dt', { testo: 'Superficie' }), el('dd', { testo: suo && suo.vani.length ? misura(suo.superficie) + ' m²' : 'nessun vano' })),
          el('button.leg-da', { type: 'button', id: 'mdl-togli-' + n, testo: 'Togli il piano', title: 'Toglie il piano, non i suoi oggetti', onclick: () => faiComando('piano', { azione: 'elimina', piano: p.id }) })));
    };
    // dall'alto in basso, come in una sezione
    return [...piani.map((p, i) => [p, i]).reverse().map(([p, i]) => riga(p, i)), ...r.avvisi.map(testo => el('p.pannello-nota', { testo }))];
  }
});

// le zone dei piani sul Modello: una riga tratteggiata e il codice, in alto a sinistra
sovrapposizione((c, { schermo, colore: tono, lavoro }) => {
  if (lavoro.tavola || !mdlPiani(lavoro.doc).length) return;
  c.save();
  c.globalAlpha = 0.6; c.lineWidth = 1; c.setLineDash([6, 5]); c.strokeStyle = c.fillStyle = tono('--testo-2'); c.font = '600 11px "Space Grotesk", system-ui, sans-serif'; c.textBaseline = 'bottom'; c.textAlign = 'left';
  for (const p of mdlPiani(lavoro.doc)) {
    if (!p.zona) continue;
    const [x1, y2] = schermo([p.zona[0], p.zona[1]]).map(Math.round), [x2, y1] = schermo([p.zona[2], p.zona[3]]).map(Math.round);
    if (x2 - x1 < 24) continue;
    c.strokeRect(x1 + 0.5, y1 + 0.5, x2 - x1, y2 - y1);
    c.fillText(mdlDetto(p) + ' ' + mdlQuota(p.quota), x1 + 1, y1 - 3);
  }
  c.restore();
}, 10);
