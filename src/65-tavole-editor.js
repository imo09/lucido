// EDITOR DEL CARTIGLIO: una schermata (#cartiglio/idTavola). Il cartiglio si vede com'è sulla carta; le caselle si scelgono con un clic e
// i bordi fra colonne, righe e caselle si trascinano, o si muovono con le frecce. Si lavora su una copia: solo Salva scrive, con il comando
// SALVACARTIGLIO, e mette il cartiglio fra i propri di questo dispositivo.

const TVED = { tavola: null, c: null, scelta: [0, 0, 0], passi: [], nome: '', nodo: null, campo: false };
const TVED_MINIMO = 4;   // lato minimo di una casella, in millimetri

const tvedTavola = () => (W && W.doc.tavole.find(t => t.id === TVED.tavola)) || null;
const tvedVoce = () => { const [i, j, k] = TVED.scelta, col = TVED.c.colonne[i], riga = col && col.righe[j]; return (riga && riga.celle[k]) || null; };
// tvedCambia(fn): un passo dell'editor: fn cambia la copia di lavoro, poi si ridisegna
function tvedCambia(fn) {
  TVED.passi.push(JSON.stringify(TVED.c)); if (TVED.passi.length > 100) TVED.passi.shift();
  fn(TVED.c);
  const t = tvedTavola(); TVED.c = tavCartiglioVero(TVED.c, tavCartiglioPosto(TVED.c, t));
  if (!tvedVoce()) TVED.scelta = [0, 0, 0];
  if (TVED.campo) tavDopo(tvedDisegna); else tvedDisegna();
}
function tvedVista(chiave) {
  const t = W && W.doc.tavole.find(v => v.id === chiave), base = t && tavCartiglio(W.doc, t.cartiglio);
  if (!base) return [el('p', { testo: W ? 'Questa tavola non ha un cartiglio da modificare.' : 'Apri prima un disegno.' }), el('a.btn', { href: '#', testo: 'Torna al disegno' })];
  if (TVED.tavola !== chiave || !TVED.c) {
    const { fisso, ...resto } = copia(base);
    let nome = base.nome;
    if (fisso) { nome = 'Mio cartiglio'; for (let n = 2; tavCartiglio(W.doc, nome); n++) nome = 'Mio cartiglio ' + n; }
    Object.assign(TVED, { tavola: chiave, c: tavCartiglioVero(resto, tavCartiglioPosto(base, t)), scelta: [0, 0, 0], passi: [], nome });
  }
  TVED.nodo = el('div.tved', { id: 'cartiglio' });
  setTimeout(tvedDisegna);   // le misure servono quando il nodo è nella pagina
  return [TVED.nodo];
}
schermata({ nome: 'cartiglio', titolo: 'Modifica cartiglio', vista: tvedVista });
alla('aperto', () => { TVED.tavola = TVED.c = null; });
addEventListener('hashchange', () => { if (!location.hash.startsWith('#cartiglio') && !location.hash.startsWith('#guida')) TVED.tavola = TVED.c = null; });

function tvedDisegna() {
  const t = tvedTavola(), nodo = TVED.nodo;
  if (!t || !nodo || !nodo.isConnected) return;
  const c = TVED.c, posto = tavCartiglioPosto(c, t), L = posto.x2 - posto.x1, A = posto.y2 - posto.y1, rq = { x1: 0, y1: 0, x2: L, y2: A }, voce = tvedVoce(), scorso = nodo.querySelector('.tved-finestra');
  const attivo = document.activeElement && nodo.contains(document.activeElement) && document.activeElement.dataset.fuoco, scorri = scorso ? [scorso.scrollLeft, scorso.scrollTop] : [0, 0];
  const k = Math.max(Math.min((nodo.clientWidth - 30) / L, innerHeight * 0.55 / A, 5), 2.4), pc = (v, su) => v / su * 100 + '%';
  const cambia = campi => tvedCambia(() => { const v = tvedVoce(); for (const [chiave, valore] of Object.entries(campi)) if (valore === undefined) delete v[chiave]; else v[chiave] = valore; });
  // il cartiglio in SVG, com'è sulla carta, con i dati veri di questa tavola
  const segni = tavCartiglioSegni(W.doc, t, { cartiglio: c, rq }), nero = espRuoloChiaro('--ink-nero'), m = 0.5;
  const foglio = el('div.tved-foglio', { stile: { width: L * k + 'px', height: A * k + 'px', background: espRuoloChiaro('--rialzo'), color: nero } },
    stampaNodo(`<svg xmlns="${ESP_SPAZIO}" viewBox="${-m / 2} ${-m / 2} ${espN(L + m)} ${espN(A + m)}" fill="none" preserveAspectRatio="none" aria-hidden="true" font-family="${ESP_CARATTERE}">${segni.map(s => tavSegnoSvg(s, A, nero)).join('')}</svg>`));
  const celle = tavCartiglioCelle(c, rq);
  for (const x of celle) {
    const qui = [x.colonna, x.riga, x.cella], v = x.voce, cosa = v.campo ? TAV_CAMPI[v.campo].titolo : v.immagine ? 'Immagine' : v.testo || 'vuota';
    foglio.append(el('button.tved-cella', { type: 'button', 'data-fuoco': 'cella-' + qui.join('-'), 'data-cella': qui.join('-'), 'aria-pressed': String(qui.join() === TVED.scelta.join()), 'aria-label': 'Casella: ' + cosa, title: cosa,
      stile: { left: pc(x.x1, L), top: pc(A - x.y2, A), width: pc(x.x2 - x.x1, L), height: pc(x.y2 - x.y1, A), outlineColor: espRuoloChiaro('--accento-testo') }, onclick: () => { TVED.scelta = qui; tvedDisegna(); } }));
  }
  // un bordo che si muove: sposta misura dall'elemento prima a quello dopo
  const bordo = (id, verso, posa, elenco, i, campo, titolo) => {
    const sposta = d => { const giusto = Math.max(TVED_MINIMO - elenco()[i][campo], Math.min(elenco()[i + 1][campo] - TVED_MINIMO, d)), due = n => Math.round(n * 100) / 100; elenco()[i][campo] = due(elenco()[i][campo] + giusto); elenco()[i + 1][campo] = due(elenco()[i + 1][campo] - giusto); };
    const avanti = verso === 'vertical' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'], misuraOra = elenco()[i][campo];
    foglio.append(el('div.tved-bordo', { role: 'separator', tabindex: '0', 'data-fuoco': id, 'data-bordo': id, 'aria-orientation': verso, 'aria-label': titolo, 'aria-valuenow': misura(misuraOra).replace(',', '.'), 'aria-valuetext': misura(misuraOra) + ' mm', stile: posa,
      onkeydown: e => { const n = avanti.indexOf(e.key); if (n < 0) return; e.preventDefault(); tvedCambia(() => sposta((n ? 1 : -1) * (e.shiftKey ? 10 : 1))); },
      onpointerdown: e => {
        e.preventDefault();
        const da = verso === 'vertical' ? e.clientX : e.clientY, prima = JSON.stringify(TVED.c);
        let mosso = false;
        const muovi = ev => { TVED.c = JSON.parse(prima); sposta(Math.round(((verso === 'vertical' ? ev.clientX : ev.clientY) - da) / k * 2) / 2); mosso = true; tvedDisegna(); const b = nodo.querySelector(`[data-bordo="${id}"]`); if (b) b.dataset.mosso = 'si'; };
        const fine = () => { removeEventListener('pointermove', muovi); removeEventListener('pointerup', fine); removeEventListener('pointercancel', fine); if (mosso) { TVED.passi.push(prima); tvedDisegna(); } };
        addEventListener('pointermove', muovi); addEventListener('pointerup', fine); addEventListener('pointercancel', fine);
      } }));
  };
  const col = i => TVED.c.colonne[i];
  c.colonne.forEach((colonna, i) => {
    const sue = celle.filter(x => x.colonna === i), x2 = Math.max(...sue.map(x => x.x2)), x1 = Math.min(...sue.map(x => x.x1));
    if (i < c.colonne.length - 1) bordo('c' + i, 'vertical', { left: pc(x2, L), top: '0', height: '100%' }, () => TVED.c.colonne, i, 'largo', 'Larghezza della colonna ' + (i + 1));
    colonna.righe.forEach((riga, j) => {
      const nella = sue.filter(x => x.riga === j), { y1, y2 } = nella[0];
      if (j < colonna.righe.length - 1) bordo('r' + i + '-' + j, 'horizontal', { left: pc(x1, L), width: pc(x2 - x1, L), top: pc(A - y1, A) }, () => col(i).righe, j, 'alto', 'Altezza della riga ' + (j + 1));
      nella.forEach((x, n) => { if (n < nella.length - 1) bordo('b' + i + '-' + j + '-' + n, 'vertical', { left: pc(x.x2, L), top: pc(A - y2, A), height: pc(y2 - y1, A) }, () => col(i).righe[j].celle, n, 'largo', 'Larghezza della casella ' + (n + 1)); });
    });
  });

  const pulsante = (id, testo, fai, spento = false) => el('button.btn', { type: 'button', 'data-fuoco': id, 'data-azione': id, testo, disabled: spento, onclick: fai });
  const riquadro = (etichetta, controllo, corto) => el('label.tved-campo' + (corto ? '.corto' : ''), {}, el('span.etichetta', { testo: etichetta }), controllo);
  const casella = (id, valore, alCambio, altro = {}) => el('input.casella', { type: 'text', name: id, 'data-fuoco': id, value: valore, autocomplete: 'off', onchange: e => { TVED.campo = true; try { alCambio(e.target.value); } finally { TVED.campo = false; } }, ...altro });
  const numero = (id, valore, minimo, alCambio) => casella(id, misura(valore), v => { const n = leggiMisura(v); if (n >= minimo) alCambio(n); else { avviso('Serve una misura in millimetri, almeno ' + misura(minimo)); tavDopo(tvedDisegna); } }, { inputmode: 'decimal' });
  const [i, j, n] = TVED.scelta, genere = voce.campo || (voce.immagine ? 'immagine' : voce.testo !== undefined ? 'testo' : ''), disegnaTesto = genere && genere !== 'logo' && genere !== 'immagine' && genere !== 'revisioni', sole = celle.length === 1;
  const metti = valore => {
    if (valore === 'immagine') return void tavScegliImmagine().then(src => (src ? cambia({ campo: undefined, testo: undefined, immagine: src, etichetta: undefined }) : tvedDisegna()));
    cambia({ campo: TAV_CAMPI[valore] ? valore : undefined, testo: valore === 'testo' ? voce.testo || 'Testo' : undefined, immagine: undefined, etichetta: undefined });
  };
  nodo.replaceChildren(
    el('div.tved-riga', {}, riquadro('Nome', casella('nome', TVED.nome, v => { TVED.nome = v.trim(); })), el('div.tved-campo', {}, el('span.etichetta', { testo: 'Posto' }),
      segmenti('tved-posto', 'Posto del cartiglio', [['basso', 'Fascia'], ['destra', 'Colonna'], ['angolo', 'Angolo']], c.posto, v => tvedCambia(x => { const u = tavUtile(t); x.posto = v; x.largo = v === 'basso' ? null : v === 'destra' ? 60 : Math.min(TAV_LARGO, u.x2 - u.x1); x.alto = v === 'destra' ? null : x.alto || 40; }))),
      c.posto !== 'basso' && riquadro('Larghezza, mm', numero('largo', c.largo, 20, v => tvedCambia(x => { x.largo = v; })), true), c.posto !== 'destra' && riquadro('Altezza, mm', numero('alto', c.alto, 8, v => tvedCambia(x => { x.alto = v; })), true), info('tavola-cartiglio')),
    el('div.tved-finestra', {}, foglio),
    el('div.tved-riga', {}, riquadro('Nella casella', el('select.casella', { name: 'contenuto', 'data-fuoco': 'contenuto', onchange: e => metti(e.target.value) }, [['', 'Vuota'], ['testo', 'Testo fisso'], ['immagine', 'Immagine'], ...Object.entries(TAV_CAMPI).map(([id, d]) => [id, d.titolo])].map(([v, testo]) => el('option', { value: v, testo, selected: v === genere })))),
      genere === 'testo' && riquadro('Testo', casella('testo', voce.testo, v => cambia({ testo: v }))),
      genere === 'immagine' && pulsante('immagine', 'Cambia immagine', () => metti('immagine')),
      genere && genere !== 'logo' && genere !== 'immagine' && riquadro('Etichetta', casella('etichetta', voce.etichetta === undefined ? (voce.campo ? TAV_CAMPI[voce.campo].titolo : '') : voce.etichetta, v => cambia({ etichetta: v.trim() }))),
      disegnaTesto && riquadro('Altezza del testo, mm', numero('h', voce.h || TAV_TESTO, 1, v => cambia({ h: v })), true),
      disegnaTesto && el('div.tved-campo', {}, el('span.etichetta', { testo: 'Allineamento' }), segmenti('tved-all', 'Allineamento', [['sx', 'Sinistra'], ['centro', 'Centro'], ['dx', 'Destra']], voce.all || 'sx', v => cambia({ all: v })))),
    el('div.azioni', {}, pulsante('dividi', 'Dividi la casella', () => tvedCambia(x => { const celleRiga = x.colonne[i].righe[j].celle, meta = celleRiga[n].largo / 2; celleRiga[n].largo = meta; celleRiga.splice(n + 1, 0, { largo: meta }); TVED.scelta = [i, j, n + 1]; })),
      pulsante('riga', 'Riga sotto', () => tvedCambia(x => { const righe = x.colonne[i].righe, meta = righe[j].alto / 2; righe[j].alto = meta; righe.splice(j + 1, 0, { alto: meta, celle: [{ largo: x.colonne[i].largo }] }); TVED.scelta = [i, j + 1, 0]; })),
      pulsante('colonna', 'Colonna a destra', () => tvedCambia(x => { const meta = x.colonne[i].largo / 2; x.colonne[i].largo = meta; x.colonne.splice(i + 1, 0, { largo: meta, righe: [{ alto: A, celle: [{ largo: meta }] }] }); TVED.scelta = [i + 1, 0, 0]; })),
      pulsante('togli', 'Togli la casella', () => tvedCambia(x => { const colonna = x.colonne[i], riga = colonna.righe[j]; riga.celle.splice(n, 1); if (!riga.celle.length) colonna.righe.splice(j, 1); if (!colonna.righe.length) x.colonne.splice(i, 1); TVED.scelta = [0, 0, 0]; }), sole),
      pulsante('indietro', 'Annulla l\'ultimo passo', () => { TVED.c = JSON.parse(TVED.passi.pop()); if (!tvedVoce()) TVED.scelta = [0, 0, 0]; tvedDisegna(); }, !TVED.passi.length)),
    el('div.azioni', {}, el('a.btn', { href: '#', testo: 'Esci senza salvare' }), el('button.btn.principale', { type: 'button', 'data-azione': 'salva', testo: 'Salva', onclick: tvedSalva })));
  const finestraNuova = nodo.querySelector('.tved-finestra'), dove = attivo && nodo.querySelector(`[data-fuoco="${attivo}"]`);
  [finestraNuova.scrollLeft, finestraNuova.scrollTop] = scorri;
  if (dove) dove.focus({ preventScroll: true });
}
function tvedSalva() {
  const nome = TVED.nome.trim();
  if (!nome) return void avviso('Dai un nome al cartiglio');
  const { nome: via, titolo, ...disegno } = TVED.c, esito = faiComando('salvacartiglio', { nome, disegno: JSON.stringify(disegno), tavola: TVED.tavola }, 'pannello');
  if (!esito.ok) return;
  const mio = tavCartiglio(W.doc, nome);
  D.imp.cartigli = [...TAV_PROPRI.elenco().filter(c => c.nome.toLowerCase() !== nome.toLowerCase()), copia(mio)];
  salva();
  avviso('Cartiglio ' + nome + ' salvato: vale in tutti i disegni');
  location.hash = '#';
}
