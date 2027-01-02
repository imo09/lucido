// GUIDA, LA PARTE SENZA PAGINA (modulo 4): capitoli e indice, ricerca, scheda di un comando, tabella delle scorciatoie.
// Non tocca la pagina: si prova con node (prove/guida.test.mjs). La schermata sta in 66-guida.js.
//
// La Guida è fatta di capitoli; ogni capitolo raccoglie voci. Le voci sono quelle di guidaVoci() (40-aiuto.js): le voci scritte
// di AIUTO e una per ogni comando del registro. Nessuna voce resta fuori: gdIndice() le distribuisce tutte, una volta sola.
//
// Come un modulo aggiunge qualcosa alla Guida, dal proprio file:
//   1. una voce: Object.assign(AIUTO, { chiave: { titolo, breve, come, ... } }) dal suo file di aiuto (contratti, F3). Basta questo:
//      la voce finisce da sola nel capitolo giusto se la chiave comincia come una delle "parole" del capitolo (per esempio
//      "ass" per l'assistente, "sotto" e "rif" per i sottofondi, "lib" e "edil" per la libreria, "dxf" "dwg" "stampa" per i file);
//      se non ne riconosce nessuna va nel capitolo "Altri argomenti".
//   2. per scegliere capitolo e posto: gdVoce('chiave', 'assistente', 20)
//   3. un capitolo nuovo: gdCapitolo({ id: 'computi', titolo: 'Computi', intro: '...', ordine: 125, voci: ['computi'], parole: ['comp'] })
//   4. un comando: nulla. Chi registra un comando lo ritrova nel capitolo Comandi, nel catalogo e nei suggerimenti.
//   5. un tasto o un gesto che non passa da scorciatoia() (54-registri.js): scorcGesto({ tasti: 'Doppio clic', titolo: '...', gruppo: 'mouse' })
// gdCapitolo, gdVoce e scorcGesto sono funzioni dichiarate: nella pagina si possono chiamare da qualsiasi file, anche da uno
// che viene prima di questo. Nelle prove senza browser i file si leggono uno alla volta: lì chi viene prima (da 42 a 44)
// le chiama solo se ci sono (typeof gdVoce === 'function') oppure dal suo file di schermo.

// Il registro sta sulla funzione stessa: così esiste già alla prima chiamata, da qualunque file arrivi.
function gdRegistro() { return gdRegistro.dati || (gdRegistro.dati = { capitoli: {}, voci: {}, gesti: [] }); }

// gdCapitolo({ id, titolo, intro, ordine, voci, parole, genera }): registra o completa un capitolo.
//   voci     chiavi di guidaVoci() nell'ordine in cui compaiono
//   parole   inizi di chiave: una voce non assegnata che comincia così finisce qui
//   genera   'comandi' | 'scorciatoie' | 'stati': la parte del capitolo che la schermata costruisce dai registri
function gdCapitolo(def) {
  const r = gdRegistro(), prima = r.capitoli[def.id] || { ordine: 100, intro: '', voci: [], parole: [], genera: null };
  return r.capitoli[def.id] = { ...prima, ...def, voci: [...prima.voci, ...(def.voci || [])], parole: [...prima.parole, ...(def.parole || [])] };
}
// gdVoce('chiave', 'capitolo', ordine): mette una voce in un capitolo, in un posto preciso (ordine basso = prima; predefinito 100)
function gdVoce(chiave, capitolo, ordine = 100) { gdRegistro().voci[chiave] = { capitolo, ordine }; }

gdCapitolo({ id: 'primi', titolo: 'Primi passi', ordine: 10, intro: 'Che cos\'è l\'app, come si comincia e dove stanno i disegni.',
  voci: ['gd-primi-passi', 'gd-primo-disegno', 'disegni'] });
gdCapitolo({ id: 'area', titolo: 'Area di lavoro', ordine: 20, intro: 'Ogni zona dello schermo, da sinistra a destra e dall\'alto in basso.',
  voci: ['gd-area', 'gd-area-barra', 'gd-area-tavolozza', 'gd-area-disegno', 'gd-area-linguette', 'gd-area-pannelli', 'proprieta', 'gd-area-stato', 'gd-suggerimenti'], parole: ['area', 'prop', 'pannell', 'disposiz', 'personal', 'clic'] });
gdCapitolo({ id: 'riga', titolo: 'Riga di comando e coordinate', ordine: 30, intro: 'Scrivere comandi, punti e misure: la via più rapida e più precisa.',
  voci: ['riga', 'gd-coordinate', 'gd-misure', 'gd-ripetere'], parole: ['riga', 'coord'] });
gdCapitolo({ id: 'selezione', titolo: 'Selezione', ordine: 40, intro: 'Scegliere gli oggetti su cui lavorare: uno alla volta, a riquadri, poi con il filtro.',
  voci: ['gd-selezione', 'gd-selezione-riquadri', 'gd-selezione-filtro'], parole: ['selezion', 'filtro', 'riq'] });
gdCapitolo({ id: 'lucidi', titolo: 'Lucidi', ordine: 50, intro: 'I fogli trasparenti su cui sta il disegno, con i loro inchiostri e le loro penne.',
  voci: ['lucidi', 'gd-lucidi-stile', 'gd-lucidi-partenza'], parole: ['lucid'] });
gdCapitolo({ id: 'comandi', titolo: 'Comandi', ordine: 60, genera: 'comandi', intro: 'Tutti i comandi, gruppo per gruppo. Questo capitolo è letto dal registro dei comandi: ogni voce dice sigla, passi, opzioni, esempio e parametri.',
  voci: ['gd-comandi', 'gd-catalogo'], parole: ['comand', 'dis', 'mod'] });
gdCapitolo({ id: 'scorciatoie', titolo: 'Scorciatoie', ordine: 70, genera: 'scorciatoie', intro: 'I tasti e i gesti del mouse, in una tabella sola.',
  voci: ['gd-scorciatoie'], parole: ['scorc', 'tast'] });
gdCapitolo({ id: 'agganci', titolo: 'Agganci e aiuti al disegno', ordine: 80, genera: 'stati', intro: 'Gli interruttori della barra di stato: aiutano a mettere i punti dove servono.',
  voci: ['gd-agganci', 'gd-agganci-oggetti'], parole: ['agg', 'snap', 'orto', 'polar', 'grigli'] });
gdCapitolo({ id: 'file', titolo: 'File e formati', ordine: 90, intro: 'Come un disegno entra ed esce dall\'app: formato proprio, DXF, DWG, esportazioni e stampa.',
  voci: ['gd-file-lucido', 'gd-file-dxf', 'gd-file-dwg', 'gd-file-esporta', 'salvataggio'], parole: ['file', 'format', 'dxf', 'dwg', 'esp', 'stamp', 'tavol', 'pdf'] });
gdCapitolo({ id: 'sottofondi', titolo: 'Sottofondi e riferimenti esterni', ordine: 100, intro: 'Disegni collegati, immagini e pagine di PDF messi sotto il modello, da leggere o da ricalcare.',
  voci: ['gd-sottofondi', 'gd-sottofondi-collegati', 'gd-sottofondi-ricalco'], parole: ['sotto', 'rif', 'xref', 'immagin', 'ricalc'] });
gdCapitolo({ id: 'libreria', titolo: 'Libreria edilizia', ordine: 110, intro: 'Muri, porte, finestre, blocchi pronti per impianti e arredi, texture per riempire le aree.',
  voci: ['gd-libreria'], parole: ['legend', 'lib', 'edil', 'blocc', 'mur', 'port', 'finestr', 'textur'] });
gdCapitolo({ id: 'edificio', titolo: 'Modello dell\'edificio', ordine: 112, intro: 'Dalle piante all\'edificio intero: piani, solai, tetti, vani; poi sezioni, prospetti e vista 3D.', voci: ['mdl-piani', 'mdl-solaio-tetto', 'mdl-vano', 'mdl-descrizione', 'ctl-controlli', 'vst-viste', 'vst-tredi', 'vst-ifc'], parole: ['mdl', 'vst'] });
gdCapitolo({ id: 'assistente', titolo: 'Assistente', ordine: 120, intro: 'Chiedere le modifiche a parole: l\'assistente le prepara come proposta e tu decidi.',
  voci: ['gd-assistente', 'proposta', 'gd-assistente-allegati', 'gd-assistente-chiave'], parole: ['ass', 'propost', 'chiave', 'skill'] });
gdCapitolo({ id: 'tablet', titolo: 'Tablet e telefono', ordine: 130, intro: 'Sugli schermi piccoli il disegno si legge e si rivede; le modifiche passano dall\'assistente.',
  voci: ['lettura', 'gd-tablet-revisione'], parole: ['rev', 'tablet', 'telefon', 'tocco', 'nuvol', 'lettur'] });
gdCapitolo({ id: 'copia', titolo: 'Copia di sicurezza', ordine: 140, intro: 'Tenere al sicuro i disegni, che stanno solo su questo dispositivo.',
  voci: ['copia', 'protezione'], parole: ['copia', 'sinc', 'dropbox', 'protez'] });
gdCapitolo({ id: 'app', titolo: 'Impostazioni dell\'app', ordine: 150, intro: 'Aspetto, avvio, icone di aiuto e aggiornamenti.',
  voci: ['tema', 'avvio', 'aiuti', 'aggiornamento'], parole: ['tema', 'avvio', 'aggiorn', 'impost'] });
gdCapitolo({ id: 'altro', titolo: 'Altri argomenti', ordine: 900, intro: 'Le voci che non hanno ancora un capitolo.' });

// gdIndice(voci) -> [{ id, titolo, intro, genera, voci: [chiavi] }] in ordine di capitolo. Ogni chiave di voci compare una volta sola.
// Ordine dentro un capitolo: le voci elencate dal capitolo, poi quelle messe con gdVoce (per ordine), poi quelle riconosciute dall'inizio della chiave.
function gdIndice(voci = guidaVoci()) {
  const r = gdRegistro(), messe = new Set();
  const capitoli = Object.values(r.capitoli).sort((a, b) => a.ordine - b.ordine).map(c => ({ id: c.id, titolo: c.titolo, intro: c.intro, genera: c.genera, parole: c.parole, elenco: c.voci, voci: [] }));
  const capitolo = id => capitoli.find(c => c.id === id);
  const metti = (c, chiave) => { if (voci[chiave] && !messe.has(chiave)) { messe.add(chiave); c.voci.push(chiave); } };
  const scelte = Object.entries(r.voci).filter(([chiave, v]) => voci[chiave] && capitolo(v.capitolo));
  for (const c of capitoli) for (const chiave of c.elenco) if (!scelte.some(([k]) => k === chiave)) metti(c, chiave);
  // le voci con un posto scelto entrano secondo il loro ordine: sotto 100 prima di quelle elencate, da 100 in su dopo
  for (const [chiave, v] of scelte.sort((a, b) => a[1].ordine - b[1].ordine)) {
    const c = capitolo(v.capitolo);
    if (messe.has(chiave)) continue;
    messe.add(chiave);
    if (v.ordine < 100) c.voci.splice(c.voci.filter(k => r.voci[k] && r.voci[k].ordine < 100).length, 0, chiave); else c.voci.push(chiave);
  }
  for (const [chiave, voce] of Object.entries(voci)) {
    if (messe.has(chiave)) continue;
    // fra i capitoli che riconoscono l'inizio della chiave vince quello con la parola più lunga ("propost" batte "prop")
    const lunga = c => Math.max(0, ...c.parole.filter(p => chiave.startsWith(p)).map(p => p.length));
    const trovato = voce.comando ? capitolo('comandi') : capitoli.reduce((meglio, c) => lunga(c) > (meglio ? lunga(meglio) : 0) ? c : meglio, null);
    metti(trovato || capitolo('altro'), chiave);
  }
  return capitoli.filter(c => c.voci.length || c.genera).map(({ parole, elenco, ...c }) => c);
}
// gdCapitoloDi('tema') -> l'id del capitolo che contiene la voce, o ''
function gdCapitoloDi(chiave, indice = gdIndice()) { const c = indice.find(c => c.voci.includes(chiave)); return c ? c.id : ''; }

// ---------- ricerca ----------
// gdNorma('Proprietà') -> 'proprieta': minuscole e senza accenti, per cercare come si scrive di fretta
function gdNorma(testo) { return String(testo === undefined || testo === null ? '' : testo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
// gdPesa(testoNormalizzato, voce) -> quanto la voce risponde a ciò che si cerca: 0 = per niente.
// Ogni parola cercata deve comparire; conta di più la sigla esatta di un comando, poi il titolo, poi il resto.
function gdPesa(cerca, chiave, voce) {
  if (!cerca) return 1;
  const def = voce.comando && typeof comandoTrova === 'function' ? comandoTrova(voce.comando) : null;
  const parole = def ? [def.sigla, def.nome, ...(def.alias || [])].filter(Boolean).map(gdNorma) : [];
  const titolo = gdNorma(voce.titolo), breve = gdNorma(voce.breve);
  const resto = gdNorma([voce.serve, voce.come, voce.opzioni, voce.esempio, voce.attenzione, def ? Object.keys(def.parametri || {}).join(' ') : ''].filter(Boolean).join(' '));
  let peso = 0;
  for (const p of cerca.split(/\s+/)) {
    // una o due lettere sono una sigla, o l'inizio di una parola: cercarle dentro i testi troverebbe quasi tutto
    const corta = p.length < 3, inizio = new RegExp('(^|[^a-z0-9])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(titolo);
    const vale = parole.includes(p) ? 100 : gdNorma(chiave) === p ? 90 : titolo.startsWith(p) ? 60 : inizio ? 50 : parole.some(w => w.startsWith(p)) ? 30
      : corta ? 0 : titolo.includes(p) ? 40 : breve.includes(p) ? 20 : resto.includes(p) ? 10 : 0;
    if (!vale) return 0;
    peso += vale;
  }
  return peso;
}
// gdCerca('linea') -> [{ chiave, peso }] dalla voce che risponde meglio in giù; a parità resta l'ordine della Guida
function gdCerca(testo, voci = guidaVoci()) {
  const cerca = gdNorma(testo);
  return Object.entries(voci).map(([chiave, voce], i) => ({ chiave, peso: gdPesa(cerca, chiave, voce), i })).filter(v => v.peso > 0)
    .sort((a, b) => b.peso - a.peso || a.i - b.i).map(({ chiave, peso }) => ({ chiave, peso }));
}
// gdTrova('L') -> 'comando-linea': la voce che una parola indica con certezza (chiave, nome o sigla di un comando, titolo esatto), o ''
function gdTrova(parola, voci = guidaVoci()) {
  const p = String(parola || '').trim();
  if (!p) return '';
  if (voci[p]) return p;
  if (voci['comando-' + p.toLowerCase()]) return 'comando-' + p.toLowerCase();
  const def = typeof comandoTrova === 'function' && comandoTrova(p);
  if (def && voci['comando-' + def.nome]) return 'comando-' + def.nome;
  const n = gdNorma(p), esatta = Object.keys(voci).find(k => gdNorma(voci[k].titolo) === n || gdNorma(voci[k].titolo).replace(/ \(.*\)$/, '') === n);
  return esatta || '';
}

// ---------- scheda di un comando: ciò che il registro sa e che la voce scritta non dice ----------
// gdValore(0.1) -> '0,10'   gdValore(true) -> 'sì'   gdValore('asse') -> 'asse'
function gdValore(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',');
  if (typeof v === 'boolean') return v ? 'sì' : 'no';
  return Array.isArray(v) ? v.map(gdValore).join('; ') : String(v);
}
const GD_TIPI = { punto: 'punto', punti: 'più punti', distanza: 'distanza in metri', numero: 'numero', angolo: 'angolo in gradi', testo: 'testo', scelta: 'scelta',
  booleano: 'sì o no', oggetti: 'oggetti selezionati', oggetto: 'un oggetto', lucido: 'nome di un lucido' };
// gdComandoScheda(def, ['Ctrl+Z']) -> { righe: [[etichetta, valore]], parametri: [{ nome, tipo, testo, dovuto, predefinito, valori }] }
function gdComandoScheda(def, tasti = []) {
  const d = comandoDescrizione(def);
  const righe = [['Sigla', d.sigla || 'nessuna: si scrive il nome'], ['Nome', d.nome.toUpperCase()]];
  if (d.alias.length) righe.push(['Altre parole', d.alias.join(', ')]);
  righe.push(['Gruppo', d.gruppoTitolo]);
  if (tasti.length) righe.push(['Scorciatoia', tasti.join(', ')]);
  righe.push(['Strumento per l\'assistente', d.strumento], ['Al tocco', d.tocco ? 'sì: si usa a mano anche da tablet e telefono' : 'no'],
    ['Sola lettura', d.solaLettura ? 'sì: non cambia il disegno' : 'no: cambia il disegno, con un passo di Annulla']);
  const parametri = Object.entries(d.parametri).map(([nome, p]) => ({ nome, tipo: GD_TIPI[p.tipo] || p.tipo, testo: p.descrizione,
    dovuto: !p.facoltativo && p.predefinito === undefined, predefinito: p.predefinito === undefined ? '' : gdValore(p.predefinito), valori: p.valori ? p.valori.join(', ') : '' }));
  return { righe, parametri };
}
// gdCatalogo() -> [{ id, titolo, comandi: [{ nome, sigla, titolo, breve, strumento, esteso, tocco, solaLettura, guida }] }]: i comandi del registro, gruppo per gruppo
function gdCatalogo() {
  const gruppi = [];
  for (const def of comandiElenco()) {
    const d = comandoDescrizione(def);
    let g = gruppi.find(g => g.id === d.gruppo);
    if (!g) gruppi.push(g = { id: d.gruppo, titolo: d.gruppoTitolo, comandi: [] });
    g.comandi.push({ nome: d.nome, sigla: d.sigla, titolo: d.titolo, breve: d.aiuto.breve, strumento: d.strumento, esteso: d.esteso, tocco: d.tocco, solaLettura: d.solaLettura, guida: d.guida });
  }
  return gruppi;
}

// ---------- scorciatoie ----------
// I tasti che passano da scorciatoia() e da interruttoreStato() (54-registri.js) si leggono da lì: qui non si ripetono.
// Restano i tasti e i gesti che l'area di disegno e la riga di comando trattano da sé (56-area.js, 57-riga.js): quelli si descrivono
// con scorcGesto, perché un registro da cui leggerli non c'è.
// scorcGesto({ tasti, titolo, gruppo, guida, ordine }): gruppo 'tastiera' | 'mouse' | 'tocco'
function scorcGesto(def) { gdRegistro().gesti.push({ ordine: 100, guida: '', ...def }); }
const SCORC_GRUPPI = [['comandi', 'Comandi'], ['aiuti', 'Aiuti al disegno'], ['tastiera', 'Riga di comando e tastiera'], ['mouse', 'Mouse'], ['tocco', 'Tocco, su tablet e telefono']];

scorcGesto({ gruppo: 'tastiera', tasti: 'Invio', ordine: 10, guida: 'gd-ripetere', titolo: 'Conferma la risposta o chiude il comando. A riga vuota ripete l\'ultimo comando; con una proposta in attesa la accetta' });
scorcGesto({ gruppo: 'tastiera', tasti: 'Spazio', ordine: 20, guida: 'gd-ripetere', titolo: 'A riga vuota vale Invio. Tenuto premuto, trascina il disegno con il mouse' });
scorcGesto({ gruppo: 'tastiera', tasti: 'Esc', ordine: 30, guida: 'gd-ripetere', titolo: 'Interrompe il comando in corso. Senza comandi rifiuta la proposta in attesa, oppure svuota la selezione' });
scorcGesto({ gruppo: 'tastiera', tasti: 'Canc', ordine: 40, guida: 'comando-cancella', titolo: 'Cancella gli oggetti selezionati' });
scorcGesto({ gruppo: 'tastiera', tasti: 'Freccia su, Freccia giù', ordine: 50, guida: 'gd-ripetere', titolo: 'Nella riga di comando richiamano le righe già scritte; in un menu passano da una voce all\'altra' });
scorcGesto({ gruppo: 'tastiera', tasti: 'Una lettera', ordine: 60, guida: 'riga', titolo: 'Battuta mentre il fuoco è altrove, porta nella riga di comando' });
scorcGesto({ gruppo: 'mouse', tasti: 'Clic', ordine: 10, guida: 'gd-selezione', titolo: 'Indica un punto al comando in corso, oppure seleziona un oggetto' });
scorcGesto({ gruppo: 'mouse', tasti: 'Maiusc+clic', ordine: 20, guida: 'gd-selezione', titolo: 'Aggiunge un oggetto alla selezione, o lo toglie' });
scorcGesto({ gruppo: 'mouse', tasti: 'Trascina da sinistra a destra', ordine: 30, guida: 'gd-selezione-riquadri', titolo: 'Finestra: seleziona gli oggetti che stanno per intero nel riquadro' });
scorcGesto({ gruppo: 'mouse', tasti: 'Trascina da destra a sinistra', ordine: 40, guida: 'gd-selezione-riquadri', titolo: 'Interseca: seleziona tutti gli oggetti che il riquadro tocca' });
scorcGesto({ gruppo: 'mouse', tasti: 'Rotella', ordine: 50, guida: 'gd-area-disegno', titolo: 'Ingrandisce e riduce sul punto sotto il cursore' });
scorcGesto({ gruppo: 'mouse', tasti: 'Tasto centrale e trascina', ordine: 60, guida: 'gd-area-disegno', titolo: 'Sposta il disegno' });
scorcGesto({ gruppo: 'mouse', tasti: 'Spazio e trascina', ordine: 70, guida: 'gd-area-disegno', titolo: 'Sposta il disegno, senza il tasto centrale' });
scorcGesto({ gruppo: 'mouse', tasti: 'Tasto destro', ordine: 80, guida: 'gd-ripetere', titolo: 'Durante un comando vale Invio; senza comandi in corso apre il menu di ciò che sta sotto il puntatore' });
scorcGesto({ gruppo: 'mouse', tasti: 'Maiusc+tasto destro', ordine: 85, guida: 'clic-destro', titolo: 'Mentre un comando chiede un punto, sceglie un aggancio per quel punto solo' });
scorcGesto({ gruppo: 'tastiera', tasti: 'Menu, Maiusc+F10', ordine: 70, guida: 'clic-destro', titolo: 'Apre il menu del clic destro sull\'elemento che ha il fuoco' });
scorcGesto({ gruppo: 'mouse', tasti: 'Sosta su un pulsante', ordine: 90, guida: 'gd-suggerimenti', titolo: 'Mostra la scheda con nome, sigla e scorciatoia; F1 apre la sua voce nella Guida' });
scorcGesto({ gruppo: 'tocco', tasti: 'Un dito', ordine: 10, guida: 'lettura', titolo: 'Trascina il disegno' });
scorcGesto({ gruppo: 'tocco', tasti: 'Due dita', ordine: 20, guida: 'lettura', titolo: 'Ingrandiscono e riducono il disegno' });

// scorcOrdine('F8') -> un numero per mettere in fila i tasti: prima i tasti funzione, poi le combinazioni con Ctrl, poi il resto
function scorcOrdine(tasti) { const f = /^(Maiusc\+)?F(\d+)$/.exec(tasti); return f ? Number(f[2]) + (f[1] ? 0.5 : 0) : /^Ctrl\+/.test(tasti) ? 100 : 200; }
// scorcTabella(scorciatoie, stati) -> [{ id, titolo, righe: [{ tasti, titolo, nota, guida, comando }] }]
//   scorciatoie = SCORCIATOIE e stati = STATI di 54-registri.js: si passano da fuori, così la funzione si prova senza pagina
function scorcTabella(scorciatoie = {}, stati = {}) {
  const gruppi = Object.fromEntries(SCORC_GRUPPI.map(([id]) => [id, []]));
  const interruttori = Object.values(stati);
  for (const s of Object.values(scorciatoie)) {
    const def = s.comando && typeof comandoTrova === 'function' ? comandoTrova(s.comando) : null, stato = interruttori.find(i => i.tasto === s.tasti);
    const stessa = def && gruppi.comandi.find(r => r.comando === def.nome);   // due tasti per lo stesso comando stanno su una riga sola
    if (stessa) stessa.tasti += ', ' + s.tasti;
    else if (def) gruppi.comandi.push({ tasti: s.tasti, titolo: def.titolo, nota: def.aiuto.breve, guida: 'comando-' + def.nome, comando: def.nome });
    else if (stato) gruppi.aiuti.push({ tasti: s.tasti, titolo: stato.titolo, nota: (stato.descrizione || '') + (stato.daCollegare ? '. Non ancora attivo in questa versione' : ''), guida: stato.aiuto || 'stato-' + stato.id });
    else gruppi.comandi.push({ tasti: s.tasti, titolo: s.titolo || s.comando || '', nota: s.descrizione || '', guida: s.aiuto || '' });
  }
  const primo = r => r.tasti.split(', ')[0];
  for (const id of ['comandi', 'aiuti']) gruppi[id].sort((a, b) => scorcOrdine(primo(a)) - scorcOrdine(primo(b)) || a.tasti.localeCompare(b.tasti, 'it'));
  for (const g of [...gdRegistro().gesti].sort((a, b) => a.ordine - b.ordine)) if (gruppi[g.gruppo]) gruppi[g.gruppo].push({ tasti: g.tasti, titolo: g.titolo, nota: '', guida: g.guida });
  return SCORC_GRUPPI.map(([id, titolo]) => ({ id, titolo, righe: gruppi[id] })).filter(g => g.righe.length);
}
