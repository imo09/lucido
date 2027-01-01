// ELENCO DI COMANDI: un disegno scritto come elenco di comandi in JSON (contratti, H6). Nucleo, senza pagina (prove/elenco.test.mjs).
//   elcIstruzioni(doc)          il testo da dare a un assistente esterno, generato dal registro dei comandi
//   elcLeggi(testo)             legge l'elenco, anche con parole intorno, e controlla la forma di ogni voce
//   elcProva(doc, voci, punto)  esegue tutto su una copia e raccoglie gli errori
//   elcProponi(lavoro, prova)   ne fa una proposta, da accettare in un passo solo
// In fondo, i gesti su una proposta in attesa: togliere oggetti uno per uno e spostarla tutta.

const ELC_GRUPPI_FUORI = ['file', 'vista', 'tavole', 'sottofondi'], ELC_MASSIMO = 2000;
const elcAmmesso = def => !def.solaLettura && !def.senzaPasso && def.assistente !== false && def.elenco !== false && !ELC_GRUPPI_FUORI.includes(def.gruppo);
const ELC_ESEMPIO = [
  { nome: 'perimetro', comando: 'muro', argomenti: { punti: [[0, 0], [6, 0], [6, 4], [0, 4]], chiudi: true, spessore: 0.3 } },
  { nome: 'ingresso', comando: 'porta', argomenti: { muro: '$perimetro.0', distanza: 1.5, larghezza: 0.9, lato: [2, 1] } },
  { comando: 'finestra', argomenti: { muro: '$perimetro.2', distanza: 2, larghezza: 1.2 } },
  { comando: 'quota', argomenti: { da: [0, 0], a: [6, 0], linea: [3, -1], lucido: 'QUOTE' } }
];

// ---------- istruzioni ----------
// tipo di parametro -> [come si chiama nelle righe dei comandi, che cosa vuol dire]: il significato si scrive una volta sola, in testa ai comandi
const ELC_TIPI = { punto: ['punto', '[x, y]'], punti: ['punti', 'elenco di punti [[x, y], ...]'], distanza: ['misura', 'numero maggiore di zero, in metri'], numero: ['numero', 'numero'], angolo: ['angolo', 'gradi'], numeri: ['numeri', 'elenco di numeri [0, 180, ...]'],
  testo: ['testo', 'testo'], booleano: ['sì o no', 'true o false'], oggetti: ['oggetti', 'elenco di riferimenti ["$nome.0", ...], oppure "$nome" per tutti'], oggetto: ['oggetto', 'riferimento "$nome.0"'], lucido: ['lucido', 'nome di un lucido'] };
// elcComandoTesto(comando, detti) -> le righe che lo descrivono: a che cosa serve e i suoi argomenti. detti: ciò che si è già spiegato, così
// un argomento uguale a quello di un comando precedente rimanda a quello
function elcComandoTesto(def, detti = new Map()) {
  const spiega = (chiave, p) => { const k = chiave + '|' + p.descrizione, primo = detti.get(k); if (!primo) detti.set(k, def.nome); return primo && p.descrizione.length > primo.length + 10 ? 'come in ' + primo : p.descrizione; };
  const scelte = (chiave, p) => { const k = chiave + '|' + p.valori, primo = detti.get(k); if (!primo) detti.set(k, def.nome); return primo && String(p.valori).length > primo.length + 10 ? 'valori come in ' + primo : 'uno fra ' + p.valori.join(', '); };
  const riga = ([chiave, p]) => [`${chiave} (${p.tipo === 'scelta' ? scelte(chiave, p) : ELC_TIPI[p.tipo][0]}${p.predefinito !== undefined ? ' = ' + JSON.stringify(p.predefinito) : p.facoltativo ? '' : ' *'})`, spiega(chiave, p)];
  // gli argomenti che rimandano allo stesso comando stanno in una riga sola
  const righe = Object.entries(def.parametri).map(riga).reduce((fatte, [testo, cosa]) => { const u = cosa.startsWith('come in ') && fatte.find(x => x[1] === cosa); if (u) u[0] += ', ' + testo; else fatte.push([testo, cosa]); return fatte; }, []);
  return [`### ${def.nome}`, def.aiuto.breve + (def.aiuto.attenzione ? ' ' + def.aiuto.attenzione : ''), ...righe.map(([testo, cosa]) => '- ' + testo + ': ' + cosa)].join('\n');
}
// di simboli, sezioni e ambienti basta il nome: la misura non serve a scegliere, e le istruzioni devono stare in una chat
const ELC_SOLO_NOMI = ['stratigrafie', 'nodi', 'ambienti', 'sport', 'mezzi', 'strade'];
// elcBloccoTesto(voce) -> 'LAVABO 0,60 x 0,48'. Una misura che sta già nel nome non si ripete; un blocco del disegno porta la sua descrizione
const elcBloccoTesto = v => { const m = v.simbolo || ELC_SOLO_NOMI.includes(v.categoria) ? null : v.misure, detta = m && m.every(n => v.nome.includes(String(Math.round(n * 100)))); return v.nome + (v.categoria === 'disegno' && v.descrizione && v.descrizione !== v.nome ? ' (' + v.descrizione + ')' : '') + (m && !detta ? ' ' + misura(m[0]) + ' x ' + misura(m[1]) : ''); };
function elcIstruzioni(doc) {
  return ['# Istruzioni per preparare un disegno',
    'Prepara un disegno tecnico in due dimensioni come elenco di comandi, da importare in un programma di disegno per l\'edilizia. Segui le specifiche che trovi dopo queste istruzioni. Se manca una misura necessaria, chiedila prima di scrivere l\'elenco.',
    '## Forma della risposta',
    ['1. Rispondi con un solo elenco JSON, senza commenti dentro.', '2. Ogni voce è { "nome", "comando", "argomenti" }. "nome" è facoltativo: serve solo se un comando successivo deve indicare ciò che questo ha creato.',
      '3. "$perimetro.0" è il primo oggetto creato dal comando chiamato "perimetro", "$perimetro.1" il secondo. Un muro con più punti crea un oggetto per ogni tratto, nell\'ordine dei punti.', '4. I comandi si eseguono nell\'ordine in cui sono scritti: si può indicare solo ciò che viene prima.'].join('\n'),
    '## Misure', '1. Le lunghezze sono in metri, con il punto per i decimali.\n2. L\'asse X va a destra e l\'asse Y in alto. Gli angoli sono in gradi, in senso antiorario dall\'asse X.\n3. Parti da 0, 0: il disegno si sposta poi dove serve.',
    '## Lucidi', 'Un lucido è un foglio trasparente con un nome. Ci sono già: ' + doc.lucidi.map(l => l.nome).join(', ') + '. Per usarne un altro, crealo prima con il comando lucido, azione nuovo.',
    '## Esempio', '```json\n[\n' + ELC_ESEMPIO.map(v => '  ' + JSON.stringify(v)).join(',\n') + '\n]\n```',
    '## Comandi', 'Accanto a ogni argomento c\'è il tipo. Con l\'asterisco è obbligatorio; dopo = c\'è il valore se manca.\n' + Object.values(ELC_TIPI).filter(([nome, cosa]) => nome !== cosa).map(([nome, cosa]) => `- ${nome}: ${cosa}`).join('\n'), ...comandiElenco().filter(elcAmmesso).map((detti => def => elcComandoTesto(def, detti))(new Map())),
    '## Blocchi per il comando inserisci', 'Dopo il nome, larghezza x altezza in metri. I simboli non l\'hanno: sulla carta restano sempre uguali. Le stratigrafie che cominciano con M o T valgono anche come tipologia del comando muro.', LIB_CATEGORIE.map(([id, titolo]) => { const voci = libElenco(doc, { categoria: id }); return voci.length ? titolo + ': ' + voci.map(elcBloccoTesto).join('; ') + '.' : ''; }).filter(Boolean).join('\n\n'),
    '## Texture per il comando texture', texVociPronte(doc).filter(v => v.genere !== 'superficie').map(v => v.nome).join(', ') + '; e le superfici del comando superficie.'
  ].join('\n\n') + '\n';
}

// ---------- lettura ----------
// elcTesta(testo) -> la parte che è JSON: dentro una recinzione di codice, oppure dalla prima parentesi all'ultima
function elcTesta(testo) {
  const pulito = String(testo).replace(/^\uFEFF/, ''), recinto = /```[a-z]*\s*\n([\s\S]*?)```/i.exec(pulito), dentro = recinto ? recinto[1] : pulito;
  const inizio = dentro.search(/[[{]/), fine = Math.max(dentro.lastIndexOf(']'), dentro.lastIndexOf('}'));
  return inizio < 0 ? '' : dentro.slice(inizio, Math.max(fine + 1, inizio + 1));
}
// elcLeggi(testo) -> { voci: [{ n, nome, comando, argomenti }], errori: [{ n, nome, comando, testo }] }. n conta da 1, come nell'elenco.
function elcLeggi(testo) {
  const solo = messaggio => ({ voci: [], errori: [{ n: 0, nome: '', comando: '', testo: messaggio }], quanti: 0 }), json = elcTesta(testo);
  if (!json) return solo('Non c\'è un elenco: deve cominciare con [ e finire con ]');
  let dati;
  try { dati = JSON.parse(json); } catch (e) {
    // una virgola di troppo prima di una parentesi chiusa è lo sbaglio più comune: si perdona, purché non stia dentro un testo
    try { dati = JSON.parse(json.replace(/"(?:[^"\\]|\\.)*"|,(?=\s*[\]}])/g, x => x === ',' ? '' : x)); }
    catch (e2) { const posto = Number((/position (\d+)/.exec(e.message) || [])[1]); return solo('L\'elenco non è JSON valido' + (Number.isFinite(posto) ? ', riga ' + json.slice(0, posto).split('\n').length : '') + ': forse è stato tagliato, o manca una virgola o una parentesi'); }
  }
  const elenco = Array.isArray(dati) ? dati : dati && Array.isArray(dati.comandi) ? dati.comandi : dati && dati.comando ? [dati] : null;
  if (!elenco) return solo('Serve un elenco di comandi: [ { "comando": "muro", "argomenti": { ... } } ]');
  if (!elenco.length) return solo('L\'elenco è vuoto');
  if (elenco.length > ELC_MASSIMO) return solo(`L'elenco ha ${elenco.length} comandi: al massimo ${ELC_MASSIMO} per volta`);
  const voci = [], errori = [], nomi = new Set();
  elenco.forEach((v, i) => {
    const oggetto = x => !!x && typeof x === 'object' && !Array.isArray(x), voce = { n: i + 1, nome: oggetto(v) && typeof v.nome === 'string' ? v.nome : '', comando: oggetto(v) && typeof v.comando === 'string' ? v.comando : '', argomenti: oggetto(v) && v.argomenti || {} };
    const no = cosa => errori.push({ ...voce, testo: cosa }), def = voce.comando && comandoTrova(voce.comando);
    if (!voce.comando) no('manca "comando"');
    else if (!def) no('il comando non esiste');
    else if (!elcAmmesso(def)) no('questo comando non si può usare in un elenco');
    else if (!oggetto(voce.argomenti)) no('"argomenti" deve essere un oggetto { ... }');
    else if (v.argomenti === undefined && Object.keys(v).some(k => def.parametri[k] && k !== 'nome')) no('gli argomenti vanno dentro "argomenti"');
    else if (v.nome !== undefined && !/^[\p{L}\d_-]+$/u.test(voce.nome)) no('"nome" può avere solo lettere, cifre, trattini');
    else if (voce.nome && nomi.has(voce.nome)) no('il nome "' + voce.nome + '" è già usato da un comando precedente');
    else { voci.push(voce); if (voce.nome) nomi.add(voce.nome); return; }
    voci.push({ ...voce, rotta: true });   // resta in fila: chi la indica deve sapere che non è riuscita
  });
  return { voci, errori, quanti: elenco.length };
}

// ---------- prova ----------
// elcArgomenti(doc, def, argomenti, punto, creati) -> gli argomenti veri: riferimenti tradotti in id e punti spostati nel punto di inserimento
function elcArgomenti(doc, def, argomenti, punto, creati) {
  const no = cosa => erroreUtente(cosa, 'argomento'), pronti = {};
  const traduci = (v, tutti) => {
    const r = /^\$([\p{L}\d_-]+)(?:\.(\d+))?$/u.exec(String(v));
    if (!r) throw no(`"${v}" non è un riferimento: gli oggetti si indicano con "$nome.0", dove nome è un comando precedente`);
    const c = creati.get(r[1]);
    if (!c) throw no(`"${v}": nessun comando precedente si chiama "${r[1]}"`);
    if (c.rotto) throw Object.assign(no(`"${v}": il comando "${r[1]}" non è riuscito`), { conseguenza: true });
    if (!c.ids.length) throw no(`"${v}": il comando "${r[1]}" non ha creato oggetti`);
    if (r[2] !== undefined && Number(r[2]) >= c.ids.length) throw no(`"${v}": il comando "${r[1]}" ha creato ${conta(c.ids.length, 'oggetto', 'oggetti')}, contati da 0`);
    const ids = r[2] === undefined ? (tutti ? c.ids : c.ids.slice(0, 1)) : [c.ids[Number(r[2])]];
    if (ids.some(id => !docOggetto(doc, id))) throw no(`"${v}": l'oggetto è stato tolto da un comando precedente`);
    return ids;
  };
  for (const [chiave, v] of Object.entries(argomenti)) {
    const par = def.parametri[chiave];
    if (!par || v === null) { pronti[chiave] = v; continue; }   // un parametro che non esiste lo spiega il controllo degli argomenti
    if (par.tipo === 'oggetto') pronti[chiave] = traduci(v, false)[0];
    else if (par.tipo === 'oggetti') pronti[chiave] = (Array.isArray(v) ? v : [v]).flatMap(x => traduci(x, true));
    else if (par.tipo === 'punto') pronti[chiave] = pSomma(valoreLeggi(par, v, doc, chiave), punto);
    else if (par.tipo === 'punti') pronti[chiave] = valoreLeggi(par, v, doc, chiave).map(p => pSomma(p, punto));
    else pronti[chiave] = v;
  }
  return pronti;
}
// elcProva(doc, voci, [x, y]) -> { ops, oggetti, quanti, errori, note }. Il disegno non cambia: si lavora su una copia.
//   ops      le operazioni dei comandi riusciti      oggetti   ciò che nascerebbe      quanti   i comandi riusciti
function elcProva(doc, voci, punto = [0, 0]) {
  const prova = docCopia(doc), registro = registroNuovo(prova), errori = [], note = [], creati = new Map(), giaQui = new Set(doc.lucidi.map(l => l.id));
  edilSegui(registro);
  // un lavoro a parte, senza la selezione e la riga di comando di chi usa l'app
  const lavoro = { doc: prova, registro, lettura: false, tavola: null, selezione: selezioneNuova(), vista: vistaNuova(), sessione: { attiva: () => null, termina() {}, scrivi() {} } };
  let quanti = 0;
  for (const v of voci) {
    const segna = c => { if (v.nome && !creati.has(v.nome)) creati.set(v.nome, c); };
    if (v.rotta) { segna({ rotto: true }); continue; }
    try {
      const def = comandoTrova(v.comando), lucido = def.nome === 'lucido' && typeof v.argomenti.nome === 'string' && docLucido(prova, v.argomenti.nome.trim());
      if (def.nome === 'lucido' && String(v.argomenti.azione).toLowerCase() === 'elimina') throw erroreUtente('un elenco non elimina lucidi');
      if (lucido && giaQui.has(lucido.id) && String(v.argomenti.azione).toLowerCase() !== 'corrente') {
        note.push(`Il lucido ${lucido.nome} c'è già: resta com'è`);
        if (prova.corrente !== lucido.id && String(v.argomenti.azione).toLowerCase() === 'nuovo') registro.esegui('Lucido corrente', t => t.documento({ corrente: lucido.id }));
        segna({ ids: [] }); quanti++; continue;
      }
      const esito = comandoEsegui(lavoro, def.nome, elcArgomenti(prova, def, v.argomenti, punto, creati));
      if (!esito.ok) throw erroreUtente(esito.errore);
      segna({ ids: esito.esito.creati || [] }); quanti++;
    } catch (e) {
      // un guasto del comando con argomenti strani non deve fermare gli altri: si segnala come errore di quella voce
      errori.push({ n: v.n, nome: v.nome, comando: v.comando, testo: e.utente ? e.message : 'il comando non è riuscito con questi argomenti', conseguenza: !!e.conseguenza });
      segna({ rotto: true });
    }
  }
  if (prova.corrente !== doc.corrente) registro.esegui('Lucido corrente', t => t.documento({ corrente: doc.corrente }));   // chi importa ritrova il suo lucido corrente
  const prima = new Set(doc.oggetti.map(o => o.id));
  return { doc: prova, ops: registro.fatti.flatMap(p => p.ops), oggetti: prova.oggetti.filter(o => !prima.has(o.id)), quanti, errori, note: [...new Set(note)] };
}
// elcControlla(doc, testo, punto) -> la prova di un testo intero: { ops, oggetti, quanti, totale, errori, note }, errori in ordine
function elcControlla(doc, testo, punto = [0, 0]) {
  const letto = elcLeggi(testo), prova = elcProva(doc, letto.voci, punto);
  return { ...prova, totale: letto.quanti, errori: [...letto.errori, ...prova.errori].sort((a, b) => a.n - b.n) };
}
// elcErrori(errori, totale) -> il testo da rimandare a chi ha preparato l'elenco
function elcErrori(errori, totale) {
  if (!errori.length) return '';
  const riga = e => e.n ? `${e.n}. ${e.comando || 'senza comando'}${e.nome ? ' "' + e.nome + '"' : ''}: ${e.testo}` : e.testo;
  return `L'elenco di comandi ha ${conta(errori.length, 'errore', 'errori')}${totale ? ' su ' + conta(totale, 'comando', 'comandi') : ''}. Il numero è il posto nell'elenco, da 1.\n\n${errori.map(riga).join('\n')}\n\nCorreggi e riscrivi l'elenco intero, nella stessa forma.\n`;
}
// elcProponi(lavoro, prova, titolo) -> la proposta, con dentro un passo solo
function elcProponi(lavoro, prova, titolo = 'Elenco di comandi') {
  if (!prova.ops.length) throw erroreUtente('Nell\'elenco non c\'è nulla da inserire');
  const p = propostaApri(lavoro.registro, { titolo, fonte: 'elenco' });
  p.registro.esegui(titolo, t => { for (const op of prova.ops) t.op(copia(op)); }, { fonte: 'elenco' });
  return p;
}

// ---------- gesti su una proposta in attesa ----------
const elcDetto = (doc, o, l) => o.tipo === 'inserimento' ? datiVoce(doc, o).titolo : ['porta', 'finestra', 'pilastro'].includes(o.tipo) ? datiVoce(doc, o).descrizione : oggettoDescrivi(doc, o).replace(' su ' + l.nome, '');
// elcVoci(proposta) -> [{ lucido, nome, voci: [{ id, genere, oggetto, testo }] }]: ciò che la proposta tocca, per lucido, nell'ordine dei lucidi
//   genere   'aggiunto' | 'tolto' | 'cambiato'
function elcVoci(p) {
  const d = p.differenze(), tutte = [...d.aggiunti.map(o => ['aggiunto', o]), ...d.cambiati.map(x => ['cambiato', x.dopo]), ...d.tolti.map(o => ['tolto', o])];
  return p.doc.lucidi.map(l => ({ lucido: l.id, nome: l.nome, voci: tutte.filter(([, o]) => o.lucido === l.id).map(([genere, o]) => ({ id: o.id, genere, oggetto: o, testo: elcDetto(p.doc, o, l) })) })).filter(g => g.voci.length);
}
// elcTogli(proposta, ids) -> { tolti, seguiti }: toglie quegli oggetti dalla proposta. Uno aggiunto non nasce più, uno tolto o cambiato torna com'è nel
// disegno. Con un muro che non nasce più se ne vanno le sue porte e finestre proposte (seguiti).
function elcTogli(p, ids) {
  const d = p.differenze(), aggiunti = new Map(d.aggiunti.map(o => [o.id, o])), chiesti = new Set(ids);
  for (const id of chiesti) if (!aggiunti.has(id) && !d.tolti.some(o => o.id === id) && !d.cambiati.some(x => x.dopo.id === id)) throw erroreUtente('L\'oggetto ' + id + ' non è nella proposta', 'argomento');
  const seguiti = d.aggiunti.filter(o => !chiesti.has(o.id) && o.muro && chiesti.has(o.muro) && aggiunti.has(o.muro)).map(o => o.id);
  p.registro.esegui('Togli dalla proposta', t => {
    for (const o of d.tolti) if (chiesti.has(o.id)) t.op({ su: 'oggetti', fa: 'aggiungi', voce: o });
    for (const { prima, dopo } of d.cambiati) if (chiesti.has(dopo.id)) {
      const campi = Object.fromEntries([...new Set([...Object.keys(dopo), ...Object.keys(prima)])].filter(k => k !== 'id' && k !== 'tipo' && JSON.stringify(prima[k]) !== JSON.stringify(dopo[k])).map(k => [k, prima[k]]));
      t.op({ su: 'oggetti', fa: 'cambia', id: dopo.id, campi });
    }
    for (const id of [...seguiti, ...chiesti]) if (aggiunti.has(id)) t.op({ su: 'oggetti', fa: 'togli', id });
  });
  return { tolti: chiesti.size, seguiti: seguiti.length };
}
// elcSposta(proposta, da, a) -> quanti oggetti ha spostato: tutti quelli che la proposta aggiunge. Ciò che c'era già non si muove.
function elcSposta(p, da, a) {
  const m = matTrasla(a[0] - da[0], a[1] - da[1]), aggiunti = p.differenze().aggiunti;
  if (!aggiunti.length) throw erroreUtente('La proposta non aggiunge oggetti da spostare');
  p.registro.esegui('Sposta la proposta', t => { for (const o of aggiunti) t.cambia(o.id, modCampi(oggettoTrasformato(p.doc, o, m))); });
  return aggiunti.length;
}
