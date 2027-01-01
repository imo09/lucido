// LIBRERIA A SCHERMO, le voci: miniature, riquadri (uno per famiglia, più le linee) e la scheda della voce scelta, con le
// varianti, il disegno a ogni scala, i preferiti. Il pannello che le tiene insieme sta in 67-libreria-pannello.js.
// Una voce si indica con la sua chiave: 'LAVABO' per un blocco, 'linea:siepe'. Le superfici stanno nel menu delle texture (67-texture-pannello.js).
// Preferiti e recenti stanno nelle preferenze: D.imp.libreria = { preferiti: [chiavi], recenti: [chiavi] }.

Object.assign(ICONE, { stella: 'M12 4l2.4 5.2l5.6.7l-4.1 3.9l1 5.6l-4.9-2.7l-4.9 2.7l1-5.6l-4.1-3.9l5.6-.7z', 'lib-giu': 'M6 9l6 6l6-6' });
libPersonaliLeggi();
// cambiata da qui, da un altro dispositivo, da una copia di sicurezza o da un'altra scheda
alla('libreria-cambiata', () => { LIB_ELENCO.chiave = ''; notizia('libreria'); });
addEventListener('storage', e => { if (e.key === LIB_CHIAVE) { libPersonaliLeggi(); notizia('libreria-cambiata'); } });
LIB_PAGINA.scarica = (nome, contenuto) => scarica(nome, contenuto);
LIB_PAGINA.scegli = () => {
  if (document.getElementById('scelta-libreria')) document.getElementById('scelta-libreria').remove();
  const scelta = el('input', { type: 'file', id: 'scelta-libreria', hidden: true, accept: '.json,application/json', onchange: async () => {
    scelta.remove();
    if (scelta.files[0]) libPersonale({ azione: 'importa', contenuto: await scelta.files[0].text() });
  } });
  document.body.append(scelta); scelta.click();
};
// libPersonale({ azione, blocco }): il comando, con l'esito in un avviso e il pannello rifatto
function libPersonale(argomenti) {
  const esito = faiComando('libreriapersonale', argomenti, 'pannello');
  if (esito.ok && argomenti.azione !== 'importa' || argomenti.contenuto) avviso(esito.ok ? esito.messaggio : esito.errore, { durata: 6 });
  LIB_ELENCO.chiave = ''; notizia('libreria');
}

// ---------- categorie ----------
const LIB_BREVI = { sanitari: 'Sanitari', cucina: 'Cucina', arredi: 'Arredi', elettrico: 'Elettrico', idrico: 'Idrico', verde: 'Verde', mezzi: 'Sosta', strade: 'Strade', urbano: 'Urbano', esterni: 'Esterni', territorio: 'Territorio', simboli: 'Simboli', personali: 'Personali', disegno: 'Disegno', serramenti: 'Serramenti', persone: 'Persone', pubblici: 'Pubblici', sport: 'Sport', accessibilita: 'Accessibile', antincendio: 'Antincendio', scale: 'Scale', ambienti: 'Ambienti', stratigrafie: 'Strati', nodi: 'Nodi' };
// I reparti: le categorie sono troppe per stare tutte insieme. Si sceglie il reparto, e sotto compaiono le sue categorie.
const LIB_REPARTI = [['interni', 'Interni', ['sanitari', 'cucina', 'arredi', 'serramenti', 'persone', 'accessibilita', 'pubblici', 'ambienti']], ['impianti', 'Impianti', ['elettrico', 'idrico', 'antincendio']],
  ['esterni', 'Esterni', ['verde', 'mezzi', 'strade', 'urbano', 'sport', 'esterni', 'territorio']], ['costruzione', 'Costruzione', ['stratigrafie', 'nodi', 'scale', 'regole']], ['tuoi', 'Altro', ['simboli', 'disegno', 'personali', 'preferiti', 'recenti']]];
const libReparto = categoria => (LIB_REPARTI.find(r => r[2].includes(categoria)) || LIB_REPARTI[0])[0];
// libCategorie() -> [[id, titolo, titolo breve]]: quelle della libreria, poi le scorciatoie di chi disegna
const libCategorie = () => [...LIB_CATEGORIE.map(([id, titolo]) => [id, titolo, LIB_BREVI[id] || titolo]), ['regole', 'Regole e misure', 'Regole'], ['preferiti', 'I tuoi preferiti', 'Preferiti'], ['recenti', 'Usati di recente', 'Recenti']];
const libMiei = () => { const m = D.imp.libreria && typeof D.imp.libreria === 'object' ? D.imp.libreria : {}; return { preferiti: Array.isArray(m.preferiti) ? m.preferiti : [], recenti: Array.isArray(m.recenti) ? m.recenti : [] }; };
function libMieiCambia(campi) { D.imp.libreria = { ...libMiei(), ...campi }; salva(); }

// ---------- voci ----------
// Di ogni famiglia il riquadro mostra una variante, la più comune; le altre si aprono nella scheda.
const LIB_CAPI = { lavabo: 'LAVABO', vasca: 'VASCA-170X70', 'base-cucina': 'BASE-60', letto: 'LETTO-MATRIMONIALE', tavolo: 'TAVOLO-4-POSTI', divano: 'DIVANO-3-POSTI', radiatore: 'RADIATORE-80', albero: 'ALBERO-6', automobile: 'AUTO', 'mezzo-pesante': 'AUTOBUS', rotatoria: 'ROTATORIA-24', cancello: 'CANCELLO-CARRAIO-4' };
const libLineaDiProva = scala => [[0, 0], [14, 1.5], [24, 10]].map(p => [p[0] * scala / 1000, p[1] * scala / 1000]);
// una voce: { chiave, nome, titolo, sotto, categoria, famiglia, simbolo, prim(scala), avvia() }
function libVoceBlocco(v) {
  const misure = v.simbolo ? 'simbolo' : v.misure ? misura(v.misure[0]) + ' x ' + misura(v.misure[1]) + ' m' : '';
  return { ...v, chiave: v.nome, sotto: misure, prim: scala => { const b = libDi(W.doc, v.nome); return b ? TIPI.inserimento.primitive({ tipo: 'inserimento', blocco: v.nome, pos: b.base || [0, 0], angolo: 0, scala: 1 }, { ...W.doc, scala, ...(b.texture ? { texture: b.texture } : {}) }) : []; }, avvia: () => libInserisci(v.nome) };
}
const libVociSegni = () => [
  ...Object.entries(LIB_LINEE).map(([id, l]) => ({ chiave: 'linea:' + id, nome: id, titolo: l.titolo, sotto: 'linea', categoria: l.categoria, famiglia: null, vista: 'pianta',
    prim: scala => libTracciatoPrimitive({ segno: id, punti: libLineaDiProva(scala), larghezza: l.larghezza || undefined, morbida: !!l.morbida, ...(l.quota ? { quota: 100 } : {}) }, scala), avvia: () => libAvvia('tracciato', id) }))];
// una regola: non si inserisce, si legge nella scheda
const libVociRegole = () => LIB_REGOLE.map(libRegola).map(r => ({ ...r, regola: true, sotto: r.descrizione, prim: () => [], avvia() {} }));
// l'elenco intero si rifà solo quando cambiano i blocchi del disegno o quelli personali
const LIB_ELENCO = { chiave: '', voci: [] };
function libTutte() {
  const chiave = Object.keys(W.doc.blocchi).join('|') + '#' + Object.keys(LIB_PERSONALI.blocchi).join('|') + '#' + W.doc.id;
  if (LIB_ELENCO.chiave !== chiave) Object.assign(LIB_ELENCO, { chiave, voci: [...libElenco(W.doc).map(libVoceBlocco), ...libVociSegni(), ...libVociRegole()] });
  return LIB_ELENCO.voci;
}
const libVoceDi = chiave => libTutte().find(v => v.chiave === chiave);
const libFratelli = v => v.famiglia ? libTutte().filter(x => x.famiglia === v.famiglia) : [v];

// libInserisci('LAVABO'): avvia il comando Inserisci con quel blocco; il punto si dà poi con un clic sul disegno
function libInserisci(nome) { libAvvia('inserisci', nome); }
function libAvvia(comando, risposta) { if (avviaComando(comando, 'pannello')) W.sessione.riga(risposta); }
// libPreferito('LAVABO'): la mette fra i preferiti, o la toglie se c'è già
function libPreferito(chiave) {
  const p = libMiei().preferiti;
  libMieiCambia({ preferiti: p.includes(chiave) ? p.filter(k => k !== chiave) : [...p, chiave] });
  if (LIB_STATO.categoria === 'preferiti') libAggiornaVoci();
  libAggiornaScheda();
}
// libScegli(voce): la mostra nella scheda, la segna fra le recenti e avvia il suo comando
function libScegli(v) {
  LIB_STATO.scelta = v.chiave;
  libMieiCambia({ recenti: [v.chiave, ...libMiei().recenti.filter(k => k !== v.chiave)].slice(0, 12) });
  libAggiornaScheda();
  v.avvia();
}
function libAggiornaScheda() {
  const posto = document.getElementById('lib-scheda');
  if (posto && W) posto.replaceChildren(...libScheda());
  const scelta = LIB_STATO.scelta && libVoceDi(LIB_STATO.scelta), stessa = scelta ? libFratelli(scelta).map(v => v.chiave) : [];
  for (const b of document.querySelectorAll('.lib-voce')) b.setAttribute('aria-pressed', String(stessa.includes(b.dataset.blocco)));
}

// ---------- miniature ----------
// libMiniatura(primitive) -> il disegno in piccolo, nel colore del testo che ha accanto; null se non c'è nulla da disegnare
function libMiniatura(prim) {
  const SVG = 'http://www.w3.org/2000/svg', nodo = (nome, attributi) => { const n = document.createElementNS(SVG, nome); for (const [k, v] of Object.entries(attributi)) n.setAttribute(k, v); return n; };
  const rq = prim.reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto());
  if (rqEVuoto(rq)) return null;
  const lato = Math.max(rq.x2 - rq.x1, rq.y2 - rq.y1, 1e-6), k = 100 / lato, n = v => +v.toFixed(2), X = p => n((p[0] - rq.x1) * k), Y = p => n((rq.y2 - p[1]) * k);
  const svg = nodo('svg', { class: 'lib-mini', viewBox: [-5, -5, (rq.x2 - rq.x1) * k + 10, (rq.y2 - rq.y1) * k + 10].map(n).join(' '), 'aria-hidden': 'true' });
  const tratto = scelte => scelte.map(x => primSpezzata(x).map((p, i) => (i ? 'L' : 'M') + X(p) + ' ' + Y(p)).join('') + (x.chiusa ? 'Z' : '')).join(''), segni = prim.filter(x => x.p !== 'testo');
  for (const [classe, scelte] of [['lib-piena', segni.filter(x => x.riempi === 'pieno')], ['lib-tenue', segni.filter(x => x.riempi === 'campitura')], ['lib-tratti', segni.filter(x => !x.riempi && x.tipoLinea && x.tipoLinea !== 'continua' && x.tipoLinea !== 'nessuna')], ['', segni.filter(x => !(x.riempi && x.tipoLinea === 'nessuna') && (!x.tipoLinea || x.tipoLinea === 'continua') && x.riempi !== 'campitura')]])
    if (scelte.length) svg.append(nodo('path', { ...(classe ? { class: classe } : {}), d: tratto(scelte), 'vector-effect': 'non-scaling-stroke' }));
  for (const x of prim.filter(x => x.p === 'testo')) { const t = nodo('text', { x: X(x.pos), y: Y(x.pos), 'font-size': n(x.h * k / 0.72), 'text-anchor': x.all === 'centro' ? 'middle' : x.all === 'dx' ? 'end' : 'start', ...(x.angolo ? { transform: `rotate(${-n(x.angolo)} ${X(x.pos)} ${Y(x.pos)})` } : {}) }); t.textContent = x.testo; svg.append(t); }
  return svg;
}
// di nodi e stratigrafie si vedono i contorni, senza le campiture; il resto è a 1:100; ciò che a 1:100 non si vede bene (strade, ferrovie) si mostra a una scala più lontana
const LIB_MINI_SCALA = { linea: 500 };
const libFine = v => !!v.scale && v.scale[0] === 1, libSegniMini = (v, scala) => (libFine(v) ? v.prim(scala).filter(x => x.penna !== 0.05) : v.prim(scala));
const libMini = v => libMiniatura(libSegniMini(v, libFine(v) ? 50 : LIB_MINI_SCALA[v.chiave.split(':')[0]] || 100)) || el('span.lib-niente');

// ---------- riquadri ----------
function libRiquadro(v, insieme) {
  const fratelli = insieme ? libFratelli(v) : [v], altre = fratelli.length - 1, titolo = altre ? LIB_FAMIGLIE[v.famiglia] || v.titolo : v.titolo, nome = v.titolo + (v.sotto ? ', ' + v.sotto : '');
  const scelta = LIB_STATO.scelta && fratelli.some(x => x.chiave === LIB_STATO.scelta);
  return el('button.lib-voce', { type: 'button', id: 'lib-voce-' + v.chiave.replace(':', '-'), 'data-blocco': v.chiave, 'aria-pressed': String(!!scelta), 'aria-label': (v.chiave.includes(':') ? 'Disegna ' : 'Inserisci ') + nome + (altre ? '. Altre varianti: ' + altre : ''),
    title: nome + ' (' + v.nome + ')', onclick: () => libScegli(v) }, libMini(v), el('span', { testo: titolo }), altre ? el('b.lib-quante', { 'aria-hidden': 'true', testo: String(fratelli.length) }) : null);
}
// Le categorie lunghe si sfogliano a parti, in una seconda fila: i nodi secondo la prima parola del nome, le stratigrafie secondo il genere.
const LIB_PARTI_NODI = [['Terra', 'TERRA FONDAZIONE PLATEA DRENAGGIO SCAVO SOTTOMURAZIONE SOSTEGNO BOCCA CANTINA UMIDITA'], ['Muri', 'ANGOLO INNESTO PILASTRO MURO TESTA BLOCCHI VETROMATTONE PARAMENTO PIETRA VENTILATA PANNELLI DOGHE SCURETTO PARETE GIUNTO-MALTA BASE SPIGOLO'],
  ['Solai', 'SOLAIO BALCONE PAVIMENTO CONTROSOFFITTO PASSAGGIO BATTISCOPA CALPESTIO SOFFITTO SOPRAELEVATO INTERPIANO GRADINO CORRIMANO'], ['Aperture', 'DAVANZALE ARCHITRAVE SPALLA CASSONETTO PERSIANA PENSILINA LAMELLE SOGLIA PORTA FINESTRA FACCIATA GUARNIZIONE FRANGISOLE VETRO MOSTRINA TESTA-VETRINA'],
  ['Tetti', 'PARAPETTO TETTO SCARICO GRONDA COLMO BORDO-LATERALE CANNA LUCERNARIO SCOSSALINA LAMIERA'], ['Giunti e tenuta', 'GIUNTO SIGILLO NASTRO CONTROLLO TENUTA ISOLANTE MONTANTI TAGLIO'],
  ['Strutture', 'TRAVE LEGNO CAPANNONE ANCORAGGI GIUNTO-PUNTONE GIUNTO-MONACO GIUNTO-COLMO GIUNTO-ARCARECCIO'], ['Fuoco', 'FUOCO'], ['Impianti', 'TUBI ACUSTICA VENTILAZIONE PARETE-SCARICHI'], ['Esterni', 'PALO PERGOLA GRADINI BORDO CUNETTA CISTERNA ALBERO PISCINA COPERTINE MURO-GIARDINO']];
function libParte(v) {
  if (v.tipologia) return TPL_DI[TPL_PRONTE[v.tipologia][1]][0];
  if (v.categoria !== 'nodi') return '';
  const nome = v.nome.replace(/^NODO-/, '') + '-', lunga = (voce) => (nome.startsWith(voce + '-') ? voce.length : 0);
  const [parte, quanto] = LIB_PARTI_NODI.map(([p, voci]) => [p, Math.max(...voci.split(' ').map(lunga))]).reduce((a, b) => (b[1] > a[1] ? b : a));   // vince la parola più precisa
  return quanto ? parte : 'Altri';
}
function libFilaParti(voci) {
  const ci = new Set(voci.map(libParte)), parti = [...new Set([...Object.values(TPL_DI), ...LIB_PARTI_NODI].map(d => d[0])), 'Altri'].filter(p => ci.has(p));
  if (parti.length < 2) return null;
  if (!parti.includes(LIB_STATO.parte)) LIB_STATO.parte = '';
  return filaCorta({ id: 'lib-parti', etichetta: 'Parti', pulsanti: ['', ...parti].map(p => el('button.lib-cat', { type: 'button', 'data-parte': p, 'aria-pressed': String(p === LIB_STATO.parte), testo: p || 'Tutti', onclick: () => { Object.assign(LIB_STATO, { parte: p, quante: LIB_PAGINE }); libAggiornaVoci(); } })) });
}
// una regola è una riga di testo: titolo e valore, con la fonte nella scheda
const libRigaRegola = r => el('button.lib-regola', { type: 'button', 'data-regola': r.nome, 'aria-pressed': String(LIB_STATO.scelta === r.chiave), onclick: () => { LIB_STATO.scelta = r.chiave; libAggiornaScheda(); } }, el('span', { testo: r.titolo }), el('small', { testo: r.descrizione }));
// sfogliando se ne vede un tema per volta, scelto in una fila corta; cercando si vedono tutti i temi trovati
function libVociRegoleVista(regole) {
  const temi = [...new Set(regole.map(r => r.tema))].sort((a, b) => a.localeCompare(b, 'it'));
  if (libSfoglia() && LIB_STATO.categoria === 'regole') {
    const tema = temi.includes(LIB_STATO.tema) ? LIB_STATO.tema : temi[0];
    return [filaCorta({ id: 'lib-temi', etichetta: 'Temi', pulsanti: temi.map(t => el('button.lib-cat', { type: 'button', 'data-tema': t, 'aria-pressed': String(t === tema), testo: t[0].toUpperCase() + t.slice(1), onclick: () => { LIB_STATO.tema = t; libAggiornaVoci(); } })) }),
      ...regole.filter(r => r.tema === tema).map(libRigaRegola)];
  }
  return temi.flatMap(t => [el('h3.lib-tema', { testo: t[0].toUpperCase() + t.slice(1) }), ...regole.filter(r => r.tema === t).map(libRigaRegola)]);
}
function libVoci() {
  const cerca = LIB_STATO.cerca.trim(), tutte = libTutte(), miei = libMiei(), scelta = LIB_STATO.categoria, viste = new Set(), filtri = libFiltriAttivi();
  let voci, insieme = false;
  if (cerca || filtri) voci = libFiltra(tutte, { ...LIB_STATO.filtri, cerca });
  else if (scelta === 'preferiti' || scelta === 'recenti') voci = miei[scelta].map(libVoceDi).filter(Boolean);
  else {
    insieme = true;
    voci = tutte.filter(v => v.categoria === scelta).flatMap(v => { if (!v.famiglia) return [v]; if (viste.has(v.famiglia)) return []; viste.add(v.famiglia); const f = libFratelli(v); return [f.find(x => x.nome === LIB_CAPI[v.famiglia]) || f[0]]; });
  }
  const fila = insieme ? libFilaParti(voci) : null, disegni = voci.filter(v => !v.regola && (!fila || !LIB_STATO.parte || libParte(v) === LIB_STATO.parte));
  const vuoto = cerca || filtri ? 'Nessuna voce con questo nome o con questi filtri' : { preferiti: 'Nessun preferito. Scegli una voce e tocca la stella', recenti: 'Qui compaiono le voci che usi', personali: 'Nessun blocco personale. Salva un blocco del disegno, oppure importa una libreria' }[scelta] || 'Nessun blocco salvato in questo disegno';
  return [...(scelta === 'personali' && !cerca ? [el('div.lib-azioni', {}, el('button.btn', { type: 'button', id: 'lib-importa', testo: 'Importa', onclick: () => libPersonale({ azione: 'importa' }) }), el('button.btn', { type: 'button', id: 'lib-esporta', disabled: !Object.keys(LIB_PERSONALI.blocchi).length, testo: 'Esporta', onclick: () => libPersonale({ azione: 'esporta' }) }))] : []),
    ...(cerca || filtri ? [el('p.lib-conto', { role: 'status', testo: conta(voci.length, 'voce', 'voci') + ' in tutta la libreria' })] : []),
    ...(voci.length ? [fila, disegni.length ? el('div.lib-griglia', { id: 'lib-griglia' }, disegni.slice(0, LIB_STATO.quante).map(v => libRiquadro(v, insieme))) : null,
      disegni.length > LIB_STATO.quante ? el('div.lib-azioni', {}, el('button.btn', { type: 'button', id: 'lib-altre', testo: 'Mostra altre ' + Math.min(LIB_PAGINE, disegni.length - LIB_STATO.quante), onclick: () => { LIB_STATO.quante += LIB_PAGINE; libAggiornaVoci(true); } })) : null, ...libVociRegoleVista(voci.filter(v => v.regola))] : [el('p.pannello-nota', { id: 'lib-vuoto', testo: vuoto })])].filter(Boolean);
}

// ---------- scheda della voce scelta ----------
const libChiudiScheda = () => el('button.bq', { type: 'button', id: 'lib-scheda-chiudi', 'aria-label': 'Chiudi la scheda', title: 'Chiudi la scheda', onclick: () => { LIB_STATO.scelta = ''; libAggiornaScheda(); } }, icona('lib-giu'));
// da dove viene una voce, e se le sue misure sono da verificare
const libRigheFonte = v => [el('p.lib-nota.lib-fonte', { testo: 'Fonte: ' + ((v.fonte || [{ testo: 'propria' }]).some(f => f.testo === 'disegno') ? 'questo disegno' : libFonteTesto((v.fonte || [{ testo: 'propria' }]).map(f => [f.testo, f.pagina]))) + (v.categoria === 'nodi' ? '. Schema adattato, ridisegnato con segni e stratigrafie propri' : '') }),
  v.nota ? el('p.lib-nota', { testo: v.nota[0].toUpperCase() + v.nota.slice(1) }) : null, v.stato ? el('p.lib-nota.lib-verificare', { testo: 'Da verificare con la norma in uso' }) : null].filter(Boolean);
const libSchedaRegola = r => [el('div.lib-testa', {}, el('div', {}, el('strong', { testo: r.titolo }), el('small', { testo: r.tema[0].toUpperCase() + r.tema.slice(1) })), libChiudiScheda()), el('p.lib-nota.lib-valore', { testo: r.descrizione }), ...libRigheFonte(r)];
// gli strati di una stratigrafia, o i menu con cui si scelgono quelli di un nodo
function libSchedaStrati(v) {
  if (v.tipologia) { const t = tplPronta(v.tipologia); return [el('ol.lib-strati', {}, t.strati.map(s => el('li', { testo: detStratoTesto(s) }))), el('p.lib-nota', { testo: 'In tutto ' + misura(tplSpessore(t) * 100) + ' cm. Spessori indicativi' })]; }
  return v.ruoli && nosDellaVoce(v) ? nosSchedaRuoli(v) : [];
}
// ---------- la scheda di un nodo: un menu per ruolo (37-nodi.js) ----------
Object.assign(ICONE, { nodo: 'M4 4v16M9 4v6h11M9 20v-6h11' });
voceMenu({ menu: 'Inserisci', comando: 'nodo', dentro: 'gestione-blocchi', ordine: 220.5 });
const NOS_SCHEDA = { chiave: '', ruoli: {}, tipologie: null, disegni: new Map() };   // la voce aperta, gli strati scelti nei menu, i nodi già disegnati
const nosDellaVoce = v => (v && v.ruoli && nosNodo(libDi(W.doc, v.nome)) ? libDi(W.doc, v.nome) : null);
// nosVoceScelta(voce) -> la stessa, ma se è un nodo con altri strati scelti le sue miniature sono quelle del nodo rifatto
function nosVoceScelta(v) {
  const b = nosDellaVoce(v), S = NOS_SCHEDA;
  if (!b) return v;
  if (S.chiave !== v.chiave + W.doc.id) Object.assign(S, { chiave: v.chiave + W.doc.id, ruoli: { ...b.ruoli } });
  if (S.tipologie !== W.doc.tipologie) { S.tipologie = W.doc.tipologie; S.disegni.clear(); }
  if (nosStessi(b.ruoli, S.ruoli)) return v;
  try {
    const chiave = nosNodo(b) + JSON.stringify(S.ruoli);
    if (!S.disegni.has(chiave)) S.disegni.set(chiave, nosBlocco(W.doc, nosNodo(b), S.ruoli, b));
    const n = S.disegni.get(chiave);
    return { ...v, sotto: n.misure.map(x => misura(x)).join(' x ') + ' m', prim: scala => TIPI.inserimento.primitive({ tipo: 'inserimento', blocco: 'nodo', pos: [0, 0], angolo: 0, scala: 1 }, { ...W.doc, scala, blocchi: { nodo: n }, texture: n.texture }) };
  } catch (e) { if (!e.utente) throw e; S.ruoli = { ...b.ruoli }; return v; }   // la tipologia scelta non c'è più, o non va più bene
}
const nosRuoliTesto = ruoli => Object.entries(ruoli).map(([r, id]) => r + ' ' + id).join('; ');
function nosSchedaRuoli(v) {
  const b = nosDellaVoce(v), nodo = nosNodo(b), voce = nosVoce(nodo), S = NOS_SCHEDA, scelti = nosScelti(W.doc, W.selezione.elenco()).filter(x => x.nodo === nodo && !nosStessi(x.b.ruoli, S.ruoli));
  const opzione = (id, testo, r) => el('option', { value: id, selected: S.ruoli[r] === id, testo });
  return [el('div.lib-filtri', { id: 'lib-ruoli', role: 'group', 'aria-label': 'Strati del nodo' }, Object.keys(voce[8].ruoli).map(r => {
    const { disegno, libreria } = nosScelte(W.doc, voce, r), sua = nosTipologia(W.doc, S.ruoli[r], b), fuori = ![...disegno.map(t => t.id), ...libreria].includes(S.ruoli[r]);
    return el('label', {}, el('span', { testo: r[0].toUpperCase() + r.slice(1) }), el('select', { id: 'lib-ruolo-' + r, title: sua ? nosTitolo(sua) : '', onkeydown: e => e.stopPropagation(), onchange: e => nosScegliRuolo(v, r, e.target.value) },
      fuori && sua ? opzione(S.ruoli[r], nosTitolo(sua), r) : null, disegno.length ? el('optgroup', { label: 'In questo disegno' }, disegno.map(t => opzione(t.id, nosTitolo(t), r))) : null, el('optgroup', { label: 'Libreria' }, libreria.map(id => opzione(id, TPL_PRONTE[id][0], r)))));
  })), scelti.length ? el('div.lib-azioni', {}, el('button.btn', { type: 'button', id: 'lib-nodo-cambia', testo: 'Strati ai nodi selezionati', onclick: () => { faiComando('nodo', { azione: 'cambia', oggetti: scelti.flatMap(x => x.ids), ruoli: nosRuoliTesto(S.ruoli) }, 'pannello'); libAggiornaScheda(); } })) : null].filter(Boolean);
}
// scelto un altro strato: la scheda si rifà, e il comando riparte con il nodo nuovo, pronto da posare
function nosScegliRuolo(v, ruolo, id) {
  const b = nosDellaVoce(v), S = NOS_SCHEDA;
  S.ruoli = { ...S.ruoli, [ruolo]: id };
  if (nosStessi(b.ruoli, S.ruoli)) libInserisci(v.nome);
  else if (avviaComando('nodo', 'pannello')) for (const riga of [v.nome, ...Object.keys(b.ruoli).map(r => (nosTipologia(W.doc, S.ruoli[r], b) || {}).codice || S.ruoli[r])]) W.sessione.riga(riga);
  libAggiornaScheda(); document.getElementById('lib-ruolo-' + ruolo).focus();
}
alla('documento', () => { if (NOS_SCHEDA.tipologie !== W.doc.tipologie && document.getElementById('lib-ruoli')) libAggiornaScheda(); });
function libScheda() {
  const v = nosVoceScelta(LIB_STATO.scelta && libVoceDi(LIB_STATO.scelta));
  if (!v) return [];
  if (v.regola) return libSchedaRegola(v);
  const preferita = libMiei().preferiti.includes(v.chiave), fratelli = libFratelli(v), blocco = v.chiave.includes(':') ? null : libDi(W.doc, v.nome), adesso = (libFine(v) ? libLivelloFine : libLivello)(W.doc.scala);
  const scelti = blocco ? W.selezione.elenco().map(id => docOggetto(W.doc, id)).filter(o => o && o.tipo === 'inserimento' && o.blocco !== v.nome && !(nosNodo(blocco) && nosNodo(libDi(W.doc, o.blocco)) === nosNodo(blocco))).length : 0;   // per gli altri nodi uguali c'è "Strati ai nodi selezionati"
  return [
    el('div.lib-testa', {}, el('div', {}, el('strong', { testo: v.titolo }), v.sotto ? el('small', { testo: v.sotto }) : null),
      el('button.bq', { type: 'button', id: 'lib-preferito', 'aria-pressed': String(preferita), 'aria-label': preferita ? 'Togli dai preferiti' : 'Metti fra i preferiti', title: preferita ? 'Togli dai preferiti' : 'Metti fra i preferiti',
        onclick: () => { libPreferito(v.chiave); document.getElementById('lib-preferito').focus(); } }, icona('stella')),
      libChiudiScheda()),
    fratelli.length > 1 ? filaCorta({ id: 'lib-varianti', classe: 'lib-varianti', etichetta: 'Varianti', pulsanti: fratelli.map(x => el('button.lib-cat', { type: 'button', id: 'lib-variante-' + x.nome, 'aria-pressed': String(x.chiave === v.chiave), title: x.titolo + (x.sotto ? ', ' + x.sotto : ''), testo: libVarianteTesto(x), onclick: () => libScegli(x) })) }) : null,
    v.simbolo && (!v.finoA || v.finoA.misura === 0) ? el('p.lib-nota', { testo: 'Ha la stessa misura sulla carta a ogni scala' + (v.finoA && v.finoA.segno < 5000 ? ', fino a 1:' + v.finoA.segno : '') })
      : el('div.lib-scale', { role: 'group', 'aria-label': 'Come si disegna a ogni scala' }, (libFine(v) ? DET_LIVELLI.filter(l => l > 2) : LIB_LIVELLI).map(l => { const disegno = libMiniatura(libSegniMini(v, l)); return el('div.lib-scala', { 'data-scala': l, 'aria-current': l === adesso ? 'true' : false, title: disegno ? 'In scala 1:' + l : 'In scala 1:' + l + ' non si disegna' }, disegno || el('span.lib-niente', { testo: 'no' }), el('small', { testo: '1:' + l })); })),
    ...libSchedaStrati(v), ...libRigheFonte(v),
    el('div.lib-azioni', {},
      v.tipologia && TPL_IN_PIEDI.includes(TPL_PRONTE[v.tipologia][1]) ? el('button.btn', { type: 'button', id: 'lib-muro', testo: 'Disegna muri così', onclick: () => { tplScegli(W.doc, v.tipologia); avviaComando('muro', 'pannello'); } }) : null,
      v.tipologia && !(tplCerca(W.doc, v.tipologia) || {}).del ? el('button.btn', { type: 'button', id: 'lib-nel-disegno', testo: 'Porta nel disegno', title: 'La copia fra le tipologie del disegno: lì si modifica, e i nodi che la usano la seguono', onclick: () => { const e = faiComando('tipologia', { azione: 'nuova', tipologia: v.tipologia }, 'pannello'); if (e.ok) avviso(e.messaggio, { durata: 5 }); libAggiornaScheda(); } }) : null,
      scelti ? el('button.btn', { type: 'button', id: 'lib-sostituisci', testo: 'Al posto dei selezionati', onclick: () => { if (nosNodo(blocco) && !nosStessi(blocco.ruoli, NOS_SCHEDA.ruoli)) faiComando('nodo', { azione: 'cambia', oggetti: W.selezione.elenco(), nodo: v.nome, ruoli: nosRuoliTesto(NOS_SCHEDA.ruoli) }, 'pannello'); else faiComando('sostituisciblocco', { oggetti: W.selezione.elenco(), blocco: v.nome }, 'pannello'); libAggiornaScheda(); } }) : null,
      blocco && v.categoria === 'disegno' ? el('button.btn', { type: 'button', id: 'lib-salva', testo: 'Tieni fra i personali', onclick: () => libPersonale({ azione: 'salva', blocco: v.nome }) }) : null,
      blocco && v.categoria === 'personali' ? el('button.btn', { type: 'button', id: 'lib-togli', testo: 'Togli dai personali', onclick: () => { LIB_STATO.scelta = ''; libPersonale({ azione: 'togli', blocco: v.nome }); } }) : null)
  ].filter(Boolean);
}
// il testo breve di una variante: la misura che la distingue, o il tipo
function libVarianteTesto(v) {
  const c = v.variante || {}, num = x => typeof x === 'number' ? misura(x) : String(x);
  if (c.tipo) return c.tipo + (c.angolo ? ' ' + c.angolo : c.luce ? ' ' + misura(c.luce) : '');
  if (c.larghezza && c.profondita) return misura(Math.min(c.larghezza, c.profondita)) + ' x ' + misura(Math.max(c.larghezza, c.profondita));
  if (c.posti) return (c.forma ? c.forma + ' ' : '') + c.posti;
  if (c.ante) return c.ante + (typeof c.ante === 'number' ? ' ante' : '');
  return [c.forma, ...['larghezza', 'profondita', 'chioma', 'lunghezza', 'diametro'].map(k => c[k])].filter(x => x !== undefined).map(num).join(' ') || (c.bracci ? (c.bracci === 1 ? 'un braccio' : 'due bracci') : c.verso) || (c.sport && LIB_CAMPI[c.sport] ? LIB_CAMPI[c.sport].titolo.replace(/^Campo da /, '') : v.titolo);
}
alla('selezione', () => { if (LIB_STATO.scelta && !LIB_STATO.scelta.includes(':')) libAggiornaScheda(); });
// la scala segnata nella scheda è quella del disegno
alla('documento', () => { const adesso = document.querySelector('.lib-scala[aria-current]'); if (adesso && Number(adesso.dataset.scala) !== libLivello(W.doc.scala)) libAggiornaScheda(); });
