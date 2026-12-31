// LIBRERIA A SCHERMO: il pannello Libreria con le miniature, le voci dei menu, le icone, e i due agganci dell'edilizia alla pagina.
// Tutto ciò che cambia il disegno passa dai comandi di 67-edilizia-comandi.js: qui si avvia Inserisci con il blocco scelto.

Object.assign(ICONE, {
  aprimuro: 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6',
  vani: 'M4 4h16v16H4zM12 4v9M4 13h8M12 17v3',
  libreria: 'M4 4h7v7H4zM13 13h7v7h-7zM16.5 4a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M4 20l3.5-7l3.5 7z'
});
// Una primitiva con tipoLinea 'nessuna' ha solo la campitura: il tratto non lascia segno (37-edilizia.js, i muri).
Object.assign(TRATTI, { nessuna: [0, 100000] });

// Le aperture seguono il loro muro (37-edilizia.js): a ogni disegno aperto si ascolta il suo registro.
alla('aperto', () => edilSegui(W.registro, testo => W.sessione.scrivi('nota', testo)));

// ---------- menu ----------
voceMenu({ menu: 'Inserisci', comando: 'muro', dentro: 'edilizia', ordine: 110 });
voceMenu({ menu: 'Inserisci', comando: 'porta', dentro: 'edilizia', ordine: 120 });
voceMenu({ menu: 'Inserisci', comando: 'finestra', dentro: 'edilizia', ordine: 130 });
voceMenu({ menu: 'Inserisci', comando: 'aprimuro', dentro: 'edilizia', ordine: 140 });
voceMenu({ menu: 'Inserisci', id: 'sep-edilizia', separatore: true, ordine: 100 });
voceMenu({ menu: 'Inserisci', id: 'sep-libreria', separatore: true, ordine: 190 });
voceMenu({ menu: 'Inserisci', comando: 'inserisci', ordine: 200 });
voceMenu({ menu: 'Inserisci', comando: 'blocco', ordine: 210 });
voceMenu({ menu: 'Inserisci', id: 'libreria', titolo: 'Libreria dei blocchi', ordine: 220, fai: () => libApriChiudi(true) });
voceMenu({ menu: 'Strumenti', comando: 'vani', ordine: 40 });
voceMenu({ menu: 'Strumenti', comando: 'etichettavani', ordine: 41 });

// ---------- miniature ----------
// libMiniatura(blocco) -> il disegno del blocco in piccolo, al livello di dettaglio medio, nel colore del testo che ha accanto
function libMiniatura(blocco) {
  const SVG = 'http://www.w3.org/2000/svg', nodo = (nome, attributi) => { const n = document.createElementNS(SVG, nome); for (const [k, v] of Object.entries(attributi)) n.setAttribute(k, v); return n; };
  const prim = blocco.oggetti.flatMap(o => { try { return TIPI[o.tipo] ? TIPI[o.tipo].primitive(o, W.doc, 1) : []; } catch (e) { return []; } });
  let rq = prim.reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto());
  if (rqEVuoto(rq)) rq = { x1: 0, y1: 0, x2: 1, y2: 1 };
  const margine = Math.max(rq.x2 - rq.x1, rq.y2 - rq.y1, 0.001) * 0.06, n = v => +v.toFixed(4);
  const svg = nodo('svg', { class: 'lib-mini', viewBox: [rq.x1 - margine, -rq.y2 - margine, rq.x2 - rq.x1 + 2 * margine, rq.y2 - rq.y1 + 2 * margine].map(n).join(' '), 'aria-hidden': 'true' });
  const tratto = prim.filter(x => x.p !== 'testo').map(x => primSpezzata(x).map((p, i) => (i ? 'L' : 'M') + n(p[0]) + ' ' + n(-p[1])).join('')).join('');
  svg.append(nodo('path', { d: tratto, 'vector-effect': 'non-scaling-stroke' }));
  for (const x of prim.filter(x => x.p === 'testo')) { const t = nodo('text', { x: n(x.pos[0]), y: n(-x.pos[1]), 'font-size': n(x.h / 0.72), 'text-anchor': x.all === 'centro' ? 'middle' : x.all === 'dx' ? 'end' : 'start' }); t.textContent = x.testo; svg.append(t); }
  return svg;
}

// ---------- pannello ----------
const LIB_STATO = { categoria: 'sanitari', cerca: '' };
const LIB_BREVI = { sanitari: 'Sanitari', cucina: 'Cucina', arredi: 'Arredi', elettrico: 'Elettrico', idrico: 'Idrico', simboli: 'Simboli', disegno: 'Disegno' };

// libInserisci('LAVABO'): avvia il comando Inserisci con quel blocco; il punto si dà poi con un clic sul disegno
function libInserisci(nome) {
  if (avviaComando('inserisci', 'pannello')) W.sessione.riga(nome);
}
function libVoci() {
  const cerca = LIB_STATO.cerca.trim(), voci = libElenco(W.doc, cerca ? { cerca } : { categoria: LIB_STATO.categoria });
  if (!voci.length) return [el('p.pannello-nota', { id: 'lib-vuoto', testo: cerca ? 'Nessun blocco con questo nome' : 'Nessun blocco salvato in questo disegno' })];
  return [el('div.lib-griglia', { id: 'lib-griglia' }, voci.map(v => {
    const blocco = W.doc.blocchi[v.nome] || libBlocco(v.nome), misure = v.simbolo ? 'simbolo' : v.misure ? misura(v.misure[0]) + ' x ' + misura(v.misure[1]) + ' m' : '';
    const nome = v.titolo + (misure ? ', ' + misure : '');
    return el('button.lib-voce', { type: 'button', id: 'lib-voce-' + v.nome, 'data-blocco': v.nome, 'aria-label': 'Inserisci ' + nome, title: nome + ' (' + v.nome + ')', onclick: () => libInserisci(v.nome) },
      libMiniatura(blocco), el('span', { testo: v.titolo }));
  }))];
}
// libAggiornaVoci(): rifà solo l'elenco, lasciando al suo posto la casella di ricerca e il fuoco
function libAggiornaVoci() {
  const posto = document.getElementById('lib-voci');
  if (posto && W) posto.replaceChildren(...libVoci());
}
// Il pannello è una colonna a sé, a destra, che si apre e si chiude dal pulsante in barra: così le miniature hanno tutta l'altezza.
// Se è aperto lo ricordano le preferenze (D.imp.stati.libreria), come per gli interruttori della barra di stato.
function libApriChiudi(aperta = !statoAcceso('libreria')) { statoCambia('libreria', aperta); }
function libMostra() {
  document.body.dataset.libreria = statoAcceso('libreria') ? 'aperta' : 'chiusa';
  if (W && document.getElementById('azione-libreria')) barraAggiorna();
}
alla('stato', libMostra); alla('aperto', libMostra);
// chi si apre o si chiude lo dice con la notizia 'laterale': la disposizione rifà i conti delle larghezze
alla('stato', id => { if (id === 'libreria') notizia('laterale', 'libreria'); });
azioneBarra({ id: 'libreria', titolo: 'Libreria', icona: 'libreria', ordine: 40, fai: () => libApriChiudi(), premuto: () => statoAcceso('libreria') });

pannello({
  id: 'libreria', titolo: 'Libreria', zona: 'laterale', larghezza: 248, ordine: 60, aiuto: 'libreria', ascolta: ['aperto', 'libreria', 'modo'],
  visibile: () => statoAcceso('libreria'), mostra: si => libApriChiudi(si),
  azioni: () => [el('button.bq', { type: 'button', id: 'lib-nuovo', 'aria-label': 'Crea blocco dalla selezione', title: 'Crea blocco dalla selezione (B)', 'data-comando': 'blocco', onclick: () => avviaComando('blocco', 'pannello') }, icona('aggiungi')),
    el('button.bq', { type: 'button', id: 'lib-chiudi', 'aria-label': 'Chiudi la libreria', title: 'Chiudi la libreria', onclick: () => libApriChiudi(false) }, icona('indietro'))],
  disegna: () => [
    el('div.lib-cerca', {}, el('input', { type: 'search', id: 'lib-cerca', 'aria-label': 'Cerca nella libreria', placeholder: 'Cerca un blocco', autocomplete: 'off', value: LIB_STATO.cerca,
      oninput: e => { LIB_STATO.cerca = e.target.value; libAggiornaVoci(); for (const b of document.querySelectorAll('.lib-cat')) b.setAttribute('aria-pressed', String(!LIB_STATO.cerca.trim() && b.dataset.categoria === LIB_STATO.categoria)); },
      onkeydown: e => e.stopPropagation() })),
    el('div.lib-categorie', { role: 'group', 'aria-label': 'Categorie della libreria' }, LIB_CATEGORIE.map(([id, titolo]) =>
      el('button.lib-cat', { type: 'button', id: 'lib-cat-' + id, 'data-categoria': id, 'aria-pressed': String(!LIB_STATO.cerca.trim() && id === LIB_STATO.categoria), title: titolo, testo: LIB_BREVI[id],
        onclick: () => { LIB_STATO.categoria = id; LIB_STATO.cerca = ''; notizia('libreria'); } }))),
    el('div', { id: 'lib-voci' }, libVoci())
  ]
});
alla('libreria', () => pannelliAggiorna('libreria'));
// i blocchi salvati nel disegno cambiano con il disegno
alla('documento', () => { if (LIB_STATO.categoria === 'disegno' || LIB_STATO.cerca.trim()) libAggiornaVoci(); });
