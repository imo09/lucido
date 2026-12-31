// ELENCO DI COMANDI A SCHERMO: la finestra in cui incollarlo, con gli errori trovati, e il pannello Proposta, che elenca gli oggetti di una
// proposta in attesa, di chiunque sia, e permette di toglierli uno per uno. La striscia con Accetta e Rifiuta resta quella di 59-lavoro.js.

Object.assign(ICONE, { elenco: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01' });
voceMenu({ menu: 'File', comando: 'elenco', titolo: 'Importa un elenco di comandi', ordine: 72 });
voceMenu({ menu: 'File', comando: 'istruzioni', titolo: 'Istruzioni per un assistente esterno', ordine: 74 });

// elcCopia(testo, detto): negli appunti; se il browser non lo permette lo fa scaricare
async function elcCopia(testo, detto, nomeFile) {
  const di = frase => { const qui = document.getElementById('elc-detto'); if (qui) qui.textContent = frase; else avviso(frase); };   // con la finestra aperta gli avvisi in basso stanno sotto il velo
  try { await navigator.clipboard.writeText(testo); di(detto); }
  catch (e) { scarica(nomeFile, testo, 'text/plain'); di('Scaricato: ' + nomeFile); }
}
ELC.consegna = testo => elcCopia(testo, 'Istruzioni copiate: incollale in una chat', 'istruzioni.txt');
ELC.apri = () => elcFinestra();

function elcFinestra() {
  const letto = { prova: null, testo: '', attesa: 0 };
  const testo = el('textarea.elc-testo', { id: 'elc-testo', rows: 9, spellcheck: 'false', placeholder: '[ { "comando": "muro", "argomenti": { ... } } ]', oninput: () => { clearTimeout(letto.attesa); letto.attesa = setTimeout(controlla, 250); } });
  const esito = el('div', { id: 'elc-esito', role: 'status' }), scelta = el('input', { type: 'file', id: 'elc-file', hidden: true, accept: '.json,.txt', onchange: async () => { if (scelta.files[0]) { testo.value = await scelta.files[0].text(); controlla(); } } });
  const origine = el('button.btn', { type: 'button', id: 'elc-origine', testo: 'Metti in 0;0', onclick: () => inserisci(true) }), punto = el('button.btn.principale', { type: 'button', id: 'elc-punto', testo: 'Scegli il punto', onclick: () => inserisci(false) });
  function controlla() {
    clearTimeout(letto.attesa);
    letto.testo = testo.value;
    const r = letto.prova = testo.value.trim() ? elcControlla(W.doc, testo.value) : null;
    origine.disabled = punto.disabled = !r || !r.oggetti.length;
    if (!r) return void esito.replaceChildren();
    const errori = elcErrori(r.errori, r.totale);
    esito.replaceChildren(...[
      r.oggetti.length > 0 && el('p', { id: 'elc-riassunto', testo: conta(r.oggetti.length, 'oggetto pronto', 'oggetti pronti') + ', da ' + conta(r.quanti, 'comando', 'comandi') + (r.errori.length ? '. I comandi con errori restano fuori.' : '') }),
      ...r.note.map(n => el('p.elc-nota', { testo: n })),
      r.errori.length > 0 && el('p.errore', { testo: conta(r.errori.length, 'errore', 'errori') }),
      r.errori.length > 0 && el('ol.elc-errori', { id: 'elc-errori', tabindex: '0', 'aria-label': 'Errori' }, r.errori.map(e => el('li', { testo: (e.n ? e.n + '. ' + (e.comando || 'senza comando') + (e.nome ? ' "' + e.nome + '"' : '') + ': ' : '') + e.testo }))),
      r.errori.length > 0 && el('button.btn', { type: 'button', id: 'elc-copia-errori', testo: 'Copia gli errori', onclick: () => elcCopia(errori, 'Errori copiati: rimandali a chi ha fatto l\'elenco', 'errori.txt') })].filter(Boolean));
  }
  function inserisci(inOrigine) {
    if (letto.testo !== testo.value) controlla();
    if (!letto.prova || !letto.prova.oggetti.length) return;
    const conErrori = letto.prova.errori.length > 0, dati = testo.value;
    f.close();
    if (!inOrigine) { ELC.testo = dati; ELC.conErrori = conErrori; avviaComando('elenco', 'finestra'); return; }
    if (faiComando('elenco', { testo: dati, conErrori }, 'finestra').ok) elcInquadra(W.registro.proposta.differenze().aggiunti);
  }
  const f = finestra('Importa un elenco di comandi', el('div.finestra-testa', {}, el('h2', { testo: 'Importa un elenco di comandi' }), info('assistente-esterno')),
    el('p', { testo: 'Dai le istruzioni e le tue specifiche a un assistente esterno, poi incolla qui la sua risposta.' }),
    el('div.azioni.elc-inizio', {}, el('button.btn', { type: 'button', id: 'elc-istruzioni', testo: 'Copia le istruzioni', onclick: () => faiComando('istruzioni', {}, 'finestra') }), el('button.btn', { type: 'button', id: 'elc-scegli', testo: 'Scegli un file', onclick: () => scelta.click() }), scelta),
    el('p.elc-nota', { id: 'elc-detto', role: 'status' }),
    el('label', { for: 'elc-testo', testo: 'Elenco' }), testo, esito,
    el('div.azioni', {}, el('button.btn', { type: 'button', testo: 'Annulla', onclick: () => f.close() }), origine, punto));
  f.classList.add('elc-finestra');
  controlla();
  testo.focus();
}

// elcInquadra(oggetti): se non si vedono tutti, porta la vista su di loro
function elcInquadra(oggetti) {
  const p = W.registro.proposta, rq = oggetti.reduce((r, o) => rqUnisci(r, oggettoIngombro(p ? p.doc : W.doc, o)), rqVuoto());
  if (rqEVuoto(rq) || rqContiene(vistaRiquadro(W.vista), rq)) return;
  vistaInquadra(W.vista, rq, 0.15);
  notizia('vista');
}

// ---------- pannello Proposta ----------
const ELC_VISTA = { evidenza: null, quanti: 200 };   // evidenza: gli id evidenziati; quanti: oltre questi l'elenco si accorcia
const elcEvidenzia = ids => { ELC_VISTA.evidenza = ids; ridisegnaSopra(); };
const ELC_GENERI = { aggiunto: '', tolto: 'Toglie: ', cambiato: 'Cambia: ' };

pannello({
  id: 'proposta', titolo: 'Proposta', ordine: 5, aiuto: 'proposta-oggetti', ascolta: ['proposta', 'aperto'],
  azioni: () => W.registro.proposta && el('button.bq', { type: 'button', id: 'elc-sposta', 'aria-label': 'Sposta tutta la proposta', title: 'Sposta tutta la proposta (PSP)', 'data-comando': 'proposta-sposta', onclick: () => avviaComando('proposta-sposta', 'pannello') }, icona('sposta')),
  disegna: () => {
    const p = W.registro.proposta;
    document.body.dataset.proposta = p ? 'si' : 'no';
    ELC_VISTA.evidenza = null;
    if (!p) return [];
    const gruppi = elcVoci(p), altro = p.differenze().altro, togli = oggetti => faiComando('proposta-togli', { oggetti });
    const evidenzia = ids => ({ onpointerenter: () => elcEvidenzia(ids), onpointerleave: () => elcEvidenzia(null), onfocusin: () => elcEvidenzia(ids), onfocusout: () => elcEvidenzia(null) });
    let restano = ELC_VISTA.quanti;
    const totale = gruppi.reduce((n, g) => n + g.voci.length, 0), crea = [[altro.lucidi, 'lucido', 'lucidi'], [altro.blocchi, 'blocco', 'blocchi']].filter(([n]) => n > 0).map(([n, uno, tanti]) => conta(n, uno, tanti)).join(', ');
    return [
      !totale && el('p.pannello-nota', { testo: 'Nessun oggetto nella proposta' }),
      ...gruppi.flatMap(g => {
        const mostrate = g.voci.slice(0, restano), ids = g.voci.map(v => v.id);
        restano -= mostrate.length;
        return mostrate.length ? [el('div.elc-riga.elc-gruppo', { 'data-lucido': g.nome, ...evidenzia(ids) }, el('h3', { testo: g.nome + ' (' + g.voci.length + ')' }), el('button.bl', { type: 'button', id: 'elc-togli-' + g.lucido, 'aria-label': 'Togli dalla proposta tutto ciò che sta su ' + g.nome, title: 'Togli tutti', onclick: () => togli(ids.join(', ')) }, icona('cestino'))),
          ...mostrate.map(v => el('div.elc-riga', { 'data-oggetto': v.id, 'data-genere': v.genere, ...evidenzia([v.id]) },
            el('button.elc-nome', { type: 'button', id: 'elc-voce-' + v.id, testo: ELC_GENERI[v.genere] + v.testo, title: v.testo + ': mostra sul disegno', onclick: () => { elcInquadra([v.oggetto]); elcEvidenzia([v.id]); } }),
            el('button.bl', { type: 'button', id: 'elc-togli-' + v.id, 'aria-label': 'Togli dalla proposta: ' + v.testo, title: v.genere === 'aggiunto' ? 'Togli dalla proposta' : 'Lascia com\'è nel disegno', onclick: () => togli(v.id) }, icona('cestino'))))] : [];
      }),
      totale > ELC_VISTA.quanti && el('p.pannello-nota', { testo: 'E altri ' + (totale - ELC_VISTA.quanti) }),
      crea && el('p.pannello-nota', { testo: 'Tocca anche: ' + crea })
    ];
  }
});
// l'oggetto indicato nel pannello si vede sul disegno con il segno dell'evidenza
sovrapposizione((c, { vista, colore: tono, lavoro }) => {
  const p = lavoro.registro.proposta;
  if (!ELC_VISTA.evidenza || !p) return;
  for (const id of ELC_VISTA.evidenza) { const o = docOggetto(p.doc, id) || docOggetto(lavoro.doc, id); if (o) tracciaOggetto(c, docOggetto(p.doc, id) ? p.doc : lavoro.doc, o, vista, { colore: tono('--evidenza'), largo: 3, tratto: [] }); }
  c.setLineDash([]); c.globalAlpha = 1;
}, 40);
