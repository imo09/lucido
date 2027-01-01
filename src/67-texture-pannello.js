// IL MENU DELLE TEXTURE: un pannello a destra, come la Libreria, con tutto ciò che riempie un'area: le texture pronte, le proprie, quelle del disegno, le
// superfici che cambiano con la scala e i motivi semplici. Le voci vengono da texVociPronte (37-texture-personale.js); tutto ciò che cambia il disegno
// passa dai comandi TX e TXC (67-texture-comandi.js). Le scelte della scheda (scala, angolo, misura...) sono TEX_ULTIMI: le legge anche il comando guidato.
// Preferiti e recenti stanno nelle preferenze: D.imp.texture = { preferiti: [chiavi], recenti: [chiavi] }.

Object.assign(ICONE, {
  texture: 'M4 4h16v16H4zM4 9.3h16M4 14.7h16M12 4v5.3M8 9.3v5.4M16 9.3v5.4M12 14.7V20',
  cambiatexture: 'M4 4h9v9H4zM4 8.5h9M8.5 4v4.5M17 8v9h-6M17 17l-3-3M17 17l3-3',
  texturecrea: 'M4 4h12v8M4 4v16h8M4 10h12M10 4v6M7 10v10M17 14v7M13.5 17.5h7',
  aggiornatexture: 'M4 12a8 8 0 0 1 14-5l2 2M20 5v4h-4M20 12a8 8 0 0 1-14 5l-2-2M4 19v-4h4',
  texturepersonali: 'M4 4h7v7H4zM4 7.5h7M4 13h7v7H4zM7.5 13v7M17 5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M13 19.5v-1a4 4 0 0 1 8 0v1',
  editortexture: 'M4 4h11v5M4 4v16h5M4 9.5h11M9.5 4v5.5M12 20l1-4l6.5-6.5l3 3L16 19z'
});
texPersonaliLeggi();
alla('texture-cambiate', () => texMenuAggiorna());
addEventListener('storage', e => { if (e.key === TEX_CHIAVE) { texPersonaliLeggi(); notizia('texture-cambiate'); } });

// ---------- preferenze ----------
// chi aveva una superficie fra i preferiti della Libreria la ritrova qui
const texMiei = () => { const m = D.imp.texture && typeof D.imp.texture === 'object' ? D.imp.texture : null, elenco = k => (m ? (Array.isArray(m[k]) ? m[k] : []) : libMiei()[k].filter(c => c.startsWith('superficie:'))); return { preferiti: elenco('preferiti'), recenti: elenco('recenti') }; };
function texMieiCambia(campi) { D.imp.texture = { ...texMiei(), ...campi }; salva(); }
const texRecente = chiave => texMieiCambia({ recenti: [chiave, ...texMiei().recenti.filter(k => k !== chiave)].slice(0, 12) });

// ---------- voci ----------
const TEX_STATO = { categoria: 'pavimenti', cerca: '', scelta: '' };
const TEX_BREVI = { materiali: 'Materiali', pavimenti: 'Pavimenti', rivestimenti: 'Rivestimenti', coperture: 'Coperture', esterni: 'Esterni', tratteggi: 'Tratteggi' };
const texCategorieMenu = () => [...TEX_CATEGORIE.map(([id, titolo]) => [id, titolo, TEX_BREVI[id]]), ['personali', 'Le tue texture, pronte in ogni disegno', 'Personali'], ['disegno', 'Quelle che stanno in questo disegno', 'Disegno'], ['preferiti', 'I tuoi preferiti', 'Preferiti'], ['recenti', 'Usate di recente', 'Recenti']];
const TEX_ELENCO = { doc: null, volte: -1, voci: [] };
function texTutte() {
  const volte = docStato(W.doc).volte.texture;
  if (TEX_ELENCO.doc !== W.doc || TEX_ELENCO.volte !== volte) Object.assign(TEX_ELENCO, { doc: W.doc, volte, voci: texVociPronte(W.doc).map(v => (v.genere === 'texture' ? { ...v, def: texDef(W.doc, v.nome) } : v)) });
  return TEX_ELENCO.voci;
}
const texVoceDi = chiave => texTutte().find(v => v.chiave === chiave);
const texScelti = () => W.selezione.elenco().map(id => docOggetto(W.doc, id)).filter(o => o && o.tipo === 'tratteggio');
const texModuloVoce = v => (v.def ? texModuloTesto(v.def) : v.genere === 'superficie' ? 'cambia con la scala' : v.nome === 'pieno' ? 'un colore solo' : 'passo a scelta');
const texLargoCarta = v => (v.def && v.def.misura === 'carta' ? 0.1 : 1);

// ---------- anteprime ----------
// la miniatura: poco più di due moduli, qualunque sia la loro misura
function texMini(v) {
  if (v.genere !== 'texture') {
    const l = 0.016 * 100, contorno = [[0, 0], [l * 1.2, 0], [l * 1.2, l], [0, l]], o = { tipo: 'tratteggio', contorno, ...texSenzaVuoti(texCampi(v, {})) };
    return libMiniatura([{ p: 'linea', chiusa: true, punti: contorno }, ...TIPI.tratteggio.primitive(o, { ...W.doc, scala: 100 })]) || el('span.lib-niente');
  }
  const k = texLargoCarta(v), lato = Math.min(Math.max(v.def.largo, v.def.alto), 2 * Math.min(v.def.largo, v.def.alto)) * k * 2.3, q = { x1: 0, y1: 0, x2: lato * 1.2, y2: lato };
  return libMiniatura(texCampione(v.def, { angolo: 0, fattore: 1, carta: false })(q, { ...W.doc, scala: lato / 0.03 }));
}
// texDipingi(tela, primitive, { largo, alto, zoom, centro, stile, prima }): dipinge primitive in una tela piccola, con i colori del disegno
function texDipingi(tela, prim, { largo, alto, zoom, centro, stile, penna = 0, prima, dopo }) {
  const dpr = Math.max(1, devicePixelRatio || 1), v = { ...vistaNuova(), cx: centro[0], cy: centro[1], zoom, largo, alto, giro: 0 }, c = tela.getContext('2d');
  if (tela.width !== Math.round(largo * dpr) || tela.height !== Math.round(alto * dpr)) { tela.width = Math.round(largo * dpr); tela.height = Math.round(alto * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalAlpha = 1; c.setLineDash([]); c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, largo, alto);
  if (prima) prima(c, v);
  for (const x of prim) traccia(c, x, v, { colore: inchiostro(x.colore || stile.colore), largo: Math.max(0.8, penna), tratto: TRATTI[x.tipoLinea] || [] });
  c.globalAlpha = 1; c.setLineDash([]);
  if (dopo) dopo(c, v);
}
// l'anteprima della scheda: un pezzo di foglio largo 60 mm alla scala del disegno, con le scelte di adesso
const TEX_VISTA = { largo: 240, alto: 132, mm: 60 };
function texAnteprima(tela, v, modi) {
  const { largo, alto, mm } = TEX_VISTA, scala = W.doc.scala, L = mm * scala / 1000, A = L * alto / largo, m = 0.03 * L, contorno = [[m, m], [L - m, m], [L - m, A - m], [m, A - m]];
  const o = texTratteggio(v, { contorno }, { ...texSenzaVuoti(modi), parte: modi.partenza || modi.parte === 'origine' ? 'angolo' : modi.parte, partenza: undefined });
  const lucido = docLucido(W.doc, W.doc.corrente), stile = { colore: o.colore || lucido.colore }, doc = { ...W.doc, scala, ...(v.def ? { texture: { [v.nome]: v.def } } : {}) };
  texDipingi(tela, [{ p: 'linea', chiusa: true, punti: contorno }, ...TIPI.tratteggio.primitive(o, doc)], { largo, alto, zoom: largo / L, centro: [L / 2, A / 2], stile, penna: (o.penna || lucido.penna) * largo / mm * 0.6 });
  return v.genere === 'superficie' && !libTratteggioPerScala(o, scala) ? 'In scala 1:' + scala + ' non si disegna' : texDetta(doc, o);
}

// ---------- pannello ----------
function texApriChiudi(aperta = !statoAcceso('texture')) { statoCambia('texture', aperta); }
function texMostra() {
  document.body.dataset.texture = statoAcceso('texture') ? 'aperta' : 'chiusa';
  if (W && document.getElementById('azione-texture')) barraAggiorna();
}
alla('stato', texMostra); alla('aperto', texMostra);
// Libreria e Texture stanno nello stesso posto: aprirne una chiude l'altra
alla('stato', id => {
  if (id === 'texture') { if (statoAcceso('texture') && statoAcceso('libreria')) statoCambia('libreria', false); notizia('laterale', 'texture'); if (statoAcceso('texture')) notizia('texture'); }
  if (id === 'libreria' && statoAcceso('libreria') && statoAcceso('texture')) statoCambia('texture', false);
});
// fra i pulsanti stanno con Disegna, accanto al tratteggio: TX in vista, gli altri in "Altri"
for (const nome of ['texture', 'cambiatexture', 'texturecrea', 'editortexture', 'aggiornatexture', 'texturepersonali']) DISP_COMANDI[nome] = 'disegna';
azioneBarra({ id: 'texture', titolo: 'Texture', icona: 'texture', ordine: 41, fai: () => texApriChiudi(), premuto: () => statoAcceso('texture') });
voceMenu({ menu: 'Inserisci', id: 'texture-menu', titolo: 'Menu delle texture', icona: 'libreria', dentro: 'texture-gruppo', ordine: 5, gruppo: null, fai: () => texApriChiudi(true) });
voceMenu({ menu: 'Inserisci', id: 'texture-gruppo', titolo: 'Texture', icona: 'texture', raccoglie: true, ordine: 50 });
[['tratteggio', 3], ['texture', 10], ['cambiatexture', 20], ['texturecrea', 30], ['editortexture', 40], ['aggiornatexture', 50], ['texturepersonali', 60]].forEach(([comando, ordine]) => voceMenu({ menu: 'Inserisci', comando, dentro: 'texture-gruppo', ordine }));
TEX_PAGINA.menu = () => { if (dispDesktop()) texApriChiudi(true); };
TEX_PAGINA.scarica = (nome, contenuto) => scarica(nome, contenuto, /\.pat$/.test(nome) ? 'text/plain' : 'application/json');
TEX_PAGINA.scegli = () => {
  const vecchia = document.getElementById('scelta-texture');
  if (vecchia) vecchia.remove();
  const scelta = el('input', { type: 'file', id: 'scelta-texture', hidden: true, accept: '.json,.pat,application/json,text/plain', onchange: async () => { scelta.remove(); if (scelta.files[0]) texImporta(await scelta.files[0].text()); } });
  document.body.append(scelta); scelta.click();
};
function texImporta(contenuto) { const esito = texPersonale({ azione: 'importa', contenuto }); if (esito.ok) { TEX_STATO.categoria = 'personali'; TEX_STATO.cerca = ''; notizia('texture'); } }
function texPersonale(argomenti) {
  const esito = faiComando('texturepersonali', argomenti, 'pannello'), fuori = esito.ok && argomenti.contenuto ? esito.esito.scartate : [];
  // ciò che del file non è entrato si legge con calma, una riga per motivo
  if (fuori.length) {
    const f = finestra('Importa texture', el('h2', { testo: conta(esito.esito.texture.length, 'texture importata', 'texture importate') }), el('p', { testo: 'Lasciate fuori:' }), el('ul.esp-rapporto', { id: 'tex-fuori' }, fuori.map(x => el('li', { testo: x }))),
      el('div.azioni', {}, el('button.btn.principale', { type: 'button', id: 'tex-fuori-chiudi', testo: 'Ho capito', onclick: () => f.close() })));
  } else if (esito.ok && (argomenti.azione !== 'importa' || argomenti.contenuto)) avviso(esito.messaggio, { durata: 6 });
  return esito;
}

pannello({
  id: 'texture', titolo: 'Texture', zona: 'laterale', larghezza: 272, ordine: 61, aiuto: 'texture', ascolta: ['aperto', 'texture', 'modo'],
  visibile: () => statoAcceso('texture'), mostra: si => texApriChiudi(si),
  azioni: () => [el('button.bq', { type: 'button', id: 'tex-nuova', 'aria-label': 'Texture nuova', title: 'Texture nuova, nell\'editor (TXE)', 'data-comando': 'editortexture', onclick: () => faiComando('editortexture', {}, 'pannello') }, icona('aggiungi')),
    el('button.bq', { type: 'button', id: 'tex-chiudi', 'aria-label': 'Chiudi le texture', title: 'Chiudi le texture', onclick: () => texApriChiudi(false) }, icona('indietro'))],
  disegna: () => (statoAcceso('texture') ? [
    el('div.lib-cerca', {}, el('input', { type: 'search', id: 'tex-cerca', 'aria-label': 'Cerca una texture', placeholder: 'Cerca texture, superfici, motivi', autocomplete: 'off', value: TEX_STATO.cerca,
      oninput: e => { TEX_STATO.cerca = e.target.value; texMenuAggiorna(); }, onkeydown: e => e.stopPropagation() })),
    filaCorta({ id: 'tex-categorie', classe: 'tex-categorie', etichetta: 'Categorie delle texture', pulsanti: texCategorieMenu().map(([id, titolo, breve]) =>
      el('button.lib-cat.tex-cat', { type: 'button', id: 'tex-cat-' + id, 'data-categoria': id, 'aria-pressed': String(!TEX_STATO.cerca.trim() && id === TEX_STATO.categoria), title: titolo, testo: breve, onclick: () => { TEX_STATO.categoria = id; TEX_STATO.cerca = ''; notizia('texture'); } })) }),
    el('div', { id: 'tex-voci' }, texVoci()),
    el('div', { id: 'tex-scheda' }, texScheda())
  ] : [])
});
alla('texture', () => pannelliAggiorna('texture'));
function texMenuAggiorna() {
  const posto = document.getElementById('tex-voci');
  if (!posto || !W || !statoAcceso('texture')) return;
  TEX_ELENCO.doc = null;
  posto.replaceChildren(...texVoci());
  for (const b of document.querySelectorAll('.tex-cat')) b.setAttribute('aria-pressed', String(!TEX_STATO.cerca.trim() && b.dataset.categoria === TEX_STATO.categoria));
}
let texVolte = -1;
alla('documento', () => {
  if (!W || !statoAcceso('texture')) return;
  const volte = docStato(W.doc).volte.texture;
  if (volte !== texVolte) { texVolte = volte; texMenuAggiorna(); texSchedaAggiorna(); } else texSchedaDipingi();
});
alla('selezione', () => { if (statoAcceso('texture') && TEX_STATO.scelta) texSchedaAggiorna(); });
alla('tema', () => texSchedaDipingi());
alla('texture-modi', () => { if (statoAcceso('texture')) texSchedaAggiorna(); });

function texRiquadro(v) {
  const sotto = texModuloVoce(v), nome = v.titolo + ', ' + sotto, segno = v.misura === 'carta' ? 'mm' : v.misura === 'scala' ? '1:n' : '';
  return el('button.lib-voce.tex-voce', { type: 'button', id: 'tex-voce-' + v.chiave.replace(':', '-'), 'data-texture': v.chiave, 'aria-pressed': String(TEX_STATO.scelta === v.chiave), 'aria-label': nome, title: nome + ' (' + v.nome + ')', onclick: () => texScegli(v) },
    texMini(v), el('span', { testo: v.titolo }), segno ? el('b.lib-quante', { title: v.misura === 'carta' ? 'Misura sulla carta' : 'Cambia con la scala del disegno', testo: segno }) : null);
}
function texVoci() {
  const cerca = TEX_STATO.cerca.trim(), tutte = texTutte(), scelta = TEX_STATO.categoria, chiave = libChiave(cerca);
  const voci = cerca ? tutte.filter(v => chiave.split('-').filter(Boolean).every(p => (libChiave(v.titolo) + ' ' + v.nome.toUpperCase() + ' ' + v.categoria.toUpperCase()).includes(p)))
    : scelta === 'preferiti' || scelta === 'recenti' ? texMiei()[scelta].map(texVoceDi).filter(Boolean) : scelta === 'personali' ? tutte.filter(v => v.propria) : scelta === 'disegno' ? tutte.filter(v => v.nelDisegno) : tutte.filter(v => v.categoria === scelta);
  const vuoto = cerca ? 'Nessuna texture con questo nome' : { preferiti: 'Nessun preferito. Scegli una texture e tocca la stella', recenti: 'Qui compaiono le texture che usi', personali: 'Nessuna texture personale. Creane una nell\'editor, oppure importa un file', disegno: 'In questo disegno non ci sono ancora texture' }[scelta] || 'Nessuna texture';
  return [...(scelta === 'personali' && !cerca ? [el('div.lib-azioni', {}, el('button.btn', { type: 'button', id: 'tex-importa', testo: 'Importa', title: 'Importa un file di texture, o un .pat di AutoCAD', onclick: () => texPersonale({ azione: 'importa' }) }), el('button.btn', { type: 'button', id: 'tex-esporta', disabled: !voci.length, testo: 'Esporta', onclick: () => texPersonale({ azione: 'esporta' }) }),
    el('button.btn', { type: 'button', id: 'tex-crea', testo: 'Nuova', onclick: () => faiComando('editortexture', {}, 'pannello') }),
    el('button.btn', { type: 'button', id: 'tex-da-scelti', testo: 'Dagli oggetti scelti', title: 'Una texture dagli oggetti scelti nel disegno (TXN)', onclick: () => { if (W.selezione.quanti()) avviaComando('texturecrea', 'pannello'); else avviso('Scegli prima gli oggetti nel disegno'); } }))] : []),
    voci.length ? el('div.lib-griglia', { id: 'tex-griglia' }, voci.map(texRiquadro)) : el('p.pannello-nota', { id: 'tex-vuoto', testo: vuoto })];
}
// texScegli(voce): la mostra nella scheda. Senza oggetti scelti parte subito il comando: un clic dentro un'area la riempie.
function texScegli(v, senzaPartire = false) {
  const nuova = TEX_ULTIMI.texture !== v.chiave;
  TEX_STATO.scelta = v.chiave; texRecente(v.chiave);
  if (nuova) Object.assign(TEX_ULTIMI, { texture: v.chiave, scala: 1, angolo: undefined, misura: undefined });   // scala e angolo sono di ogni texture
  texSchedaAggiorna();
  if (!senzaPartire && !W.selezione.quanti()) texAvvia();
}
function texAvvia() { libAvvia('texture', TEX_ULTIMI.texture); }
// una scelta della scheda: vale da adesso, anche per il comando già partito
function texModo(campi) {
  Object.assign(TEX_ULTIMI, campi);
  const attiva = W.sessione.attiva();
  if (attiva && attiva.comando.nome === 'texture') texAvvia();
  texSchedaDipingi();
}
const texModiOra = () => { const { texture, ...modi } = TEX_ULTIMI; return texSenzaVuoti({ ...modi, parte: modi.partenza ? undefined : modi.parte }); };
function texApplica(comando, argomenti) {
  faiComando(comando, { texture: TEX_ULTIMI.texture, ...texModiOra(), ...argomenti }, 'pannello');
}
// texPrendi(tratteggio): la scheda prende la texture e le scelte di un tratteggio che c'è già
function texPrendi(o) {
  const { chiave, scala, angolo, misura: come, partenza, fondo } = texModi(W.doc, o);
  if (!texVoceDi(chiave)) return void avviso('Quella texture non c\'è più');
  Object.assign(TEX_ULTIMI, { texture: chiave, scala, angolo, misura: come, partenza, parte: partenza ? undefined : 'origine', fondo, colore: o.colore, penna: o.penna || 0 });
  TEX_STATO.scelta = chiave; texApriChiudi(true); notizia('texture');
}

// ---------- la scheda ----------
function texSchedaAggiorna() {
  const posto = document.getElementById('tex-scheda');
  if (!posto || !W) return;
  const riprendi = campoTieni(posto);
  posto.replaceChildren(...texScheda());
  if (riprendi) riprendi();
  for (const b of document.querySelectorAll('.tex-voce')) b.setAttribute('aria-pressed', String(b.dataset.texture === TEX_STATO.scelta));
}
function texSchedaDipingi() {
  const tela = document.getElementById('tex-tela'), v = tela && texVoceDi(TEX_STATO.scelta);
  if (!v) return;
  const detto = texAnteprima(tela, v, TEX_ULTIMI), nota = document.getElementById('tex-nota'), carta = TEX_ULTIMI.misura ? TEX_ULTIMI.misura === 'carta' : v.misura === 'carta';
  nota.textContent = (detto ? detto + '. ' : '') + (v.def && (TEX_ULTIMI.scala !== 1 || carta !== (v.misura === 'carta')) ? 'Modulo ' + texModuloTesto(v.def, { fattore: TEX_ULTIMI.scala, carta }) + ', c' : 'C') + 'om\'è sul foglio a 1:' + W.doc.scala;
  nota.dataset.avviso = detto ? 'si' : 'no';
}
function texScheda() {
  const v = TEX_STATO.scelta && texVoceDi(TEX_STATO.scelta);
  if (!v) return [];
  const u = TEX_ULTIMI, preferita = texMiei().preferiti.includes(v.chiave), hatch = texScelti().length, altri = W.selezione.quanti() - hatch, conMisura = v.genere !== 'superficie' && v.nome !== 'pieno', carta = u.misura ? u.misura === 'carta' : v.misura === 'carta';
  const riga = (titolo, controllo, id) => el('div.tex-campo', {}, el('label', { for: id, testo: titolo }), controllo);
  const numero = (id, titolo, valore, scrivi, leggi, buono, errore) => riga(titolo, el('input.casella', { type: 'text', inputmode: 'decimal', id, autocomplete: 'off', value: valore, onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter') e.target.dispatchEvent(new Event('change')); },
    onchange: e => { const n = leggi(e.target.value); if (!buono(n)) { avviso(errore); e.target.value = valore; return; } scrivi(n); } }), id);
  const scelta = (id, titolo, voci, ora, scrivi) => riga(titolo, el('select.casella', { id, onchange: e => scrivi(e.target.value) }, voci.map(([valore, testo]) => el('option', { value: valore, testo, selected: valore === ora }))), id);
  const inchiostri = INCHIOSTRI.map(n => [n, n[0].toUpperCase() + n.slice(1)]), parte = u.partenza ? 'punto' : u.parte || 'origine';
  const tela = el('canvas.tex-tela', { id: 'tex-tela', role: 'img', 'aria-label': 'Anteprima di ' + v.titolo + ' alla scala del disegno' });
  setTimeout(texSchedaDipingi);
  return [
    el('div.lib-testa', {}, el('div', {}, el('strong', { testo: v.titolo }), el('small', { testo: v.def && v.def.descrizione ? v.def.descrizione : texModuloVoce(v)[0].toUpperCase() + texModuloVoce(v).slice(1) })),
      el('button.bq', { type: 'button', id: 'tex-preferito', 'aria-pressed': String(preferita), 'aria-label': preferita ? 'Togli dai preferiti' : 'Metti fra i preferiti', title: preferita ? 'Togli dai preferiti' : 'Metti fra i preferiti', onclick: () => texPreferito(v.chiave) }, icona('stella')),
      el('button.bq', { type: 'button', id: 'tex-altro', 'aria-label': 'Altre azioni', title: 'Altre azioni', 'aria-haspopup': 'menu', onclick: e => menuApri(e.currentTarget, contestoVoci('texture', { texture: v.chiave })) }, icona('punti')),
      el('button.bq', { type: 'button', id: 'tex-scheda-chiudi', 'aria-label': 'Chiudi la scheda', title: 'Chiudi la scheda', onclick: () => { TEX_STATO.scelta = ''; texSchedaAggiorna(); } }, icona('lib-giu'))),
    tela, el('p.lib-nota.tex-nota', { id: 'tex-nota', role: 'status' }),
    conMisura ? el('div.tex-misura', {}, segmenti('tex-misura', 'Misura della texture', [['vera', 'Misura vera'], ['carta', 'Sulla carta']], carta ? 'carta' : 'vera', valore => { texModo({ misura: valore }); texSchedaAggiorna(); }), info('texture-misura')) : null,
    el('div.tex-campi', {},
      v.nome === 'pieno' ? null : numero('tex-scala', v.genere === 'motivo' ? (carta ? 'Passo, mm' : 'Passo, m') : 'Scala', numeroTesto(v.genere === 'motivo' && !carta ? u.scala / 10 : u.scala), n => texModo({ scala: v.genere === 'motivo' && !carta ? n * 10 : n }), leggiNumero, n => n >= 0.0001, 'Serve un numero più grande di zero'),
      v.nome === 'pieno' ? null : numero('tex-angolo', 'Angolo', numeroTesto(u.angolo === undefined ? (v.genere === 'motivo' ? texCampi(v).angolo : 0) : u.angolo), n => texModo({ angolo: aNorma(n) }), leggiAngolo, Number.isFinite, 'Serve un angolo in gradi'),
      scelta('tex-parte', 'Parte da', [['origine', 'Origine'], ['angolo', 'Angolo area'], ['centro', 'Centro area'], ...(u.partenza ? [['punto', coppia(u.partenza)]] : []), ['scegli', 'Un punto...']], parte, valore => { if (valore === 'scegli') { texSchedaAggiorna(); return texScegliPunto(); } if (valore !== 'punto') { texModo({ parte: valore, partenza: undefined }); texSchedaAggiorna(); } }),
      scelta('tex-fondo', 'Fondo', [['nessuno', 'Nessuno'], ['tenue', 'Tenue'], ...inchiostri], u.fondo || 'nessuno', fondo => texModo({ fondo })),
      scelta('tex-colore', 'Colore', [['', 'Dal lucido'], ...inchiostri], u.colore || '', c => texModo({ colore: c || undefined })),
      scelta('tex-penna', 'Spessore', [['', 'Dal lucido'], ...PENNE.map(mm => [String(mm), misura(mm) + ' mm'])], u.penna ? String(u.penna) : '', p => texModo({ penna: p ? Number(p) : 0 }))),
    el('div.lib-azioni', {},
      el('button.btn' + (hatch || altri ? '' : '.principale'), { type: 'button', id: 'tex-riempi', testo: 'Riempi un\'area', title: 'Un clic dentro ogni area (TX)', onclick: texAvvia }),
      hatch ? el('button.btn.principale', { type: 'button', id: 'tex-ai-scelti', testo: hatch === 1 ? 'Al tratteggio scelto' : 'Ai ' + hatch + ' tratteggi scelti', onclick: () => texApplica('cambiatexture', { oggetti: texScelti().map(o => o.id), ...(u.colore ? {} : { colore: PROP_DA_LUCIDO }), ...(u.penna ? {} : { penna: 0 }) }) }) : null,
      altri > 0 ? el('button.btn' + (hatch ? '' : '.principale'), { type: 'button', id: 'tex-nel-contorno', testo: 'Nel contorno scelto', onclick: () => texApplica('texture', { oggetti: W.selezione.elenco().filter(id => docOggetto(W.doc, id).tipo !== 'tratteggio') }) }) : null)
  ].filter(Boolean);
}
const numeroTesto = n => String(Math.round(n * 1e4) / 1e4).replace('.', ',');
// il punto di partenza si dà con un clic: una richiesta sola, fuori dal comando. Lo riceve TX con l'opzione Partenza.
function texScegliPunto() { texAvvia(); W.sessione.riga('Partenza'); }
function texPreferito(chiave) {
  const p = texMiei().preferiti;
  texMieiCambia({ preferiti: p.includes(chiave) ? p.filter(k => k !== chiave) : [...p, chiave] });
  if (TEX_STATO.categoria === 'preferiti') texMenuAggiorna();
  texSchedaAggiorna();
}

// ---------- clic destro ----------
const texDato = d => texVoceDi(d.texture);
voceContesto({ dove: 'texture', id: 'riempi', titolo: 'Riempi un\'area', icona: 'texture', ordine: 110, quando: d => !!texDato(d), attiva: () => !ctxSpenta('texture'), fai: d => { texScegli(texDato(d), true); texAvvia(); } });
voceContesto({ dove: 'texture', id: 'ai-scelti', titolo: 'Ai tratteggi scelti', icona: 'cambiatexture', ordine: 120, quando: d => !!texDato(d) && texScelti().length > 0, attiva: () => !ctxSpenta('cambiatexture'), fai: d => { texScegli(texDato(d), true); texApplica('cambiatexture', { oggetti: texScelti().map(o => o.id) }); } });
voceContesto({ dove: 'texture', id: 'preferito', titolo: ({ texture }) => (texMiei().preferiti.includes(texture) ? 'Togli dai preferiti' : 'Metti fra i preferiti'), icona: 'stella', ordine: 210, fai: ({ texture }) => texPreferito(texture) });
voceContesto({ dove: 'texture', id: 'modifica', titolo: d => (Object.hasOwn(TEX_PRONTE, texDato(d).nome) && !texDato(d).nelDisegno ? 'Modifica una copia' : 'Modifica nell\'editor'), icona: 'editortexture', ordine: 310, quando: d => !!texDato(d) && !!texDato(d).def, fai: d => faiComando('editortexture', { texture: texDato(d).nome }, 'menu') });
voceContesto({ dove: 'texture', id: 'duplica', titolo: 'Duplica', icona: 'copia', ordine: 320, quando: d => !!texDato(d) && !!texDato(d).def, fai: d => faiComando('editortexture', { texture: texDato(d).nome, duplica: true }, 'menu') });
voceContesto({ dove: 'texture', id: 'tieni', titolo: d => (texDato(d).propria ? 'Aggiorna fra le personali' : 'Tieni fra le personali'), icona: 'texturepersonali', ordine: 330, quando: d => !!texDato(d) && texDato(d).nelDisegno && !Object.hasOwn(TEX_PRONTE, texDato(d).nome), fai: d => texPersonale({ azione: 'salva', texture: texDato(d).nome }) });
voceContesto({ dove: 'texture', id: 'togli', titolo: 'Togli dalle personali', icona: 'cestino', ordine: 340, quando: d => !!texDato(d) && texDato(d).propria, fai: d => texPersonale({ azione: 'togli', texture: texDato(d).nome }) });
voceContesto({ dove: 'texture', id: 'togli-disegno', titolo: 'Togli dal disegno', icona: 'cestino', ordine: 345, quando: d => !!texDato(d) && texDato(d).nelDisegno && !texUsate(W.doc.oggetti, Object.values(W.doc.blocchi)).includes(texDato(d).nome), attiva: () => !ctxSpenta('texturecrea'), fai: d => faiComando('texturecrea', { nome: texDato(d).nome, togli: true }, 'menu') });
voceContesto({ dove: 'texture', id: 'esporta', titolo: 'Esporta', icona: 'esporta', ordine: 410, quando: d => !!texDato(d) && !!texDato(d).def, sotto: d => [{ titolo: 'File di texture (.json)', fai: () => texPersonale({ azione: 'esporta', texture: texDato(d).nome }) }, { titolo: 'Motivo di AutoCAD (.pat)', spenta: texFamiglie(texDato(d).def).sciolti.length > 0, fai: () => texPersonale({ azione: 'esporta', texture: texDato(d).nome, formato: 'pat' }) }] });
// sul disegno, con dei tratteggi scelti
const texSelezione = ids => ids.map(id => docOggetto(W.doc, id)).filter(o => o && o.tipo === 'tratteggio');
// texMenuScelte(ids) -> le voci di un menu per cambiare texture: le preferite, le recenti, quelle del disegno, poi il menu intero
function texMenuScelte(ids) {
  const { preferiti, recenti } = texMiei(), ora = texSelezione(ids).map(o => texModi(W.doc, o).chiave), chiavi = [...new Set([...texTutte().filter(v => v.nelDisegno).map(v => v.chiave), ...preferiti, ...recenti, 'texture:PIASTRELLE-60X60', 'texture:PARQUET-SPINA', 'texture:CALCESTRUZZO', 'motivo:linee', 'motivo:pieno'])].slice(0, 14);
  return [...chiavi.map(texVoceDi).filter(Boolean).map(v => ({ titolo: v.titolo, segno: ora.length > 0 && ora.every(c => c === v.chiave), fai: () => { const e = faiComando('cambiatexture', { oggetti: ids, texture: v.chiave }, 'menu'); if (e.ok) texRecente(v.chiave); } })), { separatore: true }, { titolo: 'Tutte le texture', icona: 'texture', fai: () => { texApriChiudi(true); if (texSelezione(ids).length) texPrendi(texSelezione(ids)[0]); } }];
}
voceContesto({ dove: 'selezione', id: 'texture-cambia', titolo: 'Cambia texture', icona: 'cambiatexture', ordine: 41, quando: ({ ids }) => texSelezione(ids).length > 0, attiva: () => !ctxSpenta('cambiatexture'), sotto: ({ ids }) => texMenuScelte(ids) });
voceContesto({ dove: 'selezione', id: 'texture-prendi', titolo: 'Usa questa texture', icona: 'texture', ordine: 42, quando: ({ ids }) => texSelezione(ids).length === 1, fai: ({ ids }) => texPrendi(texSelezione(ids)[0]) });
voceContesto({ dove: 'selezione', id: 'texture-editor', titolo: 'Modifica la texture', icona: 'editortexture', ordine: 43, quando: ({ ids }) => texSelezione(ids).length === 1 && !!texDi(W.doc, texSelezione(ids)[0].texture), fai: ({ ids }) => faiComando('editortexture', { texture: texSelezione(ids)[0].texture }, 'menu') });
