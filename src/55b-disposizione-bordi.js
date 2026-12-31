// DISPOSIZIONE, I BORDI: mette tavolozza e pannelli nei quattro bordi attorno al disegno, come dice la disposizione in uso (55-disposizione.js),
// ne regola le larghezze e li fa trascinare. Nessuna barra galleggia sul disegno: ciò che si trascina si aggancia sempre a un bordo.
//
// Nella pagina:   #bordo-alto, #bordo-sinistra, #centro, #bordo-destra, #bordo-basso
//   a sinistra e a destra   una .colonna per ogni pila di pannelli, con accanto il suo .tirante per cambiarne la larghezza
//   in alto e in basso      la tavolozza stesa in una fila, e una .striscia con i pannelli uno accanto all'altro
// Su tablet e telefono la disposizione non vale: i pannelli tornano al posto di partenza, dove li aspetta lo stile della lettura.

const DISP = { personalizza: false, scheda: 'inizio', firma: '', cerca: '', trascina: null };
const DISP_CENTRO = 320;          // larghezza che al disegno resta sempre, se lo schermo la concede (altrimenti il 40 per cento)
const DISP_STRISCIA = 190;        // altezza di partenza delle strisce in alto e in basso
const DISP_MINIMO = { colonna: 180, tavolozza: 53, striscia: 110 };

const dispDesktop = () => modoDi() === 'desktop';
const dispASchede = () => dispDesktop() && dispAttuale().aspetto === 'schede';
const dispTitolo = id => (id === 'tavolozza' ? 'Strumenti' : PANNELLI[id] ? PANNELLI[id].titolo : id);
// dispServe('tavola') -> false se il pannello adesso non ha nulla da dire (il suo quando): resta nel suo posto, senza occupare spazio
const dispServe = id => !W || !PANNELLI[id].quando || !!PANNELLI[id].quando();
// dispSiVede('lucidi') -> true se il pannello è sullo schermo
function dispSiVede(id, d = dispAttuale()) {
  if (id === 'tavolozza') return d.aspetto === 'schede' || !d.nascosti.includes(id);
  const p = PANNELLI[id];
  return !!p && !d.nascosti.includes(id) && (!p.visibile || !!p.visibile());
}
// dispMostra('libreria', false): apre o chiude un pannello. Quelli che lo sanno fare da sé (assistente, Libreria) usano la loro funzione.
function dispMostra(id, si) {
  const p = PANNELLI[id], d = dispAttuale();
  if (p && p.mostra) { if (d.nascosti.includes(id)) dispCambia(dispNascondi(d, id, false)); p.mostra(si); return; }
  dispCambia(dispNascondi(d, id, !si));
}

// ---------- mettere ogni cosa al suo posto ----------
// dispApplica(): ricostruisce i bordi se è cambiato il posto di qualcosa; gli elementi dei pannelli restano gli stessi, con ciò che contengono
function dispApplica() {
  const tavolozza = document.getElementById('tavolozza'), bordi = Object.fromEntries(DISP_LATI.map(lato => [lato, document.getElementById('bordo-' + lato)]));
  if (!tavolozza || !bordi.destra) return;
  const d = dispAttuale(), desktop = dispDesktop(), posti = dispPosti(desktop ? d : dispVuota()), nastro = desktop && d.aspetto === 'schede';
  const latoTavolozza = nastro ? 'alto' : dispLatoDi(posti, 'tavolozza'), firma = JSON.stringify([desktop, nastro, posti, Object.keys(PANNELLI)]);
  tavolozza.dataset.forma = nastro ? 'nastro' : latoTavolozza === 'alto' || latoTavolozza === 'basso' ? 'fila' : 'colonna';
  document.body.dataset.aspetto = nastro ? 'schede' : 'classica';
  const fuoriPosto = Object.keys(PANNELLI).some(id => !NODI_PANNELLI[id].isConnected);
  if (DISP.firma !== firma || fuoriPosto) {
    DISP.firma = firma;
    const fuoco = document.activeElement && document.activeElement.id;
    const laterali = document.getElementById('laterali'), posizioni = Object.values(NODI_PANNELLI).map(n => [n, n.querySelector('.pannello-corpo').scrollTop]);
    let primaPila = true;
    const colonna = (ids, lato) => {
      const pila = primaPila && ids.some(id => PANNELLI[id] && PANNELLI[id].zona === 'destra');
      if (pila) primaPila = false;
      const nodo = el('div.colonna', { id: pila ? 'pannelli' : false, 'data-lato': lato }, ids.map(id => (id === 'tavolozza' ? tavolozza : NODI_PANNELLI[id])));
      nodo.dispIds = ids;
      return nodo;
    };
    if (!desktop) {
      laterali.replaceChildren(...posti.destra.flat().filter(id => PANNELLI[id].zona === 'laterale').map(id => NODI_PANNELLI[id]));
      bordi.sinistra.replaceChildren(tavolozza);
      bordi.destra.replaceChildren(colonna(posti.destra.flat().filter(id => PANNELLI[id].zona !== 'laterale'), 'destra'));
      bordi.alto.replaceChildren(); bordi.basso.replaceChildren();
    } else {
      for (const lato of ['sinistra', 'destra']) bordi[lato].replaceChildren(...posti[lato].filter(ids => !(nastro && ids[0] === 'tavolozza')).flatMap(ids => {
        const c = colonna(ids, lato), t = dispTirante(c, lato);
        return lato === 'sinistra' ? [c, t] : [t, c];
      }));
      for (const lato of ['alto', 'basso']) {
        const strisce = posti[lato].filter(ids => ids[0] !== 'tavolozza'), striscia = strisce.length > 0 && el('div.striscia', {}, strisce.map(ids => colonna(ids, lato)));
        const parti = [latoTavolozza === lato && tavolozza, striscia, striscia && dispTirante(striscia, lato)].filter(Boolean);
        bordi[lato].replaceChildren(...(lato === 'alto' ? parti : parti.reverse()));
      }
      laterali.replaceChildren();
    }
    for (const [n, y] of posizioni) n.querySelector('.pannello-corpo').scrollTop = y;
    if (fuoco && document.activeElement.id !== fuoco && document.getElementById(fuoco)) document.getElementById(fuoco).focus({ preventScroll: true });
  }
  dispVisibilita(d, desktop);
}
// dispVisibilita(): nasconde i pannelli chiusi, e le colonne che restano vuote con il loro tirante
function dispVisibilita(d = dispAttuale(), desktop = dispDesktop()) {
  document.getElementById('tavolozza').hidden = desktop && !dispSiVede('tavolozza', d);
  for (const id in PANNELLI) if (NODI_PANNELLI[id]) NODI_PANNELLI[id].hidden = !dispServe(id) || (desktop && !dispSiVede(id, d));
  for (const c of document.querySelectorAll('#lavoro .colonna')) {
    c.hidden = [...c.children].every(n => n.hidden);
    const t = c.dataset.lato === 'sinistra' ? c.nextElementSibling : c.previousElementSibling;
    if (t && t.classList.contains('tirante') && (c.dataset.lato === 'sinistra' || c.dataset.lato === 'destra')) t.hidden = c.hidden;
  }
  for (const s of document.querySelectorAll('#lavoro .striscia')) s.hidden = [...s.children].every(n => n.hidden);
  for (const lato of ['alto', 'basso']) { const b = document.getElementById('bordo-' + lato), s = b.querySelector('.striscia'), t = b.querySelector('.tirante'); if (t) t.hidden = !s || s.hidden; }
  dispMisure(d, desktop);
}

// i pannelli con un quando compaiono e spariscono da soli, a mano a mano che si lavora
let dispServivano = '';
for (const nome of ['tavola', 'selezione', 'proposta', 'documento', 'aperto']) alla(nome, () => {
  if (!W || document.body.dataset.vista !== 'lavoro' || !document.getElementById('bordo-destra')) return;
  const adesso = Object.keys(PANNELLI).filter(id => PANNELLI[id].quando).map(id => id + dispServe(id)).join();
  if (adesso !== dispServivano) { dispServivano = adesso; dispVisibilita(); }
});

// ---------- larghezze e altezze ----------
function dispLarghezzaDi(ids, d) {
  const sue = ids.map(id => d.misure[id]).find(v => v);
  if (ids[0] === 'tavolozza') return Math.max(DISP_MINIMO.tavolozza, sue || 158);
  return Math.max(DISP_MINIMO.colonna, sue || Math.max(...ids.filter(id => PANNELLI[id]).map(id => PANNELLI[id].larghezza)));
}
// dispMisure(): dà a ogni colonna la sua larghezza. Se lo spazio non basta, le colonne si stringono tutte in proporzione: il disegno non sparisce.
function dispMisure(d = dispAttuale(), desktop = dispDesktop()) {
  const lavoro = document.getElementById('lavoro'), colonne = [...document.querySelectorAll('#bordo-sinistra > .colonna, #bordo-destra > .colonna')];
  if (!desktop) { for (const c of colonne) c.style.width = ''; return; }
  const viste = colonne.filter(c => !c.hidden).map(c => ({ c, tavolozza: c.dispIds[0] === 'tavolozza', larga: dispLarghezzaDi(c.dispIds, d) }));
  const largo = lavoro.clientWidth || innerWidth, libero = largo - Math.min(DISP_CENTRO, largo * 0.4);
  const fissa = viste.filter(v => v.tavolozza).reduce((s, v) => s + v.larga, 0), chieste = viste.filter(v => !v.tavolozza).reduce((s, v) => s + v.larga, 0);
  const quota = chieste > libero - fissa ? Math.max(0.2, (libero - fissa) / chieste) : 1;
  for (const v of viste) v.c.style.width = Math.floor(v.tavolozza ? v.larga : v.larga * quota) + 'px';
  for (const lato of ['alto', 'basso']) { const s = document.querySelector('#bordo-' + lato + ' > .striscia'); if (s) s.style.height = Math.max(DISP_MINIMO.striscia, Math.min(d.misure[lato] || DISP_STRISCIA, Math.round((lavoro.clientHeight || innerHeight) * 0.4))) + 'px'; }
  dispTrabocco();
}
let dispEraPiccola = false;   // "Finestra piccola" nella barra di stato compare e sparisce con la misura, anche se il modo non cambia
addEventListener('resize', () => {
  if (!W || document.body.dataset.vista !== 'lavoro' || !document.getElementById('bordo-destra')) return;
  dispMisure();
  if (dispPiccola() !== dispEraPiccola) { dispEraPiccola = dispPiccola(); statoAggiorna(); }
});

// dispTirante(colonna, lato) -> il bordo che si trascina per cambiare la misura. Da tastiera: frecce, con Maiusc a passi più lunghi.
function dispTirante(nodo, lato) {
  const inFila = lato === 'alto' || lato === 'basso', verso = lato === 'sinistra' || lato === 'alto' ? 1 : -1;
  const chi = inFila ? [lato] : nodo.dispIds, nome = inFila ? 'Altezza della striscia in ' + lato : 'Larghezza: ' + chi.map(dispTitolo).join(', ');
  const misura = () => Math.round(inFila ? nodo.getBoundingClientRect().height : nodo.getBoundingClientRect().width);
  const minimo = inFila ? DISP_MINIMO.striscia : chi[0] === 'tavolozza' ? DISP_MINIMO.tavolozza : DISP_MINIMO.colonna;
  const metti = (valore, salvaAnche) => {
    const d = dispCopia(dispAttuale()), v = Math.max(minimo, Math.min(Math.round(valore), inFila ? innerHeight * 0.4 : 640));
    for (const id of chi) d.misure[id] = v;
    if (salvaAnche) dispCambia(d); else dispMisure(d);
    t.setAttribute('aria-valuenow', String(misura()));
  };
  const t = el('div.tirante', { role: 'separator', tabindex: '0', 'data-lato': lato, 'data-di': chi[0], 'aria-label': nome, 'aria-orientation': inFila ? 'horizontal' : 'vertical', 'aria-valuemin': String(minimo), 'aria-valuemax': '640',
    ondblclick: () => { const d = dispCopia(dispAttuale()); for (const id of chi) delete d.misure[id]; dispCambia(d); },
    onfocus: () => t.setAttribute('aria-valuenow', String(misura())),
    onkeydown: e => {
      const passi = inFila ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 };
      if (!passi[e.key]) return;
      e.preventDefault(); e.stopPropagation();
      metti(misura() + passi[e.key] * verso * (e.shiftKey ? 48 : 8), true);
    },
    onpointerdown: e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const partenza = inFila ? e.clientY : e.clientX, era = misura(), leggi = x => era + ((inFila ? x.clientY : x.clientX) - partenza) * verso;
      t.setPointerCapture(e.pointerId); t.dataset.preso = 'si';
      let mosso = false;
      t.onpointermove = x => { mosso = true; metti(leggi(x), false); };
      t.onpointerup = t.onpointercancel = x => { t.onpointermove = t.onpointerup = t.onpointercancel = null; delete t.dataset.preso; if (mosso && x.type === 'pointerup') metti(leggi(x), true); else dispMisure(); };
    } });
  return t;
}

// ---------- trascinare ----------
// dispTrascina(evento, { nome, dove }): comincia quando il puntatore si sposta di qualche pixel, così un clic resta un clic.
//   dove(x, y) -> { rett: {x, y, l, a}, testo, fai } il posto sotto il puntatore, segnato a schermo, oppure null se lì non si può lasciare
//   Esc rinuncia. Vale con il mouse, la penna e il dito.
function dispTrascina(e, { nome, dove }) {
  if (e.button !== 0 || DISP.trascina) return;
  const partenza = [e.clientX, e.clientY];
  let meta = null, ombra = null, segno = null;
  const muovi = x => {
    if (!ombra) {
      if (Math.hypot(x.clientX - partenza[0], x.clientY - partenza[1]) < 5) return;
      menuChiudi();
      ombra = el('div.disp-ombra', { 'aria-hidden': 'true' }); segno = el('div.disp-segno', { 'aria-hidden': 'true', hidden: true });
      document.body.append(segno, ombra);
      document.body.dataset.trascina = 'si';
    }
    x.preventDefault();
    meta = dove(x.clientX, x.clientY);
    ombra.textContent = nome + (meta && meta.testo ? ': ' + meta.testo : '');
    ombra.style.left = Math.min(x.clientX + 14, innerWidth - ombra.offsetWidth - 4) + 'px'; ombra.style.top = Math.min(x.clientY + 14, innerHeight - ombra.offsetHeight - 4) + 'px';
    segno.hidden = !meta || !meta.rett;
    if (meta && meta.rett) Object.assign(segno.style, { left: meta.rett.x + 'px', top: meta.rett.y + 'px', width: meta.rett.l + 'px', height: meta.rett.a + 'px' });
  };
  const fine = fatto => {
    removeEventListener('pointermove', muovi, true); removeEventListener('pointerup', su, true); removeEventListener('pointercancel', via, true); removeEventListener('keydown', tasto, true);
    DISP.trascina = null;
    if (!ombra) return;
    ombra.remove(); segno.remove(); delete document.body.dataset.trascina;
    // il clic che il browser manda alla fine di un trascinamento non è un clic
    const ferma = c => { c.preventDefault(); c.stopPropagation(); };
    addEventListener('click', ferma, { capture: true, once: true }); setTimeout(() => removeEventListener('click', ferma, true), 0);
    if (fatto && meta) meta.fai();
  };
  const su = () => fine(true), via = () => fine(false);
  const tasto = k => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); fine(false); } };
  addEventListener('pointermove', muovi, true); addEventListener('pointerup', su, true); addEventListener('pointercancel', via, true); addEventListener('keydown', tasto, true);
  DISP.trascina = { nome };
}

// dispMetaPannello('lucidi', x, y): dove andrebbe quel pannello lasciandolo lì
const DISP_NOMI_LATI = { sinistra: 'a sinistra', alto: 'in alto', destra: 'a destra', basso: 'in basso' };
function dispMetaPannello(id, x, y) {
  const sotto = document.elementFromPoint(x, y);
  if (!sotto) return null;
  const sposta = dove => () => dispCambia(dispSposta(dispAttuale(), id, dove));
  const altro = sotto.closest('#lavoro .pannello, #tavolozza');
  if (altro && altro.dataset.forma !== 'nastro') {
    const suo = altro.id === 'tavolozza' ? 'tavolozza' : altro.id.slice(9), r = altro.getBoundingClientRect(), stesa = !!altro.closest('#bordo-alto, #bordo-basso');
    if (suo === id) return null;
    if (suo === 'tavolozza' && stesa) return dispMetaLato(altro.closest('#bordo-alto') ? 'alto' : 'basso', sposta);
    const nome = dispTitolo(suo), quarto = Math.min(48, r.width / 4);
    const fianco = come => ({ rett: { x: come === 'prima' ? r.left : r.right - quarto, y: r.top, l: quarto, a: r.height }, testo: (come === 'prima' ? 'a sinistra di ' : 'a destra di ') + nome, fai: sposta({ accanto: suo, come }) });
    const meta = come => ({ rett: { x: r.left, y: come === 'sopra' ? r.top : r.top + r.height / 2, l: r.width, a: r.height / 2 }, testo: come + ' ' + nome, fai: sposta({ accanto: suo, come }) });
    if (stesa || id === 'tavolozza' || suo === 'tavolozza') return fianco(x < r.left + r.width / 2 ? 'prima' : 'dopo');
    if (x < r.left + quarto) return fianco('prima');
    if (x > r.right - quarto) return fianco('dopo');
    return meta(y < r.top + r.height / 2 ? 'sopra' : 'sotto');
  }
  const pila = sotto.closest('.colonna');
  if (pila && pila.closest('#bordo-sinistra, #bordo-destra') && id !== 'tavolozza') {   // il vuoto sotto l'ultimo pannello di una pila
    const ultimo = pila.dispIds.filter(x => x !== id && x !== 'tavolozza' && !NODI_PANNELLI[x].hidden).at(-1);
    if (ultimo) { const r = NODI_PANNELLI[ultimo].getBoundingClientRect(), p = pila.getBoundingClientRect(); return { rett: { x: p.left, y: r.bottom, l: p.width, a: Math.max(8, p.bottom - r.bottom) }, testo: 'sotto ' + dispTitolo(ultimo), fai: sposta({ accanto: ultimo, come: 'sotto' }) }; }
  }
  if (sotto.closest('.testata, #tavolozza')) return dispMetaLato('alto', sposta);
  if (sotto.closest('#riga, #stato')) return dispMetaLato('basso', sposta);
  const c = document.getElementById('centro').getBoundingClientRect(), distanze = { sinistra: x - c.left, destra: c.right - x, alto: y - c.top, basso: c.bottom - y };
  const lato = Object.keys(distanze).sort((a, b) => distanze[a] - distanze[b])[0];
  return distanze[lato] < 110 ? dispMetaLato(lato, sposta) : null;
}
function dispMetaLato(lato, sposta) {
  const c = document.getElementById('centro').getBoundingClientRect(), s = 72;
  const rett = { sinistra: { x: c.left, y: c.top, l: s, a: c.height }, destra: { x: c.right - s, y: c.top, l: s, a: c.height }, alto: { x: c.left, y: c.top, l: c.width, a: s }, basso: { x: c.left, y: c.bottom - s, l: c.width, a: s } }[lato];
  return { rett, testo: DISP_NOMI_LATI[lato], fai: sposta({ lato }) };
}
// La testata di ogni pannello e la presa della tavolozza si trascinano sempre, senza passare da Personalizza.
addEventListener('pointerdown', e => {
  if (!dispDesktop() || !(e.target instanceof Element) || !e.target.closest('#lavoro')) return;
  const testa = e.target.closest('.pannello-testa, .tavolozza-presa');
  if (!testa || e.target.closest('button, a, input, select, textarea')) return;
  const id = testa.matches('.tavolozza-presa') ? 'tavolozza' : testa.closest('.pannello').id.slice(9);
  dispTrascina(e, { nome: dispTitolo(id), dove: (x, y) => dispMetaPannello(id, x, y) });
});

// dispVociPannello('lucidi') -> le voci di menu che lo spostano o lo tolgono: è la strada senza trascinare, da mouse e da tastiera
function dispVociPannello(id) {
  const d = dispAttuale(), posti = dispPosti(d), lato = dispLatoDi(posti, id), colonna = posti[lato].find(c => c.includes(id)), sposta = dove => dispCambia(dispSposta(dispAttuale(), id, dove));
  const altri = Object.keys(PANNELLI).filter(x => x !== id && dispSiVede(x)), solo = colonna.length === 1;
  return [
    ...DISP_LATI.map(l => ({ titolo: 'Aggancia ' + DISP_NOMI_LATI[l], segno: l === lato && solo, fai: () => sposta({ lato: l }) })),
    ...(id === 'tavolozza' || !altri.length ? [] : [{ separatore: true }, { titolo: 'Metti sopra a', sotto: () => altri.map(x => ({ titolo: dispTitolo(x), fai: () => sposta({ accanto: x, come: 'sopra' }) })) },
      { titolo: 'Metti sotto a', sotto: () => altri.map(x => ({ titolo: dispTitolo(x), fai: () => sposta({ accanto: x, come: 'sotto' }) })) }]),
    { separatore: true }, dispSiVede(id) ? { titolo: 'Nascondi', fai: () => dispMostra(id, false) } : { titolo: 'Mostra', fai: () => dispMostra(id, true) }];
}

// ---------- quando si rifà ----------
alla('aperto', () => { dispEraPiccola = dispPiccola(); });
for (const nome of ['laterale', 'stato']) alla(nome, () => { if (document.getElementById('bordo-destra')) dispVisibilita(); });
for (const nome of ['disposizione', 'modo', 'aperto']) alla(nome, () => { if (document.getElementById('bordo-destra')) dispRifai(); });
