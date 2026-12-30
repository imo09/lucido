// SCORCIATOIE (modulo 4): la finestra rapida con la tabella dei tasti, il comando che la apre, i tasti della Guida.
// I tasti già collegati dal nucleo (57-riga.js, 56-area.js) non si toccano: qui si leggono dal registro e si mostrano.
// La tabella è la stessa del capitolo Scorciatoie della Guida (scorcTabella, 45b-guida-indice.js).

// scorcFinestra(): la tabella in una finestra, senza lasciare il disegno. Si chiude con Esc, con Chiudi o toccando fuori.
function scorcFinestra() {
  if (document.querySelector('dialog[open]')) return null;
  const f = finestra('Scorciatoie',
    el('h2', { testo: 'Scorciatoie' }),
    el('div.scorc-elenco', { tabindex: '0', role: 'group', 'aria-label': 'Tasti e gesti' }, gdScorcBlocco()),
    el('div.azioni', {},
      el('a.btn', { href: '#guida/cap-scorciatoie', id: 'scorc-guida', testo: 'Apri nella Guida', onclick: e => { e.preventDefault(); scorcChiudiPoi(f, () => gdApri('cap-scorciatoie')); } }),
      el('button.btn.principale', { type: 'button', id: 'scorc-chiudi', testo: 'Chiudi', onclick: () => f.close() })));
  f.classList.add('scorc-finestra');
  f.id = 'scorc-finestra';
  f.querySelector('#scorc-chiudi').focus();
  return f;
}
// La finestra tiene un passo in più nella cronologia e lo restituisce chiudendosi (50-interfaccia.js): per cambiare schermata
// si aspetta che l'abbia restituito, altrimenti il passo nuovo verrebbe tolto subito.
function scorcChiudiPoi(f, poi) {
  if (history.state && history.state.finestra) addEventListener('popstate', () => setTimeout(poi, 0), { once: true }); else setTimeout(poi, 0);
  f.close();
}

comando({
  nome: 'scorciatoie', sigla: 'SCO', alias: ['TASTI'], titolo: 'Scorciatoie', gruppo: 'aiuto', ordine: 30, solaLettura: true, tocco: true, subito: true,
  aiuto: {
    breve: 'Mostra la tabella delle scorciatoie da tastiera e dei gesti del mouse, in una finestra sopra il disegno.',
    passi: ['Premi Maiusc+F1, oppure scrivi SCO e Invio.', 'Chiudi con Esc: il disegno e il comando in corso restano come erano.'],
    esempio: 'SCO Invio',
    attenzione: 'La tabella è letta dal registro delle scorciatoie: un tasto aggiunto da un modulo compare da solo.'
  },
  esegui(ctx) {
    if (ctx.fonte !== 'assistente') scorcFinestra();
    return { gruppi: scorcTabella(SCORCIATOIE, STATI).map(g => ({ gruppo: g.titolo, tasti: g.righe.map(r => ({ tasti: r.tasti, che: r.titolo })) })), messaggio: '' };
  }
});

// F1 è della Guida e Maiusc+F1 della finestra rapida. F1 lo raccoglie 66-suggerimenti.js, che sa su quale pulsante sta il cursore;
// è registrato anche qui perché compaia nella tabella, nei menu e nei suggerimenti come tutti gli altri tasti.
scorciatoia({ tasti: 'F1', comando: 'guida' });
scorciatoia({ tasti: 'Maiusc+F1', comando: 'scorciatoie' });
voceMenu({ menu: 'Aiuto', comando: 'scorciatoie', ordine: 30 });
