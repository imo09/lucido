// VISTA TAVOLO: tutte le tavole una accanto all'altra, in miniatura. Si riordinano trascinandole, doppio clic ne apre una, le caselle
// scelgono quali stampare in un documento solo. Sta sopra l'area di disegno; l'ordine cambia con il comando TAVOLA, azione sposta.
Object.assign(ICONE, { avanti: 'M9.5 5.5L16 12l-6.5 6.5' });

const TAVOLO = { aperto: false, spente: new Set(), presa: null };   // spente: le tavole senza spunta; una tavola nuova nasce spuntata

function tavoloApri() {
  if (!W) return;
  W.sessione.termina();
  TAVOLO.aperto = true;
  let nodo = document.getElementById('tavolo');
  if (!nodo) document.getElementById('area').append(nodo = el('div', { id: 'tavolo', role: 'region', 'aria-label': 'Tavolo' }));
  nodo.hidden = false;
  tavoloAggiorna(); linguetteAggiorna();
  const prima = nodo.querySelector('.tavolo-carta[data-aperta="si"], .tavolo-carta');
  if (prima) prima.focus();
}
function tavoloChiudi() {
  if (!TAVOLO.aperto) return false;
  TAVOLO.aperto = false; TAVOLO.presa = null;
  document.getElementById('tavolo').hidden = true;
  linguetteAggiorna();
  return true;
}
// tavoloMiniatura(tavola, largo, alto) -> una tela con il foglio, grande quanto ci sta
function tavoloMiniatura(t, largo, alto) {
  const foglio = tavFoglio(t), k = Math.min(largo / foglio.largo, alto / foglio.alto), dpr = devicePixelRatio || 1, L = Math.round(foglio.largo * k), A = Math.round(foglio.alto * k);
  const tela = el('canvas', { width: Math.round(L * dpr), height: Math.round(A * dpr), 'aria-hidden': 'true', stile: { width: L + 'px', height: A + 'px' } }), c = tela.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  tavConCarta(() => tavFoglioRendi(c, W.doc, t, { cx: foglio.largo / 2, cy: foglio.alto / 2, zoom: k, giro: 0, largo: L, alto: A }, { miniatura: true }));
  return tela;
}
function tavoloAggiorna() {
  const nodo = document.getElementById('tavolo');
  if (!nodo || !TAVOLO.aperto || !W || TAVOLO.presa) return;
  const doc = W.doc, tavole = doc.tavole, scelte = tavole.filter(t => !TAVOLO.spente.has(t.id)), ferma = W.lettura || !!W.registro.proposta;
  const fuoco = document.activeElement && nodo.contains(document.activeElement) && document.activeElement.id, vecchie = nodo.querySelector('.tavolo-carte'), scorso = vecchie ? vecchie.scrollTop : 0;
  const tasto = (id, testo, fai, altro = {}) => el('button.bo', { type: 'button', id, testo, onclick: fai, ...altro });
  nodo.replaceChildren(
    el('div.tavolo-testa', {}, el('h2', { testo: 'Tavolo' }), info('tavolo'), !ferma && tasto('tavolo-nuova', 'Nuova tavola', () => faiComando('tavola', { azione: 'nuova' }, 'pannello')), el('span.cresce'),
      tavole.length > 1 && tasto('tavolo-tutte', scelte.length === tavole.length ? 'Nessuna' : 'Tutte', () => { TAVOLO.spente = new Set(scelte.length === tavole.length ? tavole.map(t => t.id) : []); tavoloAggiorna(); }),
      tavole.length > 0 && tasto('tavolo-stampa', scelte.length === tavole.length ? 'Stampa tutte' : 'Stampa scelte (' + scelte.length + ')', () => stampaFinestra({ tavole: scelte.map(t => t.id) }), { disabled: !scelte.length }),
      tasto('tavolo-chiudi', 'Chiudi', () => tavoloChiudi())),
    tavole.length ? el('ol.tavolo-carte', {}, tavole.map((t, i) => {
      const sposta = a => { faiComando('tavola', { azione: 'sposta', nome: t.id, posto: a + 1 }, 'pannello'); const dopo = document.getElementById('tavolo-' + t.id); if (dopo) dopo.focus(); };
      return el('li.tavolo-carta', { id: 'tavolo-' + t.id, tabindex: '0', 'data-tavola': t.id, 'data-aperta': W.tavola === t.id ? 'si' : 'no', 'aria-label': t.nome + ', ' + t.formato + ' ' + t.orientamento + ', posto ' + (i + 1) + ' di ' + tavole.length,
        ondblclick: e => { if (!e.target.closest('button')) tavApri(t.id); }, onkeydown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); e.stopPropagation(); tavApri(t.id); } }, onpointerdown: e => tavoloPrendi(e, t.id, ferma) },
        el('div.tavolo-foglio', {}, tavoloMiniatura(t, 206, 186)),
        el('div.tavolo-riga', {}, tavSpunta('tavolo-scegli-' + t.id, !TAVOLO.spente.has(t.id), 'Stampa ' + t.nome, si => { if (si) TAVOLO.spente.delete(t.id); else TAVOLO.spente.add(t.id); tavoloAggiorna(); }),
          el('span.tavolo-nome', {}, el('b', { testo: (i + 1) + '. ' + t.nome }), el('small', { testo: t.formato + ' ' + t.orientamento + (t.finestre.length ? ', ' + tavScale(t) : '') })),
          !ferma && el('button.bo', { type: 'button', id: 'tavolo-prima-' + t.id, 'aria-label': 'Sposta ' + t.nome + ' prima', disabled: i === 0, onclick: () => sposta(i - 1) }, icona('indietro')),
          !ferma && el('button.bo', { type: 'button', id: 'tavolo-dopo-' + t.id, 'aria-label': 'Sposta ' + t.nome + ' dopo', disabled: i === tavole.length - 1, onclick: () => sposta(i + 1) }, icona('avanti'))));
    })) : el('p.tavolo-vuoto', { testo: 'Nessuna tavola.' }));
  const carte = nodo.querySelector('.tavolo-carte'), dove = fuoco && document.getElementById(fuoco);
  if (carte) carte.scrollTop = scorso;
  if (dove) dove.focus();
}
// trascinare una carta: una barra dice dove cadrà; al rilascio parte il comando
function tavoloPrendi(e, id, ferma) {
  if (ferma || e.button !== 0 || e.target.closest('button')) return;
  const carta = e.currentTarget, da = [e.clientX, e.clientY];
  let qui = null;
  const pulisci = () => { for (const c of document.querySelectorAll('.tavolo-carta')) { delete c.dataset.qui; delete c.dataset.trascina; } };
  const muovi = ev => {
    if (!TAVOLO.presa && pDist(da, [ev.clientX, ev.clientY]) < 6) return;
    if (!TAVOLO.presa) { TAVOLO.presa = id; carta.setPointerCapture(ev.pointerId); }
    pulisci(); carta.dataset.trascina = 'si';
    const sotto = document.elementFromPoint(ev.clientX, ev.clientY), altra = sotto && sotto.closest('.tavolo-carta'), r = altra && altra.getBoundingClientRect();
    qui = altra && altra !== carta ? { id: altra.dataset.tavola, dopo: ev.clientX > r.left + r.width / 2 } : null;
    if (qui) altra.dataset.qui = qui.dopo ? 'dopo' : 'prima';
  };
  const fine = ev => {
    removeEventListener('pointermove', muovi); removeEventListener('pointerup', fine); removeEventListener('pointercancel', fine);
    pulisci();
    const mosso = TAVOLO.presa;
    TAVOLO.presa = null;
    if (!mosso || !qui || ev.type !== 'pointerup') return;
    const ordine = W.doc.tavole.map(t => t.id).filter(v => v !== id), posto = ordine.indexOf(qui.id) + (qui.dopo ? 1 : 0);
    if (posto !== W.doc.tavole.findIndex(t => t.id === id)) faiComando('tavola', { azione: 'sposta', nome: id, posto: posto + 1 }, 'mouse');
  };
  addEventListener('pointermove', muovi); addEventListener('pointerup', fine); addEventListener('pointercancel', fine);
}
for (const nome of ['documento', 'tavola', 'proposta', 'tema', 'modo']) alla(nome, tavoloAggiorna);
alla('aperto', () => { TAVOLO.spente = new Set(); tavoloChiudi(); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !TAVOLO.aperto || document.body.dataset.vista !== 'lavoro' || document.querySelector('dialog[open]') || menuAperto || infoAperta) return;
  e.preventDefault(); e.stopPropagation(); tavoloChiudi();
}, true);

comando({
  nome: 'tavolo', sigla: 'TAVOLO', titolo: 'Tavolo', gruppo: 'tavole', icona: 'tavolo', ordine: 5, solaLettura: true, tocco: true, subito: true,
  parametri: {},
  aiuto: {
    breve: 'Mostra tutte le tavole una accanto all\'altra, per riordinarle, aprirle e scegliere quali stampare.',
    passi: ['Scrivi TAVOLO e Invio, oppure premi Tavolo accanto alle linguette.', 'Trascina una tavola per cambiarle posto.', 'Doppio clic per aprirla.'],
    esempio: 'TAVOLO Invio',
    attenzione: 'L\'ordine è anche quello dei numeri automatici nei cartigli e delle pagine del PDF.'
  },
  esegui() { if (TAVOLO.aperto) tavoloChiudi(); else tavoloApri(); return {}; }
});
voceMenu({ menu: 'Vista', comando: 'tavolo', ordine: 40 });
voceMenu({ menu: 'Vista', id: 'modello', titolo: 'Modello', icona: 'modello', tasti: 'VAI', ordine: 45, attiva: () => !!W.tavola, fai: () => tavApri(null) });
