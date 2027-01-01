// SUGGERIMENTI AL PASSAGGIO (modulo 4): fermando il cursore su un pulsante, o portandoci il fuoco con la tastiera, compare una
// scheda con nome, sigla da riga di comando, scorciatoia, una riga di spiegazione e il rimando alla voce giusta della Guida.
// F1 con il cursore (o il fuoco) su un pulsante apre quella voce.
//
// Non c'è un elenco dei pulsanti: suggDati(pulsante) legge tutto dai registri, nell'ordine
//   1. data-comando               il registro dei comandi (tavolozza, barra, menu, pannelli): titolo, sigla, testo breve, scorciatoie
//   2. data-i                     la "i": la sua voce di AIUTO
//   3. #stato-id                  STATI: titolo, descrizione, tasto, aiuto
//   4. #azione-id                 AZIONI_BARRA: titolo, e se ci sono descrizione, tasti, aiuto
//   5. #menu-nome                 il menu: le sue voci, da VOCI_MENU
//   6. una voce di un menu aperto VOCI_MENU (titolo, tasti, e se ci sono descrizione e aiuto), oppure il pulsante che ha aperto il menu
//   7. tutto il resto             il nome accessibile del pulsante, il suo title, e la voce di Guida della zona in cui sta
//                                 (il pannello con la sua "i", la tavolozza, le linguette, la riga di comando, la barra di stato)
// Chi registra un pulsante in barra, una voce di menu o un pannello può dare "descrizione" e "aiuto" (una chiave della Guida):
// se mancano valgono il nome e la voce della zona. Un pulsante senza nome non ha una scheda, e una prova lo segnala.
//
// La scheda non riceve il puntatore, a parte il suo rimando: ciò che le sta sotto resta raggiungibile con un clic.

const SUGG = { nodo: null, bersaglio: null, sotto: null, atteso: null, orologio: 0, tastiera: false, zitto: null, titolo: null, descritto: false };
const SUGG_PULSANTI = 'button, a.bi, a.btn, [role="tab"], [role="button"]';   // non [data-comando] da solo: lo porta anche #lavoro, per dire il comando in corso
const SUGG_DOVE = '.testata, #lavoro, .menu';
const SUGG_SOSTA = 600, SUGG_PASSAGGIO = 300;   // millisecondi: prima scheda, e passando da un pulsante al vicino
// Le zone dell'area di lavoro e la loro voce nella Guida: vale la prima che contiene il pulsante.
const SUGG_ZONE = [['#apri-disegni', 'disegni'], ['#ingranaggio', 'cap-app'], ['#tavolozza', 'gd-area-tavolozza'], ['#schede', 'disposizione'], ['#linguette', 'gd-area-linguette'], ['#riga', 'riga'],
  ['#stato', 'gd-area-stato'], ['#proposta', 'proposta'], ['#area', 'gd-area-disegno'], ['#bordo-sinistra, #bordo-alto, #bordo-destra, #bordo-basso, #laterali', 'gd-area-pannelli'], ['.testata', 'gd-area-barra']];

// suggNome(pulsante) -> il suo nome: l'etichetta accessibile o il testo, senza la sigla fra parentesi
function suggNome(e) {
  const scritto = e.querySelector(':scope > .cresce') || e;
  return (e.getAttribute('aria-label') || scritto.textContent || suggTitolo(e) || '').replace(/\s+/g, ' ').replace(/ \((attuale|[A-Z0-9 +]+)\)$/, '').trim();
}
// il title del pulsante: mentre la scheda è aperta sta da parte, per non avere due suggerimenti uno sull'altro
const suggTitolo = e => (SUGG.bersaglio === e && SUGG.titolo !== null ? SUGG.titolo : e.getAttribute('title')) || '';
// suggZona(pulsante) -> la chiave della Guida della zona in cui sta
function suggZona(e) {
  const pannello = e.closest('[id^="pannello-"]'), def = pannello && PANNELLI[pannello.id.slice(9)];
  if (def && def.aiuto && gdEsiste(def.aiuto)) return def.aiuto;
  const zona = SUGG_ZONE.find(([dove]) => e.closest(dove));
  return zona ? zona[1] : 'gd-area';
}

// suggDati(pulsante) -> { titolo, comando, sigla, tasti: [...], breve, guida } oppure null se il pulsante non ha un nome
function suggDati(e) {
  if (!(e instanceof Element)) return null;
  const nome = suggNome(e), nativo = suggTitolo(e).replace(/ \([A-Z0-9 +]+\)$/, '');
  const fatto = d => { const guida = gdEsiste(d.guida) ? d.guida : suggZona(e); return d.titolo ? { comando: '', sigla: '', tasti: [], breve: '', ...d, guida } : null; };
  const def = e.dataset.comando && comandoTrova(e.dataset.comando);
  if (def) return fatto({ titolo: nome || def.titolo, comando: nome && nome !== def.titolo ? def.titolo : '', sigla: def.sigla || def.nome.toUpperCase(), tasti: scorciatoieDi(def.nome), breve: def.aiuto.breve, guida: 'comando-' + def.nome });
  if (e.dataset.i && AIUTO[e.dataset.i]) return fatto({ titolo: AIUTO[e.dataset.i].titolo, breve: AIUTO[e.dataset.i].breve, guida: e.dataset.i });
  const stato = e.id.startsWith('stato-') && STATI[e.id.slice(6)];
  if (stato) return fatto({ titolo: stato.titolo, tasti: stato.tasto ? [stato.tasto] : [], guida: stato.aiuto || 'stato-' + stato.id,
    breve: (stato.descrizione || '') + (stato.daCollegare ? '. Non ancora attivo in questa versione' : '') + '. Adesso: ' + (statoAcceso(stato.id) ? 'acceso' : 'spento') + '.' });
  const azione = e.id.startsWith('azione-') && AZIONI_BARRA[e.id.slice(7)];
  if (azione) return fatto({ titolo: azione.titolo || nome, tasti: azione.tasti ? [azione.tasti] : [], breve: azione.descrizione || '', guida: azione.aiuto || 'gd-area-barra' });
  const voci = menu => perOrdine(VOCI_MENU).filter(v => v.menu.toLowerCase() === menu && !v.separatore).map(v => ({ ...v, titolo: v.titolo || (comandoTrova(v.comando) || {}).titolo || '' }));
  if (e.id.startsWith('menu-') && e.closest('#menu')) {
    const titoli = voci(e.id.slice(5)).map(v => v.titolo);
    return fatto({ titolo: 'Menu ' + nome, breve: titoli.slice(0, 5).join(', ') + (titoli.length > 5 ? ' e altre ' + (titoli.length - 5) : '') + '.', guida: 'gd-area-barra' });
  }
  if (e.closest('.menu') && menuAperto && menuAperto.nodo.contains(e)) {
    const apre = menuAperto.pulsante, voce = apre.id.startsWith('menu-') && voci(apre.id.slice(5)).find(v => v.titolo === nome);
    if (voce) return fatto({ titolo: nome, tasti: voce.tasti ? [voce.tasti] : [], breve: voce.descrizione || '', guida: voce.aiuto || 'gd-area-barra' });
    const base = suggDati(apre);
    return fatto({ titolo: nome, breve: base ? 'Una scelta di: ' + base.titolo + '.' : '', guida: base ? base.guida : 'gd-area' });
  }
  const guida = suggZona(e), voce = guidaVoci()[guida];
  return fatto({ titolo: nome, breve: nativo && nativo !== nome ? nativo.replace(/\.$/, '') + '.' : voce ? voce.breve : '', guida });
}

// suggBersaglio(nodo) -> il pulsante a cui spetta una scheda, risalendo da ciò che sta sotto il puntatore; null se non ce n'è
function suggBersaglio(nodo) {
  if (!(nodo instanceof Element)) return null;
  if (SUGG.nodo && SUGG.nodo.contains(nodo)) return SUGG.bersaglio;
  const b = nodo.closest(SUGG_PULSANTI);
  return b && b.closest(SUGG_DOVE) && !b.closest('dialog, .riquadro, .avviso') ? b : null;
}

// suggLibero(pulsante): con un menu aperto hanno la scheda solo le sue voci, di lato. Quella di un pulsante fuori si aprirebbe sopra il menu.
const suggLibero = b => !menuAperto || menuAperto.nodo.contains(b);

// ---------- la scheda ----------
function suggMostra(e) {
  const d = suggDati(e);
  suggNascondi();
  if (!d || !e.isConnected) return;
  const nodo = el('div.sugg', { id: 'sugg', role: 'tooltip' },
    el('b.sugg-titolo', { testo: d.titolo }),
    d.comando && el('span.sugg-comando', { testo: 'Comando ' + d.comando }),
    (d.sigla || d.tasti.length > 0) && el('div.sugg-tasti', {},
      d.sigla && el('span', {}, 'Riga di comando ', el('kbd', { testo: d.sigla })),
      d.tasti.length > 0 && el('span', {}, d.tasti.length > 1 ? 'Tasti ' : 'Tasto ', d.tasti.flatMap((t, i) => [i > 0 && ' o ', el('kbd', { testo: t })]))),
    d.breve && el('p', { testo: d.breve }),
    el('a.sugg-guida', { href: '#guida/' + d.guida, tabindex: '-1' }, el('span', { testo: 'Apri nella Guida' }), el('kbd', { testo: 'F1' })));
  SUGG.titolo = e.getAttribute('title');
  if (SUGG.titolo !== null) e.removeAttribute('title');
  SUGG.descritto = !e.hasAttribute('aria-describedby');
  if (SUGG.descritto) e.setAttribute('aria-describedby', 'sugg');
  document.body.append(nodo);
  SUGG.nodo = nodo; SUGG.bersaglio = e;
  suggMetti();
}
function suggNascondi() {
  clearTimeout(SUGG.orologio);
  SUGG.atteso = null;
  if (!SUGG.nodo) return;
  const e = SUGG.bersaglio;
  if (SUGG.titolo !== null && !e.hasAttribute('title')) e.setAttribute('title', SUGG.titolo);
  if (SUGG.descritto && e.getAttribute('aria-describedby') === 'sugg') e.removeAttribute('aria-describedby');
  SUGG.nodo.remove();
  SUGG.nodo = SUGG.bersaglio = SUGG.titolo = null;
}
// Da che parte: verso il disegno, dove non ci sono altri pulsanti. A destra della tavolozza e dei menu, a sinistra dei pannelli,
// sopra la barra di stato e la riga di comando, sotto la barra in alto. Se da quella parte non c'è posto, dall'altra.
function suggMetti() {
  const e = SUGG.bersaglio, b = e.getBoundingClientRect(), n = SUGG.nodo.getBoundingClientRect(), bordo = 8, stacco = 6;
  const lato = e.closest('.menu, #bordo-sinistra') ? 'destra' : e.closest('#bordo-destra, #laterali') ? 'sinistra' : e.closest('#stato, #riga, #linguette, #proposta, #area, #bordo-basso') ? 'sopra' : 'sotto';
  let x, y;
  if (lato === 'destra' || lato === 'sinistra') {
    const aDestra = b.right + stacco, aSinistra = b.left - stacco - n.width;
    x = lato === 'destra' ? (aDestra + n.width <= innerWidth - bordo ? aDestra : aSinistra) : (aSinistra >= bordo ? aSinistra : aDestra);
    y = b.top;
  } else {
    const su = b.top - stacco - n.height, giu = b.bottom + stacco;
    y = lato === 'sopra' ? (su >= bordo ? su : giu) : (giu + n.height <= innerHeight - bordo ? giu : su);
    x = b.left + b.width / 2 - n.width / 2;
  }
  SUGG.nodo.style.left = Math.round(Math.max(bordo, Math.min(x, innerWidth - bordo - n.width))) + 'px';
  SUGG.nodo.style.top = Math.round(Math.max(bordo, Math.min(y, innerHeight - bordo - n.height))) + 'px';
}
// suggDentro(x, y): il puntatore è ancora fra il pulsante e la sua scheda (il riquadro che li contiene tutti e due)
function suggDentro(x, y) {
  const b = SUGG.bersaglio.getBoundingClientRect(), n = SUGG.nodo.getBoundingClientRect(), agio = 4;
  return x >= Math.min(b.left, n.left) - agio && x <= Math.max(b.right, n.right) + agio && y >= Math.min(b.top, n.top) - agio && y <= Math.max(b.bottom, n.bottom) + agio;
}
function suggAttendi(e, attesa, ancora) {
  clearTimeout(SUGG.orologio);
  SUGG.atteso = e;
  SUGG.orologio = setTimeout(() => { SUGG.atteso = null; if (e.isConnected && ancora() && suggLibero(e)) suggMostra(e); }, attesa);
}

// ---------- puntatore ----------
function suggPassa(evento) {
  if (evento.pointerType === 'touch') return;
  if (SUGG.zitto) {   // dopo un clic la scheda non torna finché il puntatore non si sposta davvero
    if (Math.hypot(evento.clientX - SUGG.zitto[0], evento.clientY - SUGG.zitto[1]) < 5) return;
    SUGG.zitto = null;
  }
  const b = SUGG.sotto = suggBersaglio(evento.target);
  if (SUGG.nodo) {
    if (!SUGG.bersaglio.isConnected) { suggNascondi(); return; }
    if (b === SUGG.bersaglio) { clearTimeout(SUGG.orologio); SUGG.atteso = null; return; }
    if (b && suggLibero(b)) { if (SUGG.atteso !== b) suggAttendi(b, SUGG_PASSAGGIO, () => SUGG.sotto === b); return; }   // sopra un vicino: si passa a lui, se ci si ferma
    if (!suggDentro(evento.clientX, evento.clientY)) suggNascondi();
    return;
  }
  if (b === SUGG.atteso) return;
  clearTimeout(SUGG.orologio);
  SUGG.atteso = null;
  if (b) suggAttendi(b, SUGG_SOSTA, () => SUGG.sotto === b);
}
document.addEventListener('pointerover', suggPassa);
document.addEventListener('pointermove', suggPassa);
document.addEventListener('pointerdown', evento => {
  SUGG.tastiera = false;
  if (SUGG.nodo && SUGG.nodo.contains(evento.target)) return;   // il clic sul rimando deve arrivare
  SUGG.zitto = [evento.clientX, evento.clientY];
  SUGG.sotto = null;
  suggNascondi();
}, true);
document.addEventListener('pointerleave', () => { SUGG.sotto = null; suggNascondi(); });

// ---------- tastiera ----------
// Con Tab e con le frecce il fuoco si sposta da tastiera: solo allora il fuoco fa comparire la scheda (un clic non deve).
addEventListener('keydown', evento => {
  if (evento.key === 'F1' && !evento.ctrlKey && !evento.altKey && !evento.metaKey && !evento.shiftKey) {
    evento.preventDefault();
    evento.stopPropagation();
    if (document.querySelector('dialog[open]')) return;
    const conFuoco = SUGG.tastiera ? suggBersaglio(document.activeElement) : null, sotto = SUGG.sotto && SUGG.sotto.isConnected && SUGG.sotto.matches(':hover') ? SUGG.sotto : null;
    const d = suggDati(SUGG.bersaglio || sotto || conFuoco);
    suggNascondi();
    gdApri(d ? d.guida : '');
    return;
  }
  if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(evento.key)) { SUGG.tastiera = true; return; }
  if (!['Shift', 'Control', 'Alt', 'Meta'].includes(evento.key)) suggNascondi();
}, true);
document.addEventListener('focusin', evento => {
  if (!SUGG.tastiera) return;
  const b = suggBersaglio(evento.target);
  if (b && !(SUGG.nodo && SUGG.nodo.contains(evento.target))) suggAttendi(b, SUGG_PASSAGGIO, () => document.activeElement === b);
  else if (!b) suggNascondi();
});
document.addEventListener('focusout', evento => { if (SUGG.bersaglio === evento.target) suggNascondi(); });

// ---------- quando la scheda non ha più senso ----------
addEventListener('hashchange', suggNascondi);
addEventListener('resize', suggNascondi);
addEventListener('blur', suggNascondi);
addEventListener('wheel', suggNascondi, { passive: true, capture: true });
addEventListener('scroll', suggNascondi, { passive: true, capture: true });
