// GUIDA COMPLETA E CATALOGO DEI COMANDI (modulo 4): le due schermate, i comandi che le aprono, le voci di menu.
// Capitoli, ricerca e dati vengono da 45b-guida-indice.js; i testi da AIUTO e dal registro dei comandi. Qui c'è solo la pagina.
//
// Indirizzi: #guida (indice), #guida/chiave (una voce, aperta), #guida/cap-id (un capitolo), #guida/stato-id (un interruttore
// della barra di stato), #catalogo (la tabella dei comandi). Ogni voce è un <details id="guida-chiave">: è la forma che il
// guscio aveva già, e resta così perché le "i" e i loro rimandi continuino a funzionare.

Object.assign(ICONE, { guida: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18ZM9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.9M12 16.6v.1' });

let gdTesto = '';          // ciò che si sta cercando nella Guida: resta passando da una voce all'altra
let gdTestoComandi = '';   // lo stesso, nel catalogo

// gdEsiste('comando-linea') -> true se #guida/chiave porta da qualche parte: una voce, un capitolo, un interruttore
function gdEsiste(chiave) {
  if (!chiave) return false;
  if (chiave.startsWith('cap-')) return gdIndice().some(c => c.id === chiave.slice(4));
  if (chiave.startsWith('stato-') && STATI[chiave.slice(6)]) return true;
  return !!guidaVoci()[chiave];
}
// gdApri('comando-linea') apre la Guida su una voce; gdApri('', 'muro') la apre cercando una parola; gdApri() sull'indice
function gdApri(chiave = '', cerca = '') {
  gdTesto = cerca;
  const meta = '#guida' + (chiave ? '/' + chiave : '');
  if (location.hash === meta) rotta(); else location.hash = meta;
}

// gdTasti('Ctrl+Maiusc+Z') -> i tasti disegnati uno per uno; un gesto del mouse resta una frase
function gdTasti(tasti, gesto) {
  if (gesto) return [el('span.gd-gesto', { testo: tasti })];
  return tasti.split(', ').flatMap((combinazione, i) => [i > 0 && ' ', el('span.gd-combinazione', {}, combinazione.split('+').flatMap((t, j) => [j > 0 && '+', el('kbd', { testo: t })]))]);
}

// ---------- una voce ----------
// La voce scritta ha la forma del guscio: frase breve (non ripetuta a chi arriva da un rimando, che l'ha appena letta) e paragrafi.
// La voce di un comando aggiunge ciò che sa il registro: passi numerati, scheda, parametri.
function gdVoceNodo(nome, voce, aperta) {
  const def = voce.comando && comandoTrova(voce.comando), scheda = def && gdComandoScheda(def, scorciatoieDi(def.nome));
  const paragrafo = ([parte, titolo]) => parte === 'come' && def
    ? [el('p', {}, el('b', { testo: titolo + '. ' })), el('ol.gd-passi', {}, def.aiuto.passi.map(p => el('li', { testo: p })))]
    : el('p', {}, el('b', { testo: titolo + '. ' }), voce[parte]);
  return el('details.sezione.scheda.gd-voce', { id: 'guida-' + nome, 'data-gd': nome, open: aperta },
    el('summary', {}, el('span.sezione-titolo.cresce', { testo: voce.titolo }), icona('freccia')),
    el('div.sezione-corpo', {}, !aperta && el('p', { testo: voce.breve }),
      PARAGRAFI.filter(([parte]) => voce[parte]).flatMap(paragrafo),
      scheda && el('dl.gd-scheda', {}, scheda.righe.map(([k, v]) => el('div', {}, el('dt', { testo: k }), el('dd', { testo: v })))),
      scheda && scheda.parametri.length > 0 && [el('p', {}, el('b', { testo: 'Parametri. ' }), 'Sono gli argomenti del comando quando lo si chiama in un colpo, come fa l\'assistente.'),
        el('ul.gd-parametri', {}, scheda.parametri.map(p => el('li', {}, el('code', { testo: p.nome }), ' ' + p.tipo + '. ' + p.testo + '. '
          + (p.valori ? 'Valori: ' + p.valori + '. ' : '') + (p.dovuto ? 'Dovuto.' : p.predefinito ? 'Se manca vale ' + p.predefinito + '.' : 'Facoltativo.'))))]));
}

// ---------- le parti dei capitoli che nascono dai registri ----------
// Scorciatoie: i tasti di scorciatoia() e degli interruttori di stato, più i gesti descritti con scorcGesto
function gdScorcBlocco() {
  return scorcTabella(SCORCIATOIE, STATI).map(g => el('div.gd-gruppo', { 'data-gd-gruppo': g.id }, el('h3', { testo: g.titolo }),
    el('dl.gd-tasti', {}, g.righe.map(r => el('div', { 'data-gd-testo': gdNorma(r.tasti + ' ' + r.titolo + ' ' + r.nota) },
      el('dt', {}, gdTasti(r.tasti, g.id === 'mouse' || g.id === 'tocco')), el('dd', {}, el('span', { testo: r.titolo }), r.nota && el('span.tenue', { testo: r.nota })))))));
}
// Interruttori della barra di stato: uno per riga, con il suo tasto. Ognuno ha un indirizzo: #guida/stato-orto
function gdStatiBlocco() {
  return el('div.gd-gruppo', { 'data-gd-gruppo': 'stati' }, el('h3', { testo: 'Interruttori della barra di stato' }),
    el('dl.gd-tasti', {}, perOrdine(STATI).map(s => el('div.gd-stato', { id: 'guida-stato-' + s.id, 'data-gd-testo': gdNorma(s.titolo + ' ' + (s.tasto || '') + ' ' + (s.descrizione || '')) },
      el('dt', {}, el('b', { testo: s.titolo }), s.tasto && gdTasti(s.tasto)),
      el('dd', {}, el('span', { testo: (s.descrizione || s.titolo) + '. ' + (s.predefinito ? 'Acceso' : 'Spento') + ' in partenza.' }), s.daCollegare && el('span.tenue', { testo: 'Non ancora attivo in questa versione.' }))))));
}
// Comandi: gruppo per gruppo, nell'ordine del registro
function gdComandiBlocco(chiavi, voci, chiave) {
  const gruppi = [];
  for (const nome of chiavi) {
    const def = comandoTrova(voci[nome].comando), titolo = GRUPPI[def.gruppo].titolo;
    let g = gruppi.find(g => g.titolo === titolo);
    if (!g) gruppi.push(g = { titolo, nodi: [] });
    g.nodi.push(gdVoceNodo(nome, voci[nome], nome === chiave));
  }
  return [el('a.btn.gd-al-catalogo', { href: '#catalogo', testo: 'Catalogo dei comandi' }),
    ...gruppi.map(g => el('div.gd-gruppo', { 'data-gd-gruppo': g.titolo }, el('h3', { testo: g.titolo }), g.nodi))];
}

// ---------- ricerca: nasconde ciò che non risponde, senza togliere nulla dalla pagina ----------
// gdFiltra(radice, testo) -> quante voci restano. Le voci portano data-gd (la chiave), le righe delle tabelle data-gd-testo.
function gdFiltra(radice, testo) {
  const cerca = gdNorma(testo), trovate = new Set(gdCerca(cerca).map(v => v.chiave)), parole = cerca.split(/\s+/).filter(Boolean);
  let restano = 0;
  for (const nodo of radice.querySelectorAll('[data-gd]')) { nodo.hidden = !!cerca && !trovate.has(nodo.dataset.gd); if (!nodo.hidden && !nodo.closest('.gd-indice')) restano++; }
  for (const nodo of radice.querySelectorAll('[data-gd-testo]')) { nodo.hidden = !!cerca && !parole.every(p => p.length > 2 ? nodo.dataset.gdTesto.includes(p) : nodo.dataset.gdTesto.split(/[^a-z0-9]+/).includes(p)); if (!nodo.hidden && cerca) restano++; }
  const vuoto = nodo => !nodo.querySelector('[data-gd]:not([hidden]), [data-gd-testo]:not([hidden])');
  for (const nodo of radice.querySelectorAll('[data-gd-gruppo]')) nodo.hidden = !!cerca && vuoto(nodo);
  for (const nodo of radice.querySelectorAll('.gd-capitolo')) nodo.hidden = !!cerca && vuoto(nodo);
  for (const nodo of radice.querySelectorAll('.gd-al-catalogo')) nodo.hidden = !!cerca;
  for (const nodo of radice.querySelectorAll('[data-gd-cap]')) { const c = radice.querySelector('#guida-cap-' + nodo.dataset.gdCap); nodo.hidden = !!cerca && (!c || c.hidden); }
  const esito = radice.querySelector('.gd-esito');
  if (esito) esito.textContent = !cerca ? '' : restano ? conta(restano, 'voce trovata', 'voci trovate') + ': Invio apre la prima' : 'Nessuna voce: prova con un\'altra parola';
  return restano;
}
// Il campo di ricerca, uguale nella Guida e nel catalogo. alCambio riceve il testo; conInvio la prima voce trovata.
function gdCampoCerca(id, etichetta, valore, alCambio) {
  const campo = el('input.casella', { id, type: 'search', autocomplete: 'off', spellcheck: 'false', value: valore, placeholder: 'una parola o una sigla',
    oninput: () => alCambio(campo.value),
    onkeydown: e => {
      if (e.key !== 'Enter' || !campo.value.trim()) return;
      const prima = gdCerca(campo.value)[0];
      if (prima) { e.preventDefault(); location.hash = '#guida/' + prima.chiave; }
    } });
  bozze[id] = valore;   // la schermata ridisegnata rimette nei campi ciò che ricorda: qui deve ricordare questo
  return el('div.gd-cerca', {}, el('label', { for: id, testo: etichetta }), campo, el('p.gd-esito.tenue', { role: 'status' }));
}

// ---------- schermata della Guida ----------
function gdVista(chiave) {
  const voci = guidaVoci(), indice = gdIndice(voci);
  if (chiave && gdTesto && !gdCerca(gdTesto, voci).some(v => v.chiave === chiave)) gdTesto = '';   // la voce richiesta non deve restare nascosta dalla ricerca
  const corrente = chiave && chiave.startsWith('cap-') ? chiave.slice(4) : gdCapitoloDi(chiave, indice);
  const radice = el('div.gd', {});
  const navigazione = el('nav.gd-indice', { 'aria-label': 'Indice della Guida' },
    gdCampoCerca('gd-cerca', 'Cerca nella Guida', gdTesto, testo => { gdTesto = testo; gdFiltra(radice, testo); }),
    el('ol', {}, indice.map(c => el('li', { 'data-gd-cap': c.id },
      el('a', { href: '#guida/cap-' + c.id, 'aria-current': c.id === corrente ? 'true' : false, testo: c.titolo }),
      c.id === corrente && c.voci.length > 0 && el('ul', {}, c.voci.map(k => el('li', {}, el('a', { href: '#guida/' + k, 'aria-current': k === chiave ? 'page' : false, testo: voci[k].titolo }))))))));
  const contenuto = el('div.gd-contenuto', {}, indice.map(c => {
    const scritte = c.voci.filter(k => !voci[k].comando), comandi = c.voci.filter(k => voci[k].comando);
    return el('section.gd-capitolo', { id: 'guida-cap-' + c.id, 'aria-label': c.titolo },
      el('h2', { testo: c.titolo }), c.intro && el('p.gd-intro', { testo: c.intro }),
      scritte.map(k => gdVoceNodo(k, voci[k], k === chiave)),
      c.genera === 'scorciatoie' && gdScorcBlocco(), c.genera === 'stati' && gdStatiBlocco(),
      comandi.length > 0 && gdComandiBlocco(comandi, voci, chiave));
  }));
  radice.append(navigazione, contenuto);
  gdFiltra(radice, gdTesto);
  // su schermo largo l'indice scorre per conto suo: la voce corrente deve trovarsi in vista
  requestAnimationFrame(() => { const qui = navigazione.querySelector('ul a[aria-current], ol > li > a[aria-current]'); if (qui && navigazione.scrollHeight > navigazione.clientHeight) navigazione.scrollTop = qui.offsetTop - navigazione.clientHeight / 2; });
  return [radice];
}
// La Guida di base del guscio (70-impostazioni.js) si registra dopo questo file, perché il suo numero è più alto: senza altro
// vincerebbe lei. Qui la voce "guida" delle schermate diventa una proprietà che la lascia cadere e tiene la Guida completa;
// chiunque altro registri di nuovo la schermata la sostituisce come sempre (contratti, sezione G).
let gdSchermata = { nome: 'guida', titolo: 'Guida', vista: gdVista };
Object.defineProperty(VISTE, 'guida', { enumerable: true, configurable: true, get: () => gdSchermata, set: def => { if (def.vista !== vistaGuida) gdSchermata = def; } });

// ---------- schermata del catalogo dei comandi ----------
function gdVistaCatalogo() {
  const radice = el('div.gd-catalogo', {});
  radice.append(
    el('p.gd-intro', { testo: 'Ogni comando ha una sigla per la riga di comando e uno strumento per l\'assistente. Tocco: si usa a mano anche da tablet e telefono. Una riga apre la voce del comando nella Guida.' }),
    gdCampoCerca('gd-cerca-comandi', 'Cerca un comando', gdTestoComandi, testo => { gdTestoComandi = testo; gdFiltra(radice, testo); }),
    ...gdCatalogo().map(g => el('section.scheda.gd-gruppo-comandi', { 'aria-label': g.titolo, 'data-gd-gruppo': g.id },
      el('h2', { testo: g.titolo }),
      el('div.gd-comando.gd-intestazione', { 'aria-hidden': 'true' }, el('span', { testo: 'Sigla' }), el('span', { testo: 'Comando' }), el('span', { testo: 'Assistente' }), el('span', { testo: 'Tocco' })),
      el('ul', {}, g.comandi.map(c => el('li', { 'data-gd': c.guida }, el('a.gd-comando', { href: '#guida/' + c.guida, id: 'catalogo-' + c.nome,
        'aria-label': c.titolo + ', sigla ' + (c.sigla || c.nome.toUpperCase()) + ', strumento ' + c.strumento + (c.tocco ? ', si usa al tocco' : '') + (c.solaLettura ? ', sola lettura' : '') },
        el('span.gd-sigla', { testo: c.sigla || c.nome.toUpperCase() }), el('span.gd-nome', {}, el('b', { testo: c.titolo }), el('span.tenue', { testo: c.breve })),
        el('span.gd-strumento', { testo: c.strumento }), el('span.gd-tocco', { testo: c.tocco ? 'sì' : 'no' }))))))),
    el('section.scheda.blocco.gd-ingressi', {}, el('h2', { testo: 'Tre ingressi, un solo registro' }), el('p', { testo: AIUTO['gd-comandi'].come }), el('p', { testo: AIUTO['gd-comandi'].attenzione }),
      el('a.rimando', { href: '#guida/gd-comandi', testo: 'Approfondisci' })));
  gdFiltra(radice, gdTestoComandi);
  return [radice];
}
schermata({ nome: 'catalogo', titolo: 'Comandi', vista: gdVistaCatalogo });

// ---------- comandi: così Guida, catalogo e scorciatoie si aprono anche dalla riga di comando e li conosce l'assistente ----------
gruppoComandi({ id: 'aiuto', titolo: 'Aiuto', ordine: 95 });

// gdTestoVoce(voce) -> la voce in parole, su più righe: è ciò che l'assistente riceve quando chiede aiuto su un argomento
function gdTestoVoce(voce) { return [voce.titolo, voce.breve, ...PARAGRAFI.filter(([parte]) => voce[parte]).map(([parte, titolo]) => titolo + '. ' + voce[parte])].join('\n'); }

comando({
  nome: 'guida', sigla: 'GU', alias: ['AIUTO', 'HELP'], titolo: 'Guida', gruppo: 'aiuto', ordine: 10, solaLettura: true, tocco: true,
  parametri: { voce: { tipo: 'testo', facoltativo: true, descrizione: 'La voce da aprire: nome o sigla di un comando, oppure una parola da cercare', invito: 'Voce da aprire, o Invio per l\'indice' } },
  aiuto: {
    breve: 'Apre la Guida: sull\'indice, sulla voce di un comando o su ciò che risponde a una parola.',
    passi: ['Scrivi GU e Invio.', 'Scrivi il nome o la sigla di un comando, oppure una parola da cercare; Invio a vuoto apre l\'indice.'],
    opzioni: 'Dal mouse: F1 con il cursore fermo su un pulsante apre la voce di quel pulsante.',
    esempio: 'GU linea Invio',
    attenzione: 'La Guida è una schermata a parte: il tasto Indietro riporta al disegno, che resta com\'era.'
  },
  esegui(ctx, { voce }) {
    const chiave = gdTrova(voce), voci = guidaVoci(), trovate = voce && !chiave ? gdCerca(voce, voci).slice(0, 8) : [];
    if (ctx.fonte !== 'assistente') gdApri(chiave, chiave ? '' : voce || '');
    return { voce: chiave, testo: chiave ? gdTestoVoce(voci[chiave]) : '', trovate: trovate.map(v => ({ voce: v.chiave, titolo: voci[v.chiave].titolo })),
      messaggio: chiave ? 'Guida: ' + voci[chiave].titolo : voce ? 'Guida: ' + conta(trovate.length, 'voce', 'voci') + ' per "' + voce + '"' : 'Guida aperta' };
  }
});
comando({
  nome: 'comandi', sigla: 'CMD', titolo: 'Catalogo dei comandi', gruppo: 'aiuto', ordine: 20, solaLettura: true, tocco: true, subito: true,
  aiuto: {
    breve: 'Apre il catalogo: la tabella di tutti i comandi con sigla, nome dello strumento per l\'assistente e uso al tocco.',
    passi: ['Scrivi CMD e Invio, oppure scegli Catalogo dei comandi dal menu Aiuto.', 'Cerca per nome o per sigla; una riga apre la voce del comando nella Guida.'],
    esempio: 'CMD Invio'
  },
  esegui(ctx) {
    if (ctx.fonte !== 'assistente') location.hash = '#catalogo';
    return { gruppi: gdCatalogo().map(g => ({ gruppo: g.titolo, comandi: g.comandi.map(c => ({ nome: c.nome, sigla: c.sigla, titolo: c.titolo, strumento: c.strumento, tocco: c.tocco })) })), messaggio: 'Catalogo dei comandi aperto' };
  }
});

// ---------- menu Aiuto e pulsante in barra ----------
voceMenu({ menu: 'Aiuto', id: 'guida', titolo: 'Guida', tasti: 'F1', ordine: 10, aiuto: 'gd-primi-passi', descrizione: 'Apre la Guida completa, con indice e ricerca.', fai: () => gdApri() });
voceMenu({ menu: 'Aiuto', comando: 'comandi', ordine: 20 });
azioneBarra({ id: 'guida', titolo: 'Guida', icona: 'guida', ordine: 90, tasti: 'F1', aiuto: 'gd-primi-passi', descrizione: 'Apre la Guida completa. Con il cursore fermo su un pulsante, F1 apre la voce di quel pulsante.', fai: () => gdApri() });
