// DISPOSIZIONE, LE SCELTE: il pannello Personalizza, le voci del menu Vista, la sezione delle Impostazioni, il comando DISPOSIZIONE
// e la finestra che spiega perché mancano gli strumenti ("Lettura" nella barra di stato).

// ---------- il pannello Personalizza ----------
function dispPersonalizza(aperto = !DISP.personalizza) {
  if (aperto && !dispDesktop()) return void avviso('Personalizza c\'è solo con gli strumenti a schermo', { durata: 5 });
  DISP.personalizza = aperto;
  if (aperto) document.body.dataset.personalizza = 'si'; else delete document.body.dataset.personalizza;
  const d = dispAttuale();
  if (aperto && d.nascosti.includes('personalizza')) dispCambia(dispNascondi(d, 'personalizza', false));
  notizia('laterale', 'personalizza');
  pannelliAggiorna('disposizione');
  if (aperto) document.getElementById('disp-cerca').focus(); else if (document.activeElement === document.body && AREA.sopra) AREA.sopra.focus({ preventScroll: true });
}
function dispSalvaDaCampo() {
  const campo = document.getElementById('disp-nome');
  try { const nome = dispSalvaCome(campo.value); avviso('Disposizione salvata: ' + nome); }
  catch (e) { if (!e.utente) throw e; avviso(e.message, { durata: 5 }); campo.focus(); }
}
// dispConAnnulla(testo, fn): esegue un cambio grande e offre di tornare a com'era
function dispConAnnulla(testo, fn) {
  const era = dispCopia(dispAttuale()), eranoSalvate = dispCopia(dispSalvate());
  fn();
  avviso(testo, { azione: { testo: 'Annulla', fai: () => { D.imp.disposizioni = eranoSalvate; dispCambia(era); } } });
}
const dispRipristina = () => dispConAnnulla('Disposizione di partenza', () => dispCambia({ ...dispVuota(), aspetto: dispAttuale().aspetto }));
function dispElimina(nome) { dispConAnnulla('Eliminata: ' + nome, () => dispEliminaSalvata(nome)); }

function dispElencoSalvate() {
  return dispSalvate().map((v, i) => el('div.disp-riga', {}, el('button.disp-voce', { type: 'button', id: 'disp-apri-' + i, title: 'Usa questa disposizione', 'aria-label': 'Usa ' + v.nome, onclick: () => { dispApriSalvata(v.nome); avviso('Disposizione: ' + v.nome); } }, el('span', { testo: v.nome })),
    el('button.bq', { type: 'button', id: 'disp-elimina-' + i, 'aria-label': 'Elimina la disposizione ' + v.nome, title: 'Elimina', onclick: () => dispElimina(v.nome) }, icona('cestino'))));
}
// i pannelli che si possono mostrare, nascondere e spostare: la tavolozza (non con le schede), quelli impilati, quelli con una colonna loro
const dispPannelliDaMostrare = () => [...(dispAttuale().aspetto === 'schede' ? [] : ['tavolozza']), ...['destra', 'laterale'].flatMap(z => perOrdine(PANNELLI).filter(p => p.zona === z && p.id !== 'personalizza').map(p => p.id))];
function dispElencoPannelli() {
  const posti = dispPosti(dispAttuale()), riga = id => {
    const lato = dispLatoDi(posti, id), titolo = dispTitolo(id), b = el('button.bo', { type: 'button', id: 'disp-posto-' + id, 'aria-label': `Posto di ${titolo}: ${DISP_NOMI_LATI[lato]}`, title: 'Scegli il posto', 'aria-haspopup': 'menu', 'aria-expanded': 'false', testo: DISP_NOMI_LATI[lato], onclick: () => menuApri(b, () => dispVociPannello(id)) });
    return el('div.disp-riga', {}, el('label', {}, el('input', { type: 'checkbox', id: 'disp-vedi-' + id, checked: dispSiVede(id), onchange: e => dispMostra(id, e.target.checked) }), el('span', { testo: titolo })), b);
  };
  return dispPannelliDaMostrare().map(riga);
}
function dispElencoComandi() {
  const d = dispAttuale(), gruppi = dispStrumenti(d, dispASchede() ? 'schede' : 'classica'), cerca = DISP.cerca.trim().toLowerCase();
  const passa = c => !cerca || [c.titolo, c.nome, c.sigla || '', ...(c.alias || []), GRUPPI[c.gruppo].titolo].some(t => t.toLowerCase().includes(cerca));
  const riga = (c, dentro, raccolto) => {
    const b = el('button.bq', { type: 'button', id: 'disp-sposta-' + c.nome, 'aria-label': 'Sposta ' + c.titolo, title: 'Sposta', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => menuApri(b, () => dispVociPulsante(c.nome)) }, icona('punti'));
    return el('div.disp-riga', { 'data-pulsante': c.nome, 'data-comando': false }, icona(dispIcona(c) || 'punti'), el('span.cresce', { testo: c.titolo }), el('kbd', { testo: c.sigla || '' }), b,
      raccolto ? el('span.disp-vuoto') : el('button.bq', { type: 'button', id: 'disp-metti-' + c.nome, 'aria-label': (dentro ? 'Togli ' : 'Aggiungi ') + c.titolo, title: dentro ? 'Togli dai pulsanti' : 'Aggiungi ai pulsanti',
        onclick: () => dispCambia(dentro ? dispTogliPulsante(dispAttuale(), c.nome) : dispPulsante(dispAttuale(), c.nome, { gruppo: dispPulsanteDove(c) })) }, icona(dentro ? 'chiudi' : 'aggiungi')));
  };
  const messi = new Set(gruppi.flatMap(g => g.comandi.map(c => c.nome))), fuori = comandiElenco().filter(c => !messi.has(c.nome) && passa(c));
  const blocchi = gruppi.map(g => [g, g.comandi.filter(passa)]).filter(([, c]) => c.length).map(([g, comandi]) => {
    const b = el('button.bq', { type: 'button', id: 'disp-gruppo-' + g.id, 'aria-label': 'Sposta il gruppo ' + g.titolo, title: 'Sposta il gruppo', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => menuApri(b, () => dispVociGruppo(g.id)) }, icona('punti'));
    return [el('div.disp-gruppo', {}, el('h4', { testo: g.titolo + (g.raccolto ? ', sotto un pulsante solo' : '') }), b), ...comandi.map(c => riga(c, true, g.raccolto))];
  });
  if (fuori.length) blocchi.push([el('div.disp-gruppo', {}, el('h4', { testo: 'Senza pulsante' })), ...fuori.map(c => riga(c, false, false))]);
  return blocchi.length ? blocchi.flat() : [el('p.pannello-nota', { testo: 'Nessun comando con queste parole.' })];
}
// il gruppo in cui torna un comando aggiunto dall'elenco: il suo, se ha pulsanti, altrimenti Vista
const dispPulsanteDove = c => { const g = dispGruppo(dispGruppoDi(c)); return g.pulsanti === false || (g.pulsanti === 'schede' && !dispASchede()) ? 'vista' : g.id; };

pannello({ id: 'personalizza', titolo: 'Personalizza', zona: 'laterale', ordine: 900, larghezza: 300, aiuto: 'personalizza', ascolta: ['disposizione', 'laterale', 'modo'],
  visibile: () => DISP.personalizza, mostra: si => dispPersonalizza(si),
  azioni: () => el('button.bq', { type: 'button', id: 'disp-chiudi', 'aria-label': 'Chiudi Personalizza', title: 'Chiudi', onclick: () => dispPersonalizza(false) }, icona('chiudi')),
  disegna: () => {
    if (!DISP.personalizza) return [];
    const d = dispAttuale(), elenco = el('div', { id: 'disp-comandi' }, dispElencoComandi());
    return [
      el('div.disp-segmenti', { role: 'group', 'aria-label': 'Aspetto' }, DISP_ASPETTI.map(([a, nome]) => el('button.bs', { type: 'button', id: 'disp-aspetto-' + a, 'aria-pressed': String(d.aspetto === a), testo: nome, onclick: () => dispCambia({ ...dispCopia(dispAttuale()), aspetto: a }) }))),
      el('h3', { testo: 'Pannelli' }), ...dispElencoPannelli(),
      el('h3', { testo: 'Disposizioni salvate' }), ...dispElencoSalvate(),
      el('form.disp-riga', { onsubmit: e => { e.preventDefault(); dispSalvaDaCampo(); } }, el('input', { type: 'text', id: 'disp-nome', maxlength: 40, autocomplete: 'off', placeholder: 'Nome', 'aria-label': 'Nome della disposizione da salvare' }), el('button.bo', { type: 'submit', id: 'disp-salva', testo: 'Salva' })),
      el('h3', { testo: 'Comandi' }),
      el('div.disp-riga', {}, el('input', { type: 'search', id: 'disp-cerca', value: DISP.cerca, autocomplete: 'off', placeholder: 'Cerca un comando', 'aria-label': 'Cerca un comando', oninput: e => { DISP.cerca = e.target.value; elenco.replaceChildren(...dispElencoComandi()); } })),
      elenco,
      el('div.disp-riga.disp-fondo', {}, el('button.bo', { type: 'button', id: 'disp-ripristina', testo: 'Ripristina', title: 'Torna alla disposizione di partenza', onclick: dispRipristina }), el('span.cresce'), el('button.bo', { type: 'button', id: 'disp-fine', testo: 'Fine', onclick: () => dispPersonalizza(false) }))];
  } });
for (const nome of ['disposizione', 'laterale']) alla(nome, () => { if (DISP.personalizza) { const corpo = NODI_PANNELLI.personalizza.querySelector('.pannello-corpo'), y = corpo.scrollTop; pannelliAggiorna(nome); corpo.scrollTop = y; } });
alla('modo', modo => { if (modo !== 'desktop' && DISP.personalizza) dispPersonalizza(false); });
alla('stato', () => { if (DISP.personalizza) pannelliAggiorna('laterale'); });

// ---------- menu Vista ----------
voceMenu({ menu: 'Vista', id: 'sep-disposizione', separatore: true, ordine: 800 });
voceMenu({ menu: 'Vista', id: 'pannelli', titolo: 'Pannelli', icona: 'disposizione', ordine: 810, aiuto: 'disposizione', descrizione: 'Quali pannelli si vedono.',
  sotto: () => dispPannelliDaMostrare().map(id => ({ titolo: dispTitolo(id), spunta: dispSiVede(id), fai: () => dispMostra(id, !dispSiVede(id)) })) });
voceMenu({ menu: 'Vista', id: 'disposizione', titolo: 'Disposizione', icona: 'schede', ordine: 820, aiuto: 'disposizione', descrizione: 'Classica, a schede, o una di quelle salvate.',
  sotto: () => [...DISP_ASPETTI.map(([a, nome]) => ({ titolo: nome, segno: dispAttuale().aspetto === a, fai: () => dispCambia({ ...dispCopia(dispAttuale()), aspetto: a }) })),
    ...(dispSalvate().length ? [{ separatore: true }] : []), ...dispSalvate().map(v => ({ titolo: v.nome, fai: () => dispApriSalvata(v.nome) })), { separatore: true }, { titolo: 'Ripristina', fai: dispRipristina }] });
voceMenu({ menu: 'Vista', id: 'personalizza', titolo: 'Personalizza', icona: 'personalizza', ordine: 830, aiuto: 'personalizza', descrizione: 'Aggiunge, toglie e sposta pulsanti, barre e pannelli.', fai: () => dispPersonalizza(true) });

// ---------- Impostazioni ----------
sezioneImpostazioni({ id: 'disposizione', ordine: 10, vista: () => sezione('disposizione', 'Disposizione', dispAttuale().aspetto === 'schede' ? 'A schede' : 'Classica',
  campo('Strumenti', info('disposizione'), segmenti('disposizione', 'Strumenti', DISP_ASPETTI, dispAttuale().aspetto, a => { dispCambia({ ...dispCopia(dispAttuale()), aspetto: a }); disegna(); })),
  dispSalvate().length > 0 && campo('Disposizioni salvate', info('personalizza'), el('div.azioni', {}, dispSalvate().map((v, i) => el('button.btn', { type: 'button', id: 'imp-disposizione-' + i, testo: v.nome, onclick: () => { dispApriSalvata(v.nome); disegna(); avviso('Disposizione: ' + v.nome); } })))),
  el('div.azioni', {}, modoDi() === 'desktop' && el('button.btn', { type: 'button', id: 'imp-personalizza', testo: 'Personalizza', onclick: () => { location.hash = '#'; setTimeout(() => dispPersonalizza(true), 60); } }),
    el('button.btn', { type: 'button', id: 'imp-ripristina', testo: 'Ripristina', onclick: () => { dispRipristina(); disegna(); } }))) });

// ---------- il comando ----------
comando({
  nome: 'disposizione', sigla: 'DISP', alias: ['LAYOUT-INTERFACCIA', 'PERSONALIZZA'], titolo: 'Disposizione', gruppo: 'vista', icona: 'disposizione', ordine: 80, tavolozza: false, solaLettura: true, assistente: false,
  parametri: {
    azione: { tipo: 'scelta', valori: ['classica', 'schede', 'personalizza', 'salva', 'apri', 'elimina', 'pannello', 'ripristina'], facoltativo: true, predefinito: 'personalizza', descrizione: 'Che cosa fare con la disposizione di barre, pannelli e pulsanti' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome della disposizione da salvare, aprire o eliminare; per pannello, il nome del pannello' },
    lato: { tipo: 'scelta', valori: DISP_LATI, facoltativo: true, descrizione: 'Per pannello: il bordo a cui agganciarlo' }
  },
  aiuto: {
    breve: 'Sceglie la disposizione di menu, pulsanti e pannelli, la salva con un nome, la ripristina.',
    passi: ['Scegli l\'azione. Invio a vuoto apre Personalizza.', 'Se serve, scrivi il nome; per un pannello scegli anche il lato.'],
    opzioni: 'Classica e Schede cambiano l\'aspetto. Salva, Apri ed Elimina lavorano sulle disposizioni con un nome. Pannello aggancia un pannello (per esempio Lucidi) o gli Strumenti a un lato. Ripristina torna alla partenza.',
    esempio: 'DISP pannello Lucidi sinistra Invio',
    attenzione: 'La disposizione vale su questo dispositivo e non cambia il disegno: non è un passo di Annulla.'
  },
  esegui(ctx, { azione = 'personalizza', nome, lato }) {
    if (azione === 'personalizza') { dispPersonalizza(true); return { messaggio: 'Personalizza aperto' }; }
    if (azione === 'ripristina') { dispCambia({ ...dispVuota(), aspetto: dispAttuale().aspetto }); return { messaggio: 'Disposizione di partenza' }; }
    if (azione === 'salva') return { messaggio: 'Disposizione salvata: ' + dispSalvaCome(nome) };
    if (azione === 'apri') return { messaggio: 'Disposizione: ' + dispApriSalvata(nome) };
    if (azione === 'elimina') return { messaggio: 'Eliminata: ' + dispEliminaSalvata(nome) };
    if (azione === 'pannello') {
      const cercato = String(nome || '').trim().toLowerCase(), id = ['tavolozza', ...Object.keys(PANNELLI)].find(x => x.toLowerCase() === cercato || dispTitolo(x).toLowerCase() === cercato);
      if (!id) throw erroreUtente('Il pannello ' + (nome || '') + ' non c\'è', 'argomento');
      if (!lato) throw erroreUtente('Manca il lato: ' + DISP_LATI.join(', '), 'argomento');
      dispCambia(dispSposta(dispAttuale(), id, { lato }));
      return { messaggio: dispTitolo(id) + ' ' + DISP_NOMI_LATI[lato] };
    }
    dispCambia({ ...dispCopia(dispAttuale()), aspetto: azione });
    return { messaggio: 'Disposizione ' + (azione === 'schede' ? 'a schede' : 'classica') };
  },
  *guida(ctx) {
    const azione = yield chiedi.opzione('Disposizione', ['Classica', 'Schede', 'Personalizza', 'Salva', 'Apri', 'Elimina', 'Pannello', 'Ripristina'], { predefinito: 'Personalizza', facoltativo: true });
    const scelta = (azione || 'Personalizza').toLowerCase(), argomenti = { azione: scelta };
    if (scelta === 'salva') argomenti.nome = yield chiedi.testo('Nome della disposizione');
    if (scelta === 'apri' || scelta === 'elimina') {
      if (!dispSalvate().length) throw erroreUtente('Nessuna disposizione salvata', 'vuoto');
      argomenti.nome = yield chiedi.opzione('Quale disposizione', dispSalvate().map(v => v.nome));
    }
    if (scelta === 'pannello') {
      argomenti.nome = yield chiedi.opzione('Quale pannello', ['tavolozza', ...Object.keys(PANNELLI)].map(dispTitolo));
      argomenti.lato = (yield chiedi.opzione('Da che lato', ['Sinistra', 'Alto', 'Destra', 'Basso'])).toLowerCase();
    }
    ctx.esegui(argomenti);
  }
});

// ---------- "Lettura": perché mancano gli strumenti ----------
const DISP_FORZA = 'strumenti-comunque';   // preferenza di questo dispositivo: strumenti a schermo anche in una finestra piccola
const dispForzati = () => !!(D && D.imp.stati[DISP_FORZA]);
// dispPiccola() -> true se la finestra è sotto la misura che serve agli strumenti (modoDi, 55-stato.js)
const dispPiccola = () => innerWidth < MODO_LARGO || innerHeight < MODO_ALTO;
function dispForza(si) { D.imp.stati[DISP_FORZA] = si; salva(); applicaModo(); notizia('stato'); }
function dispLettura() {
  const dito = soloDito(), forzati = dispForzati() && !dito && dispPiccola();
  const righe = dito ? ['Questo dispositivo si usa solo con il dito: qui il disegno si legge e si naviga, e le modifiche passano dall\'assistente.', 'Per disegnare a mano collega un mouse, o apri l\'app su un computer.']
    : forzati ? ['Gli strumenti sono a schermo in una finestra più piccola del previsto: alcune parti possono restare strette.']
    : [`La finestra è di ${innerWidth} x ${innerHeight} pixel. Gli strumenti di disegno, i pannelli e la riga di comando compaiono da ${MODO_LARGO} x ${MODO_ALTO} in su.`, 'Per riaverli allarga la finestra, o riduci lo zoom del browser con Ctrl e il tasto meno.'];
  const f = finestra('Lettura', el('h2', { testo: forzati ? 'Strumenti in una finestra piccola' : 'Perché mancano gli strumenti' }), ...righe.map(testo => el('p', { testo })),
    el('div.azioni', {}, el('button.btn', { type: 'button', testo: 'Chiudi', onclick: () => f.close() }),
      !dito && el('button.btn.principale', { type: 'button', id: 'strumenti-comunque', testo: forzati ? 'Torna alla lettura' : 'Mostra comunque gli strumenti', onclick: () => { f.close(); dispForza(!forzati); } })));
}

gdVoce('disposizione', 'area', 71); gdVoce('personalizza', 'area', 72); gdVoce('pannelli-posto', 'area', 73);
