// LA FINESTRA DEGLI STILI DI QUOTA: l'elenco con l'anteprima di ognuno, a destra lo stile scelto da regolare con l'anteprima dal vivo.
// Le modifiche stanno in una bozza finché non si salva; tutto ciò che cambia il disegno passa dal comando DST (63-disegno-quote-stili.js).

const DIS_FIN = { f: null, doc: null, scelto: '', bozze: new Map() };   // bozze: nome -> lo stile con le modifiche non ancora salvate
DIS_PAGINA.stili = () => disStiliApri();
const disFinQuote = () => W.selezione.elenco().filter(id => disEQuota(docOggetto(W.doc, id)));
const disFinStile = nome => DIS_FIN.bozze.get(nome) || disStileDi(W.doc, nome);

// disStiliApri('Frecce'): apre la finestra su quello stile; senza nome, su quello corrente
function disStiliApri(nome) {
  if (DIS_FIN.doc !== W.doc) Object.assign(DIS_FIN, { doc: W.doc, bozze: new Map() });
  DIS_FIN.scelto = nome && disStileDi(W.doc, nome) ? nome : disStileCorrente(W.doc);
  if (DIS_FIN.f) return disFinAggiorna();
  const f = DIS_FIN.f = finestra('Stili di quota', el('div.finestra-testa', {}, el('h2', { testo: 'Stili di quota' }), info('dis-stili-quota')),
    el('div.dst-piano', {}, el('div.dst-lato', {}, el('div.dst-elenco', { id: 'dst-elenco', role: 'group', 'aria-label': 'Stili del disegno' }),
      el('button.btn', { type: 'button', id: 'dst-nuovo', testo: 'Nuovo stile', onclick: () => disFinCopia(DIS_OBLIQUO, 'Stile') })), el('div.dst-scheda', { id: 'dst-scheda' })),
    el('div.azioni.dst-fine', {}, el('button.btn', { type: 'button', id: 'dst-applica', onclick: disFinApplica }), el('button.btn', { type: 'button', id: 'dst-chiudi', testo: 'Chiudi', onclick: () => f.close() }), el('button.btn.principale', { type: 'button', id: 'dst-salva', testo: 'Salva modifiche', onclick: disFinSalva })));
  f.classList.add('dst-finestra');
  f.addEventListener('close', () => {
    DIS_FIN.f = null;
    const sospese = [...DIS_FIN.bozze.keys()];
    if (sospese.length) avviso('Modifiche non salvate: ' + sospese.join(', '), { azione: { testo: 'Riprendi', fai: () => disStiliApri(sospese[0]) }, durata: 10 });
  });
  disFinAggiorna();
  document.querySelector('.dst-voce[data-scelta="si"] .dst-scegli').focus();
}
function disFinAggiorna() {
  if (!DIS_FIN.f) return;
  for (const nome of [...DIS_FIN.bozze.keys()]) if (!disStileDi(W.doc, nome)) DIS_FIN.bozze.delete(nome);
  if (!disStileDi(W.doc, DIS_FIN.scelto)) DIS_FIN.scelto = disStileCorrente(W.doc);
  const rimetti = campoTieni(DIS_FIN.f), elenco = document.getElementById('dst-elenco'), alto = elenco.scrollTop, quante = disStiliConta(W.doc), corrente = disStileCorrente(W.doc);
  elenco.replaceChildren(...disStili(W.doc).map((s, i) => disFinVoce(s, i, quante.get(s.nome) || 0, corrente)));
  elenco.scrollTop = alto;
  document.getElementById('dst-scheda').replaceChildren(...disFinScheda());
  rimetti();
  disFinDopo();
}
// ciò che cambia a ogni ritocco: le anteprime e i pulsanti in fondo
function disFinDopo() {
  const scelte = disFinQuote().length, applica = document.getElementById('dst-applica');
  applica.textContent = scelte ? 'Applica ' + (scelte === 1 ? 'alla quota scelta' : 'alle ' + scelte + ' quote scelte') : 'Applica alle quote scelte';
  applica.disabled = !scelte;
  applica.title = scelte ? '' : 'Prima di aprire la finestra scegli le quote';
  for (const x of DIS_FIN.f.querySelectorAll('[data-nome]')) x.textContent = x.dataset.nome + (DIS_FIN.bozze.has(x.dataset.nome) ? ' *' : '');
  document.getElementById('dst-salva').disabled = !DIS_FIN.bozze.has(DIS_FIN.scelto);
  const lascia = document.getElementById('dst-lascia');
  if (lascia) lascia.hidden = !DIS_FIN.bozze.has(DIS_FIN.scelto);
  for (const tela of DIS_FIN.f.querySelectorAll('canvas')) disFinDipingi(tela, disFinStile(tela.dataset.stile), tela.id === 'dst-tela');
}
function disFinVoce(s, i, quante, corrente) {
  const eCorrente = s.nome === corrente;
  return el('div.dst-voce', { 'data-scelta': s.nome === DIS_FIN.scelto ? 'si' : 'no' },
    el('button.dst-scegli', { type: 'button', id: 'dst-voce-' + i, 'aria-pressed': String(s.nome === DIS_FIN.scelto), 'aria-label': s.nome + ', ' + conta(quante, 'quota', 'quote') + (eCorrente ? ', corrente' : ''), onclick: () => { DIS_FIN.scelto = s.nome; disFinAggiorna(); } },
      el('canvas.dst-mini', { 'data-stile': s.nome }), el('strong', { 'data-nome': s.nome, testo: s.nome }), el('small', { testo: quante ? conta(quante, 'quota', 'quote') : 'Non usato' })),
    eCorrente ? el('span.dst-corrente', { testo: 'Corrente' }) : el('button.bo', { type: 'button', id: 'dst-usa-' + i, title: 'Le quote nuove avranno questo stile', 'aria-label': 'Usa ' + s.nome + ' per le quote nuove', testo: 'Usa', onclick: () => disFinFai({ azione: 'corrente', nome: s.nome }, s.nome) }));
}

// ---------- la scheda ----------
// disFinCambia({ campo: valore }): ritocca la bozza; undefined riporta al valore automatico. I campi restano quelli, perché il cambiamento può
// arrivare mentre si va su un altro campo o si preme un pulsante; si rifanno solo se il segno è un altro
function disFinCambia(campi) {
  const nome = DIS_FIN.scelto, vero = disStileDi(W.doc, nome), nuovo = Object.fromEntries(Object.entries({ ...disFinStile(nome), ...campi }).filter(([, v]) => v !== undefined));
  const segno = disFinStile(nome).segno;
  if (disStiliUguali(vero, nuovo)) DIS_FIN.bozze.delete(nome); else DIS_FIN.bozze.set(nome, nuovo);
  if (segno !== nuovo.segno) return disFinAggiorna();
  const intero = disStileIntero(nuovo);
  for (const c of DIS_FIN.f.querySelectorAll('[data-misura]')) c.placeholder = disFinAutomatica(intero[c.dataset.misura]);
  disFinDopo();
}
const disFinNumero = n => String(Math.round(n * 1e4) / 1e4).replace('.', ','), disFinAutomatica = n => (n === undefined ? 'nessuna' : disFinNumero(n));
function disFinScheda() {
  const nome = DIS_FIN.scelto, s = disFinStile(nome), intero = disStileIntero(s), pronto = disStilePronto(nome), scritto = disStileScritto(W.doc, nome);
  const riga = (id, titolo, controllo, largo) => el('div.tex-campo' + (largo ? '.dst-largo' : ''), {}, el('label', { for: id, testo: titolo }), controllo);
  const scrivi = (id, titolo, valore, cambia, altro = {}) => riga(id, titolo, el('input.casella', { type: 'text', id, autocomplete: 'off', value: valore, ...altro, onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); e.target.dispatchEvent(new Event('change', { bubbles: true })); } if (e.key === 'Escape') { e.preventDefault(); DIS_FIN.f.close(); } },
    oninput: () => { document.getElementById('dst-salva').disabled = false; },
    onchange: e => { if (e.target.value !== valore || e.target.ariaInvalid) { valore = e.target.value; cambia(valore, e.target); } else disFinDopo(); } }));
  // una misura in millimetri: vuota è automatica, e il segnaposto dice quanto vale adesso
  const mm = (k, titolo) => scrivi('dst-' + k, titolo, s[k] === undefined ? '' : disFinNumero(s[k]), (testo, c) => {
    const v = testo.trim() ? leggiNumero(testo) : undefined, { min, max } = DIS_STILE_CAMPI[k];
    if (v !== undefined && !disStileCampo(k, v)) { c.setAttribute('aria-invalid', 'true'); return void avviso(DIS_STILE_TITOLI[k] + ': da ' + disFinNumero(min) + ' a ' + max + ' mm'); }
    c.removeAttribute('aria-invalid');
    disFinCambia({ [k]: v });
  }, { inputmode: 'decimal', placeholder: disFinAutomatica(intero[k]), 'data-misura': k });
  const scelta = (id, titolo, voci, ora, cambia, largo) => riga(id, titolo, el('select.casella', { id, onkeydown: e => e.stopPropagation(), onchange: e => cambia(e.target.value) }, voci.map(([valore, testo]) => el('option', { value: valore, testo, selected: valore === ora }))), largo);
  const tinta = (k, titolo) => scelta('dst-' + k, titolo, [['', 'Dal lucido'], ...INCHIOSTRI.map(n => [n, n[0].toUpperCase() + n.slice(1)]), ...(s[k] && !INCHIOSTRI.includes(s[k]) ? [[s[k], s[k]]] : [])], s[k] || '', v => disFinCambia({ [k]: v || undefined }));
  const penna = (k, titolo) => scelta('dst-' + k, titolo, [['', k === 'segnoPenna' ? 'Come la linea' : 'Dal lucido'], ...[...new Set([...PENNE, ...(s[k] ? [s[k]] : [])])].sort((a, b) => a - b).map(x => [String(x), misura(x) + ' mm'])], s[k] ? String(s[k]) : '', v => disFinCambia({ [k]: v ? Number(v) : undefined }));
  const testo = (k, titolo) => scrivi('dst-' + k, titolo, s[k] || '', v => disFinCambia({ [k]: v || undefined }), { maxlength: String(DIS_STILE_CAMPI[k].max), placeholder: 'nessuno' });
  const gruppo = (titolo, ...figli) => el('fieldset.dst-gruppo', {}, el('legend', { testo: titolo }), el('div.dst-campi', {}, figli));
  const senza = nome === DIS_OBLIQUO ? disQuoteTutte(W.doc).filter(o => !disStileDi(W.doc, o.stile)) : [], prese = senza.filter(o => o.altezzaCarta > 0).length, metri = senza.length - prese;
  const nota = prese || metri ? [prese && conta(prese, 'quota già disegnata prende', 'quote già disegnate prendono') + ' le modifiche a questo stile', metri && conta(metri, 'quota con l\'altezza in metri resta', 'quote con l\'altezza in metri restano') + ' com\'' + (metri === 1 ? 'è' : 'erano')].filter(Boolean).join('; ') + '.' : '';
  return [
    el('canvas.dst-tela', { id: 'dst-tela', role: 'img', 'aria-label': 'Anteprima di ' + nome + ' in scala 1:100', 'data-stile': nome }),
    el('div.dst-testa', {}, pronto ? el('strong', { testo: nome }) : scrivi('dst-nome', 'Nome', nome, (v, c) => disFinNome(nome, v, c), { maxlength: '40' }),
      el('button.btn', { type: 'button', id: 'dst-duplica', testo: 'Duplica', onclick: () => disFinCopia(nome, nome) }),
      pronto ? (scritto && !disStiliUguali(disStileDi(W.doc, nome), DIS_PRONTI.find(p => p.nome === nome)) ? el('button.btn', { type: 'button', id: 'dst-elimina', testo: 'Com\'era', title: 'Riporta lo stile pronto ai valori di partenza', onclick: () => disFinElimina(nome) }) : null)
        : el('button.btn', { type: 'button', id: 'dst-elimina', testo: 'Elimina', onclick: () => disFinElimina(nome) }),
      el('button.btn.piatto', { type: 'button', id: 'dst-lascia', testo: 'Lascia le modifiche', onclick: () => { DIS_FIN.bozze.delete(nome); disFinAggiorna(); } })),
    nota ? el('p.nota', { testo: nota }) : null,
    gruppo('Segno', scelta('dst-segno', 'Segno', [['tratto', 'Tratto obliquo'], ['freccia', 'Freccia piena'], ['aperta', 'Freccia aperta'], ['punto', 'Punto'], ['nessuno', 'Nessuno']], disSegnoScelto(s), v => disFinCambia(disSegnoCampi(v))),
      s.segno === 'nessuno' ? null : mm('segnoLungo', s.segno === 'punto' ? 'Larghezza' : 'Lunghezza'), s.segno === 'nessuno' ? null : penna('segnoPenna', 'Spessore'), s.segno === 'tratto' ? mm('prosegue', 'Linea oltre il tratto') : null),
    gruppo('Linea di quota', penna('penna', 'Spessore'), tinta('colore', 'Colore, anche del segno')),
    gruppo('Linee di riferimento', penna('pennaRif', 'Spessore'), tinta('coloreRif', 'Colore'), mm('oltre', 'Oltre la linea'), mm('distacco', 'Distacco dall\'oggetto'), mm('lungoRif', 'Lunghezza fissa')),
    gruppo('Scritta', scrivi('dst-altezza', 'Altezza', disFinNumero(s.altezzaCarta), (v, c) => { const n = leggiNumero(v); if (!(n >= 0.1 && n <= 50)) { c.setAttribute('aria-invalid', 'true'); return void avviso('Altezza del testo: da 0,1 a 50 mm'); } c.removeAttribute('aria-invalid'); disFinCambia({ altezzaCarta: n }); }, { inputmode: 'decimal' }),
      scelta('dst-unita', 'Unità', [['m', 'Metri'], ['cm', 'Centimetri'], ['mm', 'Millimetri']], s.unita, unita => disFinCambia({ unita })), scelta('dst-decimali', 'Decimali', [0, 1, 2, 3].map(n => [String(n), String(n)]), String(s.decimali), v => disFinCambia({ decimali: Number(v) })),
      mm('stacco', 'Distanza dalla linea'), testo('prefisso', 'Prefisso'), testo('suffisso', 'Suffisso'), tinta('coloreTesto', 'Colore')),
    el('p.nota', { testo: 'Lunghezze e distanze in millimetri sulla carta; un campo vuoto segue l\'altezza del testo.' })
  ].filter(Boolean);
}

// ---------- azioni ----------
// disFinFai(argomenti, scelto): un comando DST, poi la finestra si rifà su quello stile
function disFinFai(argomenti, scelto) {
  const esito = faiComando('stilequota', argomenti);
  if (esito.ok && scelto !== undefined) DIS_FIN.scelto = scelto;
  disFinAggiorna();
  return esito;
}
function disFinSalva() {
  const nome = DIS_FIN.scelto, b = DIS_FIN.bozze.get(nome);
  if (!b) return;
  const campi = Object.keys(DIS_STILE_TITOLI), togli = campi.filter(k => b[k] === undefined).join(',');
  const esito = faiComando('stilequota', { azione: 'cambia', nome, carta: b.altezzaCarta, segno: disSegnoScelto(b), unita: b.unita, decimali: b.decimali, ...Object.fromEntries(campi.filter(k => b[k] !== undefined).map(k => [k, b[k]])), ...(togli ? { togli } : {}) });
  if (esito.ok) { DIS_FIN.bozze.delete(nome); avviso(esito.messaggio); }
  disFinAggiorna();
}
// il nome nuovo di una copia: "Frecce 2", "Frecce 3"
function disFinCopia(da, radice) {
  let n = radice === 'Stile' ? 1 : 2;
  const pulita = radice.replace(/ \d+$/, '').slice(0, 36);
  while (disStileTrova(W.doc, pulita + ' ' + n)) n++;
  disFinFai({ azione: 'duplica', nome: da, nuovo: pulita + ' ' + n }, pulita + ' ' + n);
  const c = document.getElementById('dst-nome');
  if (c) { c.focus(); c.select(); }
}
function disFinNome(nome, nuovo, campoNome) {
  const b = DIS_FIN.bozze.get(nome), esito = faiComando('stilequota', { azione: 'rinomina', nome, nuovo });
  if (!esito.ok) { campoNome.value = nome; return; }
  if (b) { DIS_FIN.bozze.delete(nome); DIS_FIN.bozze.set(esito.esito.stile, { ...b, nome: esito.esito.stile }); }
  DIS_FIN.scelto = esito.esito.stile;
  disFinAggiorna();
}
function disFinElimina(nome) { const esito = faiComando('stilequota', { azione: 'elimina', nome }); if (!esito.ok) return; DIS_FIN.bozze.delete(nome); avviso(esito.messaggio, { azione: { testo: 'Annulla', fai: () => { faiComando('annulla', {}); disFinAggiorna(); } } }); disFinAggiorna(); }
function disFinApplica() {
  const nome = DIS_FIN.scelto, quote = disFinQuote();
  if (DIS_FIN.bozze.has(nome)) { disFinSalva(); if (DIS_FIN.bozze.has(nome)) return; }
  const esito = disFinFai({ azione: 'applica', nome, oggetti: quote });
  if (esito.ok) avviso(esito.messaggio);
}

// ---------- anteprime ----------
// una fila in scala 1:100 con una misura stretta, 30 cm, e una larga; nell'anteprima grande anche un raggio. Sono quote vere, con il loro stile.
// La grandezza è sempre quella, così gli stili si confrontano; si riduce solo per uno stile che non ci starebbe.
function disFinFila(s, grande) {
  const doc = { scala: 100, stiliQuota: [{ ...s, nome: 'x' }], lucidi: [{ id: 'l', nome: 'l', visibile: true, colore: 'nero', penna: 0.18, tipoLinea: 'continua' }], blocchi: {}, oggetti: [] };
  const xs = grande ? [0, 1.2, 1.5, 4.1] : [0, 0.3, 2.8], su = grande ? 0.75 : 0.42;
  doc.oggetti = xs.slice(1).map((x, i) => ({ id: 'q' + i, tipo: 'quota', lucido: 'l', da: [xs[i], 0], a: [x, 0], linea: [0, su], modo: 'orizzontale', altezza: 0.18, stile: 'x', testo: '' }));
  for (const [i, campi] of disOrdinaFile(doc, doc.oggetti.map((_, n) => n))) Object.assign(doc.oggetti[i], campi);
  if (grande) doc.oggetti.push({ id: 'r', tipo: 'quota-raggiale', lucido: 'l', centro: [5.1, 0.45], raggio: 0.45, linea: [5.75, 1.1], diametro: false, altezza: 0.18, stile: 'x', testo: '' });
  const sotto = [{ p: 'linea', punti: [[xs[0], 0], [xs.at(-1), 0]] }, ...xs.map(x => ({ p: 'linea', punti: [[x, 0], [x, -0.15]] })), ...(grande ? [{ p: 'linea', punti: [[5.55, 0.45], [4.65, 0.45]], archi: [1, 1], chiusa: true }] : [])];
  return { sotto, quote: doc.oggetti.flatMap(o => TIPI[o.tipo].primitive(o, doc)) };
}
function disFinDipingi(tela, s, grande) {
  const largo = tela.clientWidth, alto = tela.clientHeight, dpr = Math.max(1, devicePixelRatio || 1), c = tela.getContext('2d');
  if (!largo || !alto || !s) return;
  const { sotto, quote } = disFinFila(s, grande), r = [...sotto, ...quote].reduce((t, x) => rqUnisci(t, primIngombro(x)), rqVuoto()), zoom = Math.min(largo / (grande ? 6.8 : 3.2), (largo - 16) / (r.x2 - r.x1), (alto - 12) / (r.y2 - r.y1)), v = { ...vistaNuova(), cx: (r.x1 + r.x2) / 2, cy: (r.y1 + r.y2) / 2, zoom, largo, alto, giro: 0 }, suo = docLucido(W.doc, W.doc.corrente), lucido = W.doc.lucidi.find(l => l.nome === 'QUOTE') || suo, penna = x => Math.max(0.8, x / 10 * zoom);
  Object.assign(tela, { width: Math.round(largo * dpr), height: Math.round(alto * dpr) });
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, largo, alto);
  for (const x of sotto) traccia(c, x, v, { colore: inchiostro('piombo'), largo: penna(0.25), tratto: [] });
  for (const x of quote) traccia(c, x, v, { colore: inchiostro(x.colore || lucido.colore), largo: penna(x.penna || lucido.penna), tratto: [] });
}
