// LIBRERIA A SCHERMO: il pannello Libreria, le voci dei menu, le icone, e i due agganci dell'edilizia alla pagina.
// Le miniature, i riquadri e la scheda del blocco scelto stanno in 67-libreria-scheda.js.
// Tutto ciò che cambia il disegno passa dai comandi di 67-edilizia-comandi.js: qui si avvia Inserisci con il blocco scelto.

Object.assign(ICONE, {
  aprimuro: 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6',
  portafinestra: 'M3 17h18M3 20h18M4 17V8M4 8a8 9 0 0 1 8 9M20 17V8M20 8a8 9 0 0 0-8 9',
  pilastro: 'M7 7h10v10H7zM7 12l5-5M7 17L17 7M12 17l5-5',
  vani: 'M4 4h16v16H4zM12 4v9M4 13h8M12 17v3',
  scalagradini: 'M4 20h4v-4h4v-4h4v-4h4V4',
  rampa: 'M3 19h18L21 8zM8 12l5-3M13 9l-3-.5M13 9l-1.5 2.5',
  tipologia: 'M4 4v16M8 4v16M15 4v16M20 4v16M8 8l7-4M8 14l7-7M8 20l7-7',
  libreria: 'M4 4h7v7H4zM13 13h7v7h-7zM16.5 4a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M4 20l3.5-7l3.5 7z'
});
// Una primitiva con tipoLinea 'nessuna' ha solo la campitura: il tratto non lascia segno (37-edilizia.js, i muri).
// I tipi di linea della libreria (37-libreria-segni.js), in punti dello schermo come quelli della tela.
Object.assign(TRATTI, { nessuna: [0, 100000] }, Object.fromEntries(Object.entries(LIB_TRATTI).map(([nome, t]) => [nome, t.mm.map(v => Math.max(1.5, v * 2))])));

// Le aperture seguono il loro muro (37-edilizia.js): a ogni disegno aperto si ascolta il suo registro.
alla('aperto', () => edilSegui(W.registro, testo => W.sessione.scrivi('nota', testo)));

// ---------- menu ----------
voceMenu({ menu: 'Inserisci', comando: 'muro', dentro: 'edilizia', ordine: 110 });
voceMenu({ menu: 'Inserisci', comando: 'porta', dentro: 'edilizia', ordine: 120 });
voceMenu({ menu: 'Inserisci', comando: 'finestra', dentro: 'edilizia', ordine: 130 });
voceMenu({ menu: 'Inserisci', comando: 'portafinestra', dentro: 'edilizia', ordine: 135 });
voceMenu({ menu: 'Inserisci', comando: 'aprimuro', dentro: 'edilizia', ordine: 140 });
voceMenu({ menu: 'Inserisci', comando: 'pilastro', dentro: 'edilizia', ordine: 145 });
voceMenu({ menu: 'Inserisci', comando: 'scalagradini', dentro: 'edilizia', ordine: 146 });
voceMenu({ menu: 'Inserisci', comando: 'rampa', dentro: 'edilizia', ordine: 147 });
voceMenu({ menu: 'Inserisci', comando: 'tipologia', dentro: 'edilizia', ordine: 150 });
voceMenu({ menu: 'Inserisci', id: 'sep-edilizia', separatore: true, ordine: 100 });
voceMenu({ menu: 'Inserisci', id: 'sep-libreria', separatore: true, ordine: 190 });
voceMenu({ menu: 'Inserisci', comando: 'inserisci', ordine: 200 });
voceMenu({ menu: 'Inserisci', comando: 'blocco', ordine: 210 });
voceMenu({ menu: 'Inserisci', id: 'libreria', titolo: 'Libreria', ordine: 220, fai: () => libApriChiudi(true) });
voceMenu({ menu: 'Inserisci', comando: 'sostituisciblocco', dentro: 'gestione-blocchi', ordine: 221 });
voceMenu({ menu: 'Inserisci', comando: 'aggiornablocchi', dentro: 'gestione-blocchi', ordine: 222 });
voceMenu({ menu: 'Inserisci', comando: 'libreriapersonale', dentro: 'gestione-blocchi', ordine: 223 });
voceMenu({ menu: 'Inserisci', comando: 'tracciato', dentro: 'esterni', ordine: 224 });
voceMenu({ menu: 'Inserisci', comando: 'superficie', dentro: 'esterni', ordine: 225 });
voceMenu({ menu: 'Inserisci', comando: 'puntoquotato', dentro: 'esterni', ordine: 226 });
voceMenu({ menu: 'Vista', comando: 'scaladisegno', ordine: 90 });
voceMenu({ menu: 'Strumenti', comando: 'vani', ordine: 40 });
voceMenu({ menu: 'Strumenti', comando: 'etichettavani', ordine: 41 });

// ---------- pannello ----------
const LIB_PAGINE = 90;   // quante miniature per volta: una ricerca larga ne trova centinaia
const LIB_STATO = { categoria: 'sanitari', cerca: '', scelta: '', filtri: {}, aperti: false, quante: LIB_PAGINE };
// Cercando o filtrando si guarda in tutta la libreria; altrimenti si sfoglia una categoria. Scegliere una categoria azzera ricerca e filtri.
const libFiltriAttivi = () => Object.values(LIB_STATO.filtri).filter(v => v !== '' && v !== undefined).length;
function libVaiA(categoria) { Object.assign(LIB_STATO, { categoria, cerca: '', filtri: {}, quante: LIB_PAGINE }); notizia('libreria'); }
const libSfoglia = () => !LIB_STATO.cerca.trim() && !libFiltriAttivi();
function libSegnaCategorie() { for (const b of document.querySelectorAll('.lib-categorie .lib-cat')) b.setAttribute('aria-pressed', String(libSfoglia() && b.dataset.categoria === LIB_STATO.categoria)); }
// i campi dei filtri: [chiave, titolo, [[valore, testo], ...]]; un valore vuoto vuol dire tutti
const LIB_CAMPI_FILTRO = [
  ['genere', 'Genere', Object.entries(LIB_GENERI)],
  ['fonte', 'Fonte', Object.entries(LIB_FONTI).map(([id, f]) => [id, f.breve])],
  ['vista', 'Vista', Object.entries(LIB_VISTE)],
  ['scala', 'Si disegna a', [5, 10, 20, 50, 100, 200, 500, 1000].map(n => [String(n), '1:' + n])],
  ['larga', 'Largo al massimo', [0.5, 0.75, 1, 1.5, 2, 3, 5].map(n => [String(n), misura(n) + ' m'])],
  ['profonda', 'Profondo al massimo', [0.3, 0.5, 0.75, 1, 1.5, 2, 3].map(n => [String(n), misura(n) + ' m'])],
  ['stato', 'Misure', [['confermato', 'senza riserve'], ['verificare', 'da verificare']]]
];
const LIB_FILTRI_NUMERI = ['scala', 'larga', 'profonda'];
function libFiltriCambia(chiave, valore) {
  LIB_STATO.filtri = { ...LIB_STATO.filtri, [chiave]: valore === '' ? '' : LIB_FILTRI_NUMERI.includes(chiave) ? Number(valore) : valore };
  libAggiornaVoci(); libSegnaCategorie();
  document.getElementById('lib-filtri-apri').textContent = 'Filtri' + (libFiltriAttivi() ? ' ' + libFiltriAttivi() : '');
  document.getElementById('lib-filtri-togli').disabled = !libFiltriAttivi();
}
const libFiltriVista = () => el('div.lib-filtri', { id: 'lib-filtri', role: 'group', 'aria-label': 'Filtri della libreria' },
  LIB_CAMPI_FILTRO.map(([chiave, titolo, scelte]) => el('label', {}, el('span', { testo: titolo }), el('select', { id: 'lib-filtro-' + chiave, onchange: e => libFiltriCambia(chiave, e.target.value), onkeydown: e => e.stopPropagation() },
    [['', 'Tutto'], ...scelte].map(([v, testo]) => el('option', { value: v, selected: String(LIB_STATO.filtri[chiave] ?? '') === v, testo }))))),
  el('button.btn', { type: 'button', id: 'lib-filtri-togli', disabled: !libFiltriAttivi(), testo: 'Togli i filtri', onclick: () => { LIB_STATO.filtri = {}; notizia('libreria'); document.getElementById('lib-filtri-apri').focus(); } }));
// libAggiornaVoci(): rifà solo l'elenco, lasciando al suo posto la casella di ricerca e il fuoco
function libAggiornaVoci(altre) {
  if (!altre) LIB_STATO.quante = LIB_PAGINE;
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
    el('div.lib-cerca', {}, el('input', { type: 'search', id: 'lib-cerca', 'aria-label': 'Cerca nella libreria', placeholder: 'Cerca in tutta la libreria', autocomplete: 'off', value: LIB_STATO.cerca,
      oninput: e => { LIB_STATO.cerca = e.target.value; libAggiornaVoci(); libSegnaCategorie(); }, onkeydown: e => e.stopPropagation() }),
      el('button.lib-cat', { type: 'button', id: 'lib-filtri-apri', 'aria-expanded': String(LIB_STATO.aperti), 'aria-controls': 'lib-filtri', testo: 'Filtri' + (libFiltriAttivi() ? ' ' + libFiltriAttivi() : ''), onclick: () => { LIB_STATO.aperti = !LIB_STATO.aperti; if (!LIB_STATO.aperti) LIB_STATO.filtri = {}; notizia('libreria'); document.getElementById('lib-filtri-apri').focus(); } })),
    // con i filtri aperti si guarda in tutta la libreria: le categorie lasciano il posto
    ...(LIB_STATO.aperti ? [libFiltriVista()] : [
      el('div.lib-reparti', { role: 'group', 'aria-label': 'Reparti della libreria' }, LIB_REPARTI.map(([id, titolo, sue]) => el('button.lib-cat', { type: 'button', id: 'lib-reparto-' + id, 'data-reparto': id, 'aria-pressed': String(libReparto(LIB_STATO.categoria) === id), testo: titolo,
        onclick: () => { libVaiA(sue[0]); document.getElementById('lib-reparto-' + id).focus(); } }))),
      el('div.lib-categorie', { role: 'group', 'aria-label': 'Categorie' }, libCategorie().filter(c => libReparto(c[0]) === libReparto(LIB_STATO.categoria)).map(([id, titolo, breve]) =>
        el('button.lib-cat', { type: 'button', id: 'lib-cat-' + id, 'data-categoria': id, 'aria-pressed': String(libSfoglia() && id === LIB_STATO.categoria), title: titolo, testo: breve, onclick: () => libVaiA(id) })))]),
    el('div', { id: 'lib-voci' }, libVoci()),
    el('div', { id: 'lib-scheda' }, libScheda())
  ].filter(Boolean)
});
alla('libreria', () => pannelliAggiorna('libreria'));
// i blocchi salvati nel disegno cambiano con il disegno
alla('documento', () => { if (LIB_STATO.categoria === 'disegno' || !libSfoglia()) libAggiornaVoci(); });
