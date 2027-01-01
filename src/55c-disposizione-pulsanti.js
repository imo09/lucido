// DISPOSIZIONE, I PULSANTI: la tavolozza (in colonna, o stesa in una fila) e le schede con i gruppi di pulsanti. Tutto nasce da
// dispStrumenti (55-disposizione.js), cioè dal registro dei comandi: qui non c'è un elenco di pulsanti.
// Ogni pulsante di comando dice nome e sigla (aria-label e title) e porta data-comando: da lì suggerimenti e Guida leggono il resto.
// Ciò che non ci sta in larghezza finisce nel pulsante "Altri strumenti"; in colonna, ciò che non ci sta in altezza va in "Altri" del suo gruppo.

// Nella disposizione a schede resta il menu File; le voci degli altri menu che non sono comandi già fra i pulsanti entrano nei gruppi:
// quello detto dalla voce (gruppo), quello di questa tabella, oppure quello del suo menu. null: la voce c'è già altrove.
const DISP_MENU_GRUPPO = { Modifica: 'modifica', Vista: 'vista', Inserisci: 'blocchi', Formato: 'lucidi', Strumenti: 'interroga', Aiuto: 'aiuto' };
const DISP_VOCI = { 'Modifica/tutto': ['selezione', 'selezionatutto'], 'Vista/estensioni': ['vista', 'tutto'], 'Vista/modello': ['vista', 'indietro'], 'Inserisci/libreria': [null], 'Strumenti/assistente': [null],
  'Inserisci/sottofondo-file': ['sottofondi', 'sottofondo-immagine'], 'Inserisci/sottofondo-disegno': ['sottofondi', 'sottofondo'], 'Formato/dati-cartiglio': [null], 'Aiuto/guida': [null] };

// dispVociNastro(gruppi) -> { gruppo: [voci] }: le voci di menu da mostrare come pulsanti nella disposizione a schede
function dispVociNastro(gruppi) {
  const giaPulsanti = new Set([...gruppi.flatMap(g => g.comandi.map(c => c.nome)), ...Object.values(AZIONI_BARRA).map(a => a.comando).filter(Boolean)]), tolti = dispAttuale().strumenti.tolti, esito = {};
  for (const v of perOrdine(VOCI_MENU)) {
    const def = v.comando && comandoTrova(v.comando);
    if (v.menu === 'File' || v.separatore || v.gruppo === null || v.raccoglie || (v.comando && (!def || giaPulsanti.has(def.nome) || tolti.includes(def.nome)))) continue;
    const [suo, segno] = DISP_VOCI[v.menu + '/' + v.id] || [], gruppo = GRUPPI[v.gruppo] ? v.gruppo : suo === undefined ? DISP_MENU_GRUPPO[v.menu] : suo;
    if (gruppo) (esito[gruppo] ||= []).push({ ...v, titolo: v.titolo || def.titolo, icona: v.icona || segno || (def && dispIcona(def)) || 'punti', fai: def ? () => avviaComando(def.nome, 'menu') : v.fai });
  }
  return esito;
}
const dispVoceComando = def => ({ titolo: def.titolo, icona: dispIcona(def) || 'punti', comando: def.nome, tasti: def.sigla || '', spenta: !!comandoAmmesso(W, def, { fonte: 'menu' }), fai: () => avviaComando(def.nome, 'tavolozza') });

// dispAvvia('linea'): ciò che fa un pulsante. Un comando che porta il nome di un pannello che si apre e si chiude, come LIBRERIA, lo apre anche
function dispAvvia(nome) { avviaComando(nome, 'tavolozza'); if (PANNELLI[nome] && PANNELLI[nome].mostra && !dispSiVede(nome)) dispMostra(nome, true); }
// il segno di un comando: la sua icona o, se non ne ha, le prime lettere della sigla
const dispSegno = c => { const nome = dispIcona(c); return nome ? icona(nome) : el('span.sigla', { 'aria-hidden': 'true', testo: (c.sigla || c.nome).slice(0, 4).toUpperCase() }); };
function dispNodoComando(c, forma) {
  const nome = c.titolo + (c.sigla ? ' (' + c.sigla + ')' : '');
  const b = el('button.strumento', { type: 'button', id: 'strumento-' + c.nome, 'aria-label': nome, title: nome, 'data-comando': c.nome, 'aria-pressed': 'false', 'data-minore': c.tavolozza === 'altri' && 'si',
    onclick: () => (DISP.personalizza ? menuApri(b, () => dispVociPulsante(c.nome)) : dispAvvia(c.nome)) }, dispSegno(c), forma === 'nastro' && el('span', { testo: c.titolo }));
  return b;
}
function dispNodoVoce(v, forma) {
  const b = el('button.strumento', { type: 'button', id: 'voce-' + v.menu.toLowerCase() + '-' + v.id, 'aria-label': v.titolo, title: v.titolo + (v.tasti ? ' (' + v.tasti + ')' : ''), 'aria-haspopup': v.sotto ? 'menu' : false,
    onclick: () => (v.sotto ? menuApri(b, v.sotto) : v.fai()) }, icona(v.icona), forma === 'nastro' && el('span', { testo: v.titolo }));
  b.dispVoce = v;
  return b;
}
// Un gruppo raccolto è un pulsante solo, che apre il menu dei suoi comandi
function dispNodoRaccolto(g, voci, forma) {
  const b = el('button.strumento', { type: 'button', id: 'strumento-gruppo-' + g.id, 'aria-label': g.titolo, title: g.titolo + ': tutti i comandi', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
    onclick: () => (DISP.personalizza ? menuApri(b, () => dispVociGruppo(g.id)) : menuApri(b, () => [...voci.map(v => ({ ...v, tasti: v.tasti || '' })), ...(voci.length ? [{ separatore: true }] : []), ...g.comandi.map(dispVoceComando)])) },
    icona(g.icona && ICONE[g.icona] ? g.icona : 'punti'), forma === 'nastro' && el('span', { testo: g.titolo }));
  return b;
}

// L'ultimo pulsante di un gruppo. In fila apre il menu dei comandi che non si vedono; in colonna ogni gruppo sta su una riga sola e qui c'è
// un più, che apre gli altri sul posto: aperto resta aperto, anche la volta dopo (D.imp.gruppiAperti).
const dispAperti = () => (Array.isArray(D.imp.gruppiAperti) ? D.imp.gruppiAperti : []);
function dispNodoAltri(g, forma) {
  const colonna = forma === 'colonna', b = el('button.strumento.altri', { type: 'button', id: 'strumenti-altri-' + g.id, 'aria-label': 'Altri: ' + g.titolo, title: 'Altri comandi: ' + g.titolo, 'aria-haspopup': colonna ? false : 'menu', 'aria-expanded': 'false', hidden: !g.altri.length,
    onclick: () => { if (!colonna) return menuApri(b, b.dispAltri); const a = dispAperti(); D.imp.gruppiAperti = a.includes(g.id) ? a.filter(x => x !== g.id) : [...a, g.id]; salva(); dispTrabocco(); } }, icona(colonna ? 'aggiungi' : 'punti'));
  b.dispFissi = g.altri.length > 0;
  b.dispAltri = () => { const nascosti = new Set([...b.parentElement.querySelectorAll('.strumento[data-comando]')].filter(n => n.hidden).map(n => n.dataset.comando)); return g.comandi.filter(c => nascosti.has(c.nome) || g.altri.includes(c.nome)).map(dispVoceDi); };
  return b;
}
const dispVoceDi = def => (DISP.personalizza ? { ...dispVoceComando(def), spenta: false, sotto: () => dispVociPulsante(def.nome) } : dispVoceComando(def));

// tavolozzaCostruisci(): rifà i pulsanti. La forma la decide il posto: colonna ai lati, fila in alto e in basso, nastro nella disposizione a schede.
function tavolozzaCostruisci() {
  const radice = document.getElementById('tavolozza'), forma = radice.dataset.forma || 'colonna', nastro = forma === 'nastro', d = dispAttuale();
  let gruppi = dispStrumenti(d, nastro ? 'schede' : 'classica');
  const voci = nastro ? dispVociNastro(gruppi) : {};
  if (nastro) {
    for (const id in voci) if (!gruppi.some(g => g.id === id)) gruppi.push({ ...dispGruppo(id), scheda: d.strumenti.schede[id] || dispGruppo(id).scheda, comandi: [] });
    dispSchede(gruppi);
    gruppi = gruppi.filter(g => g.scheda === DISP.scheda);
  }
  const altro = el('button.strumento', { type: 'button', id: 'strumenti-altro', 'aria-label': 'Altri strumenti', title: 'Altri strumenti: quelli che non ci stanno in larghezza', 'aria-haspopup': 'menu', 'aria-expanded': 'false', hidden: true, onclick: () => menuApri(altro, dispVociAltro) }, icona('punti'));
  radice.replaceChildren(...[!nastro && el('div.tavolozza-presa', { title: 'Trascina per agganciare altrove la tavolozza' }),
    el('div.gruppi', {}, gruppi.map(g => el('div.gruppo-strumenti', { 'data-gruppo': g.id }, el('h2', { testo: g.titolo }), el('div', { role: 'group', 'aria-label': g.titolo },
      g.raccolto ? dispNodoRaccolto(g, (voci[g.id] || dispVociDi(g.id)), forma) : [...g.comandi.filter(c => !g.altri.includes(c.nome)).map(c => dispNodoComando(c, forma)), ...(voci[g.id] || []).map(v => dispNodoVoce(v, forma)),
        ...(forma === 'colonna' ? g.comandi.filter(c => g.altri.includes(c.nome)).map(c => { const n = dispNodoComando(c, forma); n.dataset.altri = 'si'; return n; }) : []), !nastro && dispNodoAltri(g, forma)].filter(Boolean))))),
    altro].filter(Boolean));
  if (W) tavolozzaAggiorna();
  dispTrabocco();
}
// le voci di menu di un gruppo raccolto valgono anche nella disposizione classica: il suo pulsante le porta tutte
const dispVociDi = id => dispVociNastro([])[id] || [];
function tavolozzaAggiorna() {
  const attiva = W.sessione.attiva();
  for (const b of document.querySelectorAll('.strumento[data-comando]')) b.setAttribute('aria-pressed', String(!!attiva && attiva.comando.nome === b.dataset.comando));
  for (const b of document.querySelectorAll('.strumento:not([data-comando])')) if (b.dispVoce && b.dispVoce.attiva) b.disabled = !b.dispVoce.attiva();
}

// ---------- ciò che non ci sta ----------
// dispTrabocco(): nella fila e nel nastro nasconde i pulsanti che escono dal bordo e mostra "Altri strumenti", che li tiene in un menu
function dispTrabocco() {
  const radice = document.getElementById('tavolozza'), gruppi = radice && radice.querySelector('.gruppi'), altro = document.getElementById('strumenti-altro');
  if (!gruppi || !altro) return;
  const pulsanti = [...gruppi.querySelectorAll('.strumento')].filter(b => !b.dispAltri || b.dispFissi);
  for (const n of [...pulsanti, ...gruppi.children]) n.hidden = false;
  altro.hidden = true;
  delete radice.dataset.stretta;
  if (radice.dataset.forma === 'colonna') return dispColonna(gruppi);
  for (const b of gruppi.querySelectorAll('.altri')) b.hidden = !b.dispFissi;
  const esce = () => gruppi.clientWidth > 0 && gruppi.scrollWidth > gruppi.clientWidth;
  if (esce()) radice.dataset.stretta = 'si';   // nel nastro i comandi meno usati restano con la sola icona
  if (!esce()) return;
  altro.hidden = false;
  const limite = gruppi.getBoundingClientRect().right;
  for (const b of pulsanti.reverse()) if (b.getBoundingClientRect().right > limite) b.hidden = true; else break;
  for (const g of gruppi.children) g.hidden = [...g.querySelectorAll('.strumento')].every(b => b.hidden);
}
// dispColonna(gruppi): in colonna ogni gruppo sta su una riga; se non ci sta tutto, l'ultimo posto è del più che apre gli altri
function dispColonna(gruppi) {
  if (!gruppi.clientHeight) return;
  const stile = getComputedStyle(gruppi), largo = gruppi.clientWidth - parseFloat(stile.paddingLeft) - parseFloat(stile.paddingRight), per = Math.max(2, Math.floor((largo + 4) / 36));
  for (const g of gruppi.children) {
    const altri = g.querySelector('.altri');
    if (!altri) continue;
    const b = [...g.querySelectorAll('.strumento')].filter(n => n !== altri), aperto = dispAperti().includes(g.dataset.gruppo), nome = g.querySelector('h2').textContent;
    altri.hidden = b.length <= per;
    b.forEach((n, i) => { n.hidden = !altri.hidden && !aperto && i >= per - 1; });
    altri.replaceChildren(icona(aperto ? 'meno' : 'aggiungi')); altri.setAttribute('aria-expanded', String(aperto));
    altri.title = (aperto ? 'Mostra meno: ' : 'Mostra tutti: ') + nome; altri.setAttribute('aria-label', altri.title);
  }
}
function dispVociAltro() {
  const voci = [];
  for (const g of document.querySelectorAll('#tavolozza .gruppo-strumenti')) {
    const nascosti = [...g.querySelectorAll('.strumento')].filter(b => b.hidden);
    if (!nascosti.length) continue;
    if (voci.length) voci.push({ separatore: true });
    for (const b of nascosti) {
      const def = b.dataset.comando && comandoTrova(b.dataset.comando), id = b.id.replace('strumento-gruppo-', '');
      if (def) voci.push(dispVoceDi(def));
      else if (b.dispAltri) voci.push({ titolo: b.title, icona: 'punti', sotto: b.dispAltri });
      else if (b.dispVoce) voci.push({ ...b.dispVoce, spenta: b.dispVoce.attiva ? !b.dispVoce.attiva() : false });
      else voci.push({ titolo: GRUPPI[id].titolo, icona: dispGruppo(id).icona || 'punti', sotto: () => [...dispVociDi(id), ...dispStrumenti(dispAttuale()).find(x => x.id === id).comandi.map(dispVoceComando)] });
    }
  }
  return voci;
}

// ---------- le schede ----------
// dispSchede(gruppi): le linguette delle schede stanno in barra, dopo il menu File. Compaiono solo quelle con almeno un gruppo.
function dispSchede(gruppi) {
  const schede = perOrdine(SCHEDE_NASTRO).filter(s => gruppi.some(g => g.scheda === s.id));
  if (!schede.some(s => s.id === DISP.scheda) && schede.length) DISP.scheda = schede[0].id;
  const fila = document.getElementById('schede');
  if (!fila) return;
  fila.replaceChildren(...schede.map((s, i) => el('button', { type: 'button', role: 'tab', id: 'scheda-' + s.id, 'data-scheda': s.id, 'aria-selected': String(s.id === DISP.scheda), 'aria-controls': 'tavolozza', tabindex: s.id === DISP.scheda ? '0' : '-1', testo: s.titolo,
    onclick: () => dispScheda(s.id), onkeydown: e => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      e.preventDefault(); e.stopPropagation();
      dispScheda(schede[(i + passo + schede.length) % schede.length].id); document.getElementById('scheda-' + DISP.scheda).focus();
    } })));
}
function dispScheda(id) { if (DISP.scheda === id) return; DISP.scheda = id; dispConFuoco(tavolozzaCostruisci); }

// dispConFuoco(fn): esegue fn, che rifà dei pulsanti; se il fuoco si perde lo rimette sull'elemento con lo stesso id
function dispConFuoco(fn) {
  const fuoco = document.activeElement && document.activeElement.id;
  fn();
  if (fuoco && document.activeElement.id !== fuoco && document.getElementById(fuoco)) document.getElementById(fuoco).focus({ preventScroll: true });
}
// dispRifai(): bordi, pulsanti e barra come dice la disposizione in uso
function dispRifai() {
  if (!W || document.body.dataset.vista !== 'lavoro') return;
  dispConFuoco(() => { dispApplica(); barraCostruisci(); tavolozzaCostruisci(); barraAggiorna(); });
}

// ---------- cambiare i pulsanti: menu e trascinamento, solo con Personalizza aperto ----------
function dispVociPulsante(nome) {
  const g = dispStrumenti(dispAttuale()).find(g => g.comandi.some(c => c.nome === nome)), altro = !!g && g.altri.includes(nome), fila = g ? g.comandi.map(c => c.nome).filter(n => !g.altri.includes(n)) : [], i = fila.indexOf(nome), libero = g && !g.raccolto;
  const gruppi = Object.keys(GRUPPI).map(id => dispGruppo(id)).filter(x => x.pulsanti !== false && !x.raccolto && !(libero && x.id === g.id)).sort((a, b) => a.posto - b.posto);
  return [
    altro && { titolo: 'Metti fra i pulsanti', fai: () => dispCambia(dispPulsante(dispAttuale(), nome, { gruppo: g.id })) },
    libero && !altro && { titolo: 'Sposta prima', spenta: i <= 0, fai: () => dispCambia(dispPasso(dispAttuale(), nome, -1)) },
    libero && !altro && { titolo: 'Sposta dopo', spenta: i >= fila.length - 1, fai: () => dispCambia(dispPasso(dispAttuale(), nome, 1)) },
    { titolo: libero ? 'Sposta nel gruppo' : 'Aggiungi al gruppo', sotto: () => gruppi.map(x => ({ titolo: x.titolo, fai: () => dispCambia(dispPulsante(dispAttuale(), nome, { gruppo: x.id })) })) },
    libero && { separatore: true }, libero && { titolo: 'Togli', fai: () => dispCambia(dispTogliPulsante(dispAttuale(), nome)) }].filter(Boolean);
}
function dispVociGruppo(id) {
  const d = dispAttuale(), g = dispStrumenti(d).find(g => g.id === id), muovi = dove => dispCambia(dispMuoviGruppo(dispAttuale(), id, dove));
  return [{ titolo: 'Sposta prima', fai: () => muovi({ verso: -1 }) }, { titolo: 'Sposta dopo', fai: () => muovi({ verso: 1 }) },
    d.aspetto === 'schede' && { titolo: 'Metti nella scheda', sotto: () => perOrdine(SCHEDE_NASTRO).map(s => ({ titolo: s.titolo, segno: !!g && g.scheda === s.id, fai: () => { DISP.scheda = s.id; muovi({ scheda: s.id }); } })) }].filter(Boolean);
}
function dispMetaPulsante(nome, x, y, daElenco) {
  const sotto = document.elementFromPoint(x, y);
  if (!sotto) return null;
  const scheda = sotto.closest('[data-scheda]');
  if (scheda) { dispScheda(scheda.dataset.scheda); return null; }   // passando su una scheda la si apre: poi si sceglie il posto
  const gruppo = sotto.closest('#tavolozza .gruppo-strumenti');
  if (gruppo) {
    const b = sotto.closest('.strumento[data-comando]'), id = gruppo.dataset.gruppo, metti = prima => () => dispCambia(dispPulsante(dispAttuale(), nome, { gruppo: id, prima })), r = (b || gruppo).getBoundingClientRect();
    if (dispGruppo(id).raccolto || !b) return { rett: { x: r.left, y: r.top, l: r.width, a: r.height }, testo: 'in fondo a ' + GRUPPI[id].titolo, fai: metti(null) };
    if (b.dataset.comando === nome) return null;
    const pila = document.getElementById('tavolozza').dataset.forma === 'nastro', dopo = pila ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
    const vicini = [...gruppo.querySelectorAll('.strumento[data-comando]')].map(n => n.dataset.comando).filter(n => n !== nome), i = vicini.indexOf(b.dataset.comando);
    const rett = pila ? { x: r.left, y: dopo ? r.bottom - 2 : r.top - 2, l: r.width, a: 4 } : { x: dopo ? r.right : r.left - 4, y: r.top, l: 4, a: r.height };
    return { rett, testo: (dopo ? 'dopo ' : 'prima di ') + COMANDI[b.dataset.comando].titolo, fai: metti(dopo ? vicini[i + 1] || null : b.dataset.comando) };
  }
  return daElenco || sotto.closest('#tavolozza') ? null : { testo: 'togli', fai: () => dispCambia(dispTogliPulsante(dispAttuale(), nome)) };
}
function dispMetaGruppo(id, x, y) {
  const sotto = document.elementFromPoint(x, y), rettangolo = r => ({ x: r.left, y: r.top, l: r.width, a: r.height });
  const scheda = sotto && sotto.closest('[data-scheda]'), altro = sotto && sotto.closest('#tavolozza .gruppo-strumenti'), muovi = dove => () => dispCambia(dispMuoviGruppo(dispAttuale(), id, dove));
  if (scheda) return { rett: rettangolo(scheda.getBoundingClientRect()), testo: 'nella scheda ' + scheda.textContent, fai: muovi({ scheda: scheda.dataset.scheda }) };
  if (!altro || altro.dataset.gruppo === id) return null;
  const r = altro.getBoundingClientRect(), colonna = document.getElementById('tavolozza').dataset.forma === 'colonna', dopo = colonna ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
  const vicini = [...document.querySelectorAll('#tavolozza .gruppo-strumenti')].map(g => g.dataset.gruppo).filter(g => g !== id), i = vicini.indexOf(altro.dataset.gruppo);
  return { rett: colonna ? { x: r.left, y: dopo ? r.bottom : r.top - 4, l: r.width, a: 4 } : { x: dopo ? r.right : r.left - 4, y: r.top, l: 4, a: r.height }, testo: (dopo ? 'dopo ' : 'prima di ') + GRUPPI[altro.dataset.gruppo].titolo,
    fai: muovi({ prima: dopo ? vicini[i + 1] || null : altro.dataset.gruppo }) };
}
addEventListener('pointerdown', e => {
  if (!DISP.personalizza || !dispDesktop() || !(e.target instanceof Element)) return;
  const riga = e.target.closest('#pannello-personalizza [data-pulsante]'), pulsante = e.target.closest('#tavolozza .strumento[data-comando]'), gruppo = e.target.closest('#tavolozza .gruppo-strumenti h2, #tavolozza [id^="strumento-gruppo-"]');
  if (riga && e.target.closest('button')) return;
  const nome = riga ? riga.dataset.pulsante : pulsante && pulsante.dataset.comando;
  if (nome) dispTrascina(e, { nome: COMANDI[nome].titolo, dove: (x, y) => dispMetaPulsante(nome, x, y, !!riga) });
  else if (gruppo) { const id = gruppo.closest('.gruppo-strumenti').dataset.gruppo; dispTrascina(e, { nome: GRUPPI[id].titolo, dove: (x, y) => dispMetaGruppo(id, x, y) }); }
});
