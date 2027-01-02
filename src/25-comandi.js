// COMANDI: un solo registro per tavolozza, riga di comando e assistente. Nucleo, senza pagina.
// Un comando si registra una volta con comando({...}) e da lì:
//   si guida passo passo, con le richieste (sessione, più sotto): tavolozza, mouse e riga di comando
//   si chiama in un colpo con gli argomenti in JSON: comandoEsegui(lavoro, 'linea', { punti: [[0,0],[4.4,0]] })
//   si descrive da solo: comandoDescrizione, comandoSchema, comandiStrumenti (elenco per l'assistente), aiutoComando (voce della Guida)
// Tutti e tre i modi scrivono con la stessa funzione esegui del comando, nello stesso registro di annulla e ripeti.
// Come si scrive un comando: docs/contratti.md, sezione D, e gli esempi in 60-comandi-base.js.

// ---------- gruppi ----------
// gruppoComandi({ id, titolo, ordine }). È anche un gruppo di pulsanti: scheda, posto, icona, raccolto e pulsanti sono facoltativi e li legge
// 55-disposizione.js (docs/contratti.md, G7). tavolozza è di prima e non conta più: i comandi con un'icona compaiono da soli.
const GRUPPI = {};
function gruppoComandi(def) { GRUPPI[def.id] = { ordine: 100, tavolozza: false, ...GRUPPI[def.id], ...def }; return GRUPPI[def.id]; }
gruppoComandi({ id: 'disegna', titolo: 'Disegna', ordine: 10, tavolozza: true });
gruppoComandi({ id: 'modifica', titolo: 'Modifica', ordine: 20, tavolozza: true });
gruppoComandi({ id: 'annota', titolo: 'Annota', ordine: 30, tavolozza: true });
gruppoComandi({ id: 'lucidi', titolo: 'Lucidi', ordine: 40 });
gruppoComandi({ id: 'blocchi', titolo: 'Blocchi', ordine: 50 });
gruppoComandi({ id: 'interroga', titolo: 'Interroga', ordine: 60 });
gruppoComandi({ id: 'vista', titolo: 'Vista', ordine: 70 });
gruppoComandi({ id: 'tavole', titolo: 'Tavole', ordine: 80 });
gruppoComandi({ id: 'file', titolo: 'File', ordine: 90 });

// ---------- parametri ----------
// Ogni parametro: { tipo, descrizione, facoltativo, predefinito, valori (per scelta), min (per punti, numero, distanza), invito }
//   tipo          in JSON                              nella riga di comando
//   punto         [x, y] in metri                      4,40;2   @1;0   @3<45
//   punti         [[x, y], ...]                        un punto alla volta, Invio per finire
//   distanza      numero maggiore di zero, in metri    0,10   80cm
//   numero        numero                               2,5
//   angolo        gradi, antiorari dall'asse X         45
//   testo         testo                                la riga intera
//   scelta        uno dei valori                       il valore, o il suo inizio
//   booleano      true o false                         Sì o No
//   oggetti       [id, ...]                            la selezione, poi Invio
//   oggetto       id                                   un clic sull'oggetto, o il suo id
//   lucido        nome o id di un lucido               il nome
// In JSON un punto si può scrivere anche { x, y } oppure "4,40;2"; un numero anche come testo all'italiana.
const TIPI_PARAMETRO = {
  punto: { schema: () => ({ type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }), unita: 'metri, [x, y]' },
  punti: { schema: par => ({ type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, minItems: par.min || 1 }), unita: 'metri, [[x, y], ...]' },
  distanza: { schema: () => ({ type: 'number', exclusiveMinimum: 0 }), unita: 'metri' },
  numero: { schema: () => ({ type: 'number' }) },
  angolo: { schema: () => ({ type: 'number' }), unita: 'gradi' },
  numeri: { schema: par => ({ type: 'array', items: { type: 'number' }, minItems: par.min || 1 }) },
  testo: { schema: () => ({ type: 'string' }) },
  scelta: { schema: par => ({ type: 'string', enum: par.valori }) },
  booleano: { schema: () => ({ type: 'boolean' }) },
  oggetti: { schema: () => ({ type: 'array', items: { type: 'string' }, minItems: 1 }), unita: 'id degli oggetti' },
  oggetto: { schema: () => ({ type: 'string' }), unita: 'id dell\'oggetto' },
  lucido: { schema: () => ({ type: 'string' }), unita: 'nome del lucido' }
};

// valoreLeggi(parametro, valore, doc, chiave) -> il valore in ordine, oppure lancia un errore per chi usa l'app
function valoreLeggi(par, v, doc, chiave) {
  const no = cosa => erroreUtente(`"${chiave}": ${cosa}`, 'argomento');
  const punto = x => {
    const p = typeof x === 'string' ? leggiPunto(x) : x && !Array.isArray(x) && typeof x === 'object' ? [x.x, x.y] : x;
    if (!ePunto(p)) throw no('serve un punto, per esempio [4.4, 2]');
    return [p[0], p[1]];
  };
  const numero = x => { const n = typeof x === 'string' ? leggiMisura(x) : x; if (!Number.isFinite(n)) throw no('serve un numero'); return n; };
  switch (par.tipo) {
    case 'punto': return punto(v);
    case 'punti': { if (!Array.isArray(v) || v.length < (par.min || 1)) throw no('servono almeno ' + conta(par.min || 1, 'punto', 'punti')); return v.map(punto); }
    case 'distanza': { const n = numero(v); if (!(n > (par.min || 0))) throw no('serve una misura maggiore di ' + misura(par.min || 0)); return n; }
    case 'numero': { const n = numero(v); if (par.min !== undefined && n < par.min) throw no('il minimo è ' + misura(par.min)); return n; }
    case 'angolo': return numero(v);
    case 'numeri': { if (!Array.isArray(v) || v.length < (par.min || 1)) throw no('serve un elenco di numeri'); return v.map(numero); }
    case 'testo': { if (typeof v !== 'string' || (!v.trim() && !par.facoltativo)) throw no('serve un testo'); return v; }
    case 'scelta': { const trovato = par.valori.find(x => x.toLowerCase() === String(v).toLowerCase()); if (!trovato) throw no('i valori ammessi sono ' + par.valori.join(', ')); return trovato; }
    case 'booleano': { if (typeof v !== 'boolean') throw no('serve true oppure false'); return v; }
    case 'oggetti': {
      const elenco = Array.isArray(v) ? v : [v];
      if (!elenco.length) throw no('serve almeno un oggetto');
      for (const id of elenco) if (!docOggetto(doc, id)) throw no('l\'oggetto ' + id + ' non esiste');
      return [...new Set(elenco)];
    }
    case 'oggetto': { if (!docOggetto(doc, v)) throw no('l\'oggetto ' + v + ' non esiste'); return v; }
    case 'lucido': { const l = docLucido(doc, v); if (!l) throw no('il lucido ' + v + ' non esiste'); return l.id; }
  }
  throw new Error('tipo di parametro sconosciuto: ' + par.tipo);
}

// argomentiControlla(comando, argomenti, doc) -> gli argomenti completi e in ordine. Un nome sbagliato o un valore che manca è un errore detto a parole.
function argomentiControlla(def, argomenti, doc) {
  const dati = argomenti || {}, parametri = def.parametri || {}, pronti = {};
  for (const chiave of Object.keys(dati)) if (!parametri[chiave]) throw erroreUtente(`${def.titolo}: il parametro "${chiave}" non esiste. Parametri: ${Object.keys(parametri).join(', ') || 'nessuno'}`, 'argomento');
  for (const [chiave, par] of Object.entries(parametri)) {
    const v = dati[chiave];
    if (v === undefined || v === null) {
      if (par.predefinito !== undefined) pronti[chiave] = par.predefinito;
      else if (!par.facoltativo) throw erroreUtente(`${def.titolo}: manca "${chiave}" (${par.descrizione})`, 'argomento');
    } else pronti[chiave] = valoreLeggi(par, v, doc, chiave);
  }
  return pronti;
}

// ---------- registro dei comandi ----------
// comando({
//   nome: 'linea',                 una parola minuscola: è il nome per il codice e per l'assistente
//   sigla: 'L', alias: ['LINE'],   ciò che si scrive nella riga di comando (vale anche il nome)
//   titolo: 'Linea', gruppo: 'disegna', icona: 'linea', ordine: 10,
//   solaLettura: false,            true se non cambia il disegno (zoom, misure): niente passo nel registro
//   tocco: false,                  true se si può usare a mano anche da tablet e telefono
//   subito: false,                 true se dalla riga di comando parte senza chiedere nulla, con i valori predefiniti
//   senzaPasso: false,             true per i pochi comandi che agiscono sul registro stesso (annulla, ripeti): esegui non riceve una transazione
//   parametri: { punti: { tipo: 'punti', descrizione: '...', min: 2 } },
//   aiuto: { breve, passi: [...], opzioni, esempio, attenzione },      breve, passi ed esempio sono dovuti
//   esegui(ctx, argomenti) { ... return { messaggio, creati: [id] } },   l'unico punto in cui il comando scrive
//   *guida(ctx) { ... }            facoltativa: il dialogo passo passo. Se manca, le richieste nascono dai parametri
// })
const COMANDI = {}, PAROLE = {};
function comando(def) {
  const no = cosa => { throw new Error('comando ' + (def.nome || '?') + ': ' + cosa); };
  if (!/^[a-z][a-z0-9-]*$/.test(def.nome || '')) no('il nome è una parola minuscola');
  if (COMANDI[def.nome]) no('già registrato');
  if (!GRUPPI[def.gruppo]) no('gruppo sconosciuto: ' + def.gruppo);
  if (!def.titolo || typeof def.esegui !== 'function') no('servono titolo ed esegui');
  if (!def.aiuto || !def.aiuto.breve || !Array.isArray(def.aiuto.passi) || !def.aiuto.esempio) no('servono i testi di aiuto: breve, passi, esempio');
  for (const [chiave, par] of Object.entries(def.parametri || {})) {
    if (!TIPI_PARAMETRO[par.tipo]) no(`parametro "${chiave}": tipo sconosciuto`);
    if (!par.descrizione) no(`parametro "${chiave}": manca la descrizione`);
    if (par.tipo === 'scelta' && !(Array.isArray(par.valori) && par.valori.length)) no(`parametro "${chiave}": mancano i valori`);
  }
  const pronto = { ordine: 100, solaLettura: false, tocco: false, alias: [], parametri: {}, ...def };
  for (const parola of [pronto.sigla, pronto.nome, ...pronto.alias].filter(Boolean).map(p => p.toUpperCase())) {
    if (PAROLE[parola] && PAROLE[parola] !== pronto.nome) no(`la parola ${parola} è già del comando ${PAROLE[parola]}`);
    PAROLE[parola] = pronto.nome;
  }
  return COMANDI[pronto.nome] = pronto;
}
// comandoTrova('L') o comandoTrova('linea') -> il comando, o undefined
const comandoTrova = parola => COMANDI[PAROLE[String(parola).trim().toUpperCase()]];
// comandiElenco() -> tutti, nell'ordine di gruppi e strumenti
const comandiElenco = () => Object.values(COMANDI).sort((a, b) => GRUPPI[a.gruppo].ordine - GRUPPI[b.gruppo].ordine || a.ordine - b.ordine || a.titolo.localeCompare(b.titolo, 'it'));

// ---------- descrizioni leggibili da una macchina ----------
// comandoSchema(comando) -> lo schema JSON dei suoi argomenti
function comandoSchema(def) {
  const properties = {}, required = [];
  for (const [chiave, par] of Object.entries(def.parametri)) {
    const tipo = TIPI_PARAMETRO[par.tipo];
    properties[chiave] = { ...tipo.schema(par), description: par.descrizione + (tipo.unita ? ' (' + tipo.unita + ')' : '') + (par.predefinito !== undefined ? '. Predefinito: ' + JSON.stringify(par.predefinito) : '') };
    if (!par.facoltativo && par.predefinito === undefined) required.push(chiave);
  }
  return { type: 'object', properties, required, additionalProperties: false };
}
// comandoDescrizione(comando) -> tutto ciò che serve a Guida, catalogo, suggerimenti e assistente, come dati semplici
function comandoDescrizione(def) {
  return { nome: def.nome, sigla: def.sigla || '', alias: def.alias, titolo: def.titolo, gruppo: def.gruppo, gruppoTitolo: GRUPPI[def.gruppo].titolo,
    esteso: def.gruppo + '.' + def.nome, strumento: (def.gruppo + '_' + def.nome).replace(/-/g, '_'), icona: def.icona || null,
    solaLettura: def.solaLettura, tocco: def.tocco, parametri: copia(def.parametri), schema: comandoSchema(def), aiuto: copia(def.aiuto), guida: 'comando-' + def.nome };
}
// comandiStrumenti(filtro) -> l'elenco degli strumenti per l'assistente: [{ name, description, input_schema }]
function comandiStrumenti(filtro = () => true) {
  return comandiElenco().filter(filtro).map(def => ({ name: comandoDescrizione(def).strumento,
    description: def.titolo + ': ' + def.aiuto.breve + (def.solaLettura ? ' Non modifica il disegno.' : ''), input_schema: comandoSchema(def) }));
}
// comandoDaStrumento('disegna_linea') -> il comando
const comandoDaStrumento = nome => comandiElenco().find(def => comandoDescrizione(def).strumento === nome || comandoDescrizione(def).esteso === nome);
// aiutoComando(comando) -> la voce della Guida di un comando, nella forma di 40-aiuto.js (titolo, breve e paragrafi)
function aiutoComando(def) {
  return { titolo: def.titolo + (def.sigla ? ' (' + def.sigla + ')' : ''), breve: def.aiuto.breve, come: def.aiuto.passi.map((p, i) => (i + 1) + '. ' + p).join(' '),
    opzioni: def.aiuto.opzioni, esempio: 'Nella riga di comando: ' + def.aiuto.esempio, attenzione: def.aiuto.attenzione, comando: def.nome };
}
// argomentiTesto(comando, argomenti) -> "0,00;0,00 4,40;0,00": gli argomenti come si scriverebbero nella riga di comando
function argomentiTesto(def, argomenti) {
  const scrivi = (par, v) => par.tipo === 'punto' ? scriviPunto(v) : par.tipo === 'punti' ? v.map(p => scriviPunto(p)).join(' ') : par.tipo === 'numeri' ? v.map(n => misura(n)).join(' ') : par.tipo === 'oggetti' ? conta(v.length, 'oggetto', 'oggetti')
    : typeof v === 'number' ? misura(v) : typeof v === 'boolean' ? (v ? 'sì' : 'no') : String(v);
  return Object.entries(def.parametri).filter(([chiave]) => argomenti[chiave] !== undefined).map(([chiave, par]) => scrivi(par, argomenti[chiave])).join(' ');
}

// ---------- esecuzione in un colpo ----------
// Chi può fare che cosa. Da tablet e telefono (lavoro.lettura) a mano si usano solo i comandi con tocco: true; l'assistente no,
// perché lavora in proposta. Con una proposta in attesa il disegno non si cambia: prima si accetta o si rifiuta.
function comandoAmmesso(lavoro, def, { fonte = 'codice', proposta = null } = {}) {
  if (lavoro.lettura && !def.tocco && !def.solaLettura && fonte !== 'assistente' && fonte !== 'codice') return 'Da tablet e telefono le modifiche passano dall\'assistente';
  const foglio = fonte !== 'assistente' && fonte !== 'codice' && tavVieta(lavoro, def);   // sul foglio di una tavola i comandi del modello non partono a mano
  if (foglio) return foglio;
  if (lavoro.registro.proposta && !proposta && !def.solaLettura) return 'C\'è una proposta in attesa: prima va accettata o rifiutata';
  return '';
}

// comandoEsegui(lavoro, 'linea', { punti: [[0,0],[4.4,0]] }, { fonte, proposta }) -> { ok: true, comando, messaggio, esito, passo }
//                                                                              oppure { ok: false, comando, errore, codice }
// Non lancia errori per ciò che dipende da chi chiama (comando sconosciuto, argomento sbagliato, lucido bloccato): li restituisce a parole.
// Con proposta: il comando lavora sulla copia della proposta e il disegno vero non cambia.
function comandoEsegui(lavoro, nome, argomenti = {}, { fonte = 'codice', proposta = null } = {}) {
  const def = comandoTrova(nome) || comandoDaStrumento(nome);
  if (!def) return { ok: false, comando: nome, errore: 'Comando sconosciuto: ' + nome, codice: 'sconosciuto' };
  const vietato = comandoAmmesso(lavoro, def, { fonte, proposta });
  if (vietato) return { ok: false, comando: def.nome, errore: vietato, codice: 'vietato' };
  const registro = proposta ? proposta.registro : lavoro.registro, doc = registro.doc, s = lavoro.sessione;
  try {
    const pronti = argomentiControlla(def, argomenti, doc);
    if (!def.solaLettura && !proposta && s.attiva()) s.termina();   // un comando guidato a metà si chiude prima di scriverne un altro
    const ctx = { lavoro, doc, registro, comando: def, fonte, proposta, selezione: lavoro.selezione, vista: lavoro.vista, di: testo => s.scrivi('nota', testo), t: null };
    let esito, passo = null;
    if (def.solaLettura || def.senzaPasso) esito = def.esegui(ctx, pronti);
    else passo = registro.esegui(def.titolo, t => { ctx.t = t; esito = def.esegui(ctx, pronti); }, { fonte });
    const testo = argomentiTesto(def, pronti), messaggio = esito && esito.messaggio || '';
    if (fonte === 'assistente') s.scrivi('assistente', (def.sigla || def.nome).toUpperCase() + (testo ? ' ' + testo : ''));
    if (messaggio) s.scrivi('esito', messaggio);
    return { ok: true, comando: def.nome, messaggio, esito: esito || {}, passo: passo ? passo.n : null };
  } catch (e) {
    if (!e.utente) throw e;
    return { ok: false, comando: def.nome, errore: e.message, codice: e.codice };
  }
}

// ---------- richieste: ciò che un comando guidato chiede ----------
// Dentro guida si scrive:   const p = yield chiedi.punto('Primo punto');
// Opzioni comuni: { da, opzioni, predefinito, facoltativo, anteprima }
//   da            il punto di partenza: serve alle coordinate relative, all'elastico a schermo, a ORTO e alle distanze date con un clic
//   opzioni       parole che si possono scrivere o toccare al posto del valore: la risposta è { opzione: 'Chiudi' }
//   predefinito   il valore di Invio a vuoto;   facoltativo: true   Invio a vuoto risponde null
//   agganci       false: il punto resta dove lo si indica, senza cercare spigoli e punti medi
//   anteprima     p => [oggetti]  ciò che si disegnerebbe con il cursore in p: si vede mentre il mouse si muove, non entra nel disegno
// Risposte: punto [x,y]; distanza, numero e angolo un numero; testo un testo; opzione la parola scelta;
//           selezione un elenco di id; oggetto { id, punto } (punto è null se l'id è stato scritto).
// ctx.esatto: true se l'ultimo punto è stato scritto come coordinate. Chi corregge i punti (il lato da muro) in quel caso li lascia come sono.
const chiedi = {
  punto: (messaggio, opz = {}) => ({ tipo: 'punto', messaggio, ...opz }),
  distanza: (messaggio, opz = {}) => ({ tipo: 'distanza', messaggio, ...opz }),
  numero: (messaggio, opz = {}) => ({ tipo: 'numero', messaggio, ...opz }),
  angolo: (messaggio, opz = {}) => ({ tipo: 'angolo', messaggio, ...opz }),
  testo: (messaggio, opz = {}) => ({ tipo: 'testo', messaggio, ...opz }),
  opzione: (messaggio, opzioni, opz = {}) => ({ tipo: 'opzione', messaggio, opzioni, ...opz }),
  selezione: (messaggio = 'Seleziona gli oggetti', opz = {}) => ({ tipo: 'selezione', messaggio, ...opz }),
  oggetto: (messaggio = 'Seleziona un oggetto', opz = {}) => ({ tipo: 'oggetto', messaggio, ...opz })
};

// Guida di un comando che non ne ha una sua: chiede i parametri uno dopo l'altro, poi esegue.
function* guidaDaParametri(ctx) {
  const argomenti = {};
  for (const [chiave, par] of Object.entries(ctx.comando.parametri)) {
    const invito = par.invito || par.descrizione, opz = { facoltativo: !!par.facoltativo, predefinito: par.predefinito };
    let v;
    if (par.tipo === 'punti') {
      v = [];
      for (;;) { const p = yield chiedi.punto(invito, { da: v[v.length - 1], facoltativo: v.length >= (par.min || 1) }); if (p === null) break; v.push(p); }
    } else if (par.tipo === 'scelta') v = yield chiedi.opzione(invito, par.valori, opz);
    else if (par.tipo === 'booleano') { const r = yield chiedi.opzione(invito, ['Sì', 'No'], { ...opz, predefinito: par.predefinito === undefined ? undefined : par.predefinito ? 'Sì' : 'No' }); v = r === null ? null : r === 'Sì'; }
    else if (par.tipo === 'oggetti') v = yield chiedi.selezione(invito, opz);
    else if (par.tipo === 'oggetto') { const r = yield chiedi.oggetto(invito, opz); v = r && r.id; }
    else if (par.tipo === 'numeri') { v = []; for (;;) { const n = yield chiedi.numero(invito, { facoltativo: v.length >= (par.min || 1) || !!par.facoltativo }); if (n === null) break; v.push(n); } if (!v.length) v = null; }
    else if (par.tipo === 'lucido') v = yield chiedi.testo(invito, opz);
    else v = yield chiedi[par.tipo](invito, opz);
    if (v !== null && v !== undefined) argomenti[chiave] = v;
  }
  ctx.esegui(argomenti);
}

// Guida di un comando con subito: true: nessuna domanda, si esegue con i valori predefiniti (annulla, ripeti).
function* guidaSubito(ctx) { ctx.esegui({}); }

// ---------- sessione: il motore dei comandi guidati ----------
// sessioneNuova(lavoro) -> s. È lo stato della riga di comando di un disegno aperto; la pagina lo mostra e gli passa ciò che arriva.
//   s.avvia('linea', { fonte })     comincia un comando (dalla tavolozza, da un menu, da un tasto)
//   s.riga('L 0;0 4,40;0')          una riga scritta e confermata con Invio; le parole separate da spazi si danno una alla volta
//   s.invio()                       Invio a vuoto: conferma, accetta il predefinito, chiude; senza comandi ripete l'ultimo
//   s.punto([x, y], idOggetto)      un clic nell'area di disegno
//   s.opzione('Chiudi')             un tocco su un'opzione
//   s.interrompi()                  Esc: chiude il comando in corso tenendo ciò che ha già scritto
//   s.termina()                     chiude tutto ciò che è in corso
//   s.attiva()                      -> { comando, richiesta } del comando in corso, o null
//   s.invito()                      -> il testo da mostrare prima del campo: "LINEA  Punto successivo [Chiudi/Annulla]:"
//   s.anteprima(cursore)            -> gli oggetti di anteprima della richiesta in corso
//   s.storia                        le righe già passate: { tipo: 'comando' | 'risposta' | 'esito' | 'errore' | 'nota' | 'assistente', testo }
//   s.scrivi(tipo, testo)           aggiunge una riga alla storia
//   s.cursore                       l'ultimo punto del mouse nel disegno, scritto dall'area: serve alla distanza data nella direzione del cursore
//   s.ascolta(fn)                   fn() a ogni cambiamento
function sessioneNuova(lavoro) {
  const ascoltatori = [], pila = [];
  const avvisa = () => { for (const fn of [...ascoltatori]) fn(); };
  const cima = () => pila.findLast(f => f.richiesta) || null;   // il comando in corso: l'ultimo partito che sta aspettando una risposta
  const s = {
    storia: [], ultimo: null, cursore: null,
    ascolta(fn) { ascoltatori.push(fn); return () => ascoltatori.splice(ascoltatori.indexOf(fn), 1); },
    scrivi(tipo, testo) { s.storia.push({ tipo, testo }); if (s.storia.length > 300) s.storia.shift(); avvisa(); },
    attiva() { const f = cima(); return f ? { comando: f.def, richiesta: f.richiesta } : null; },
    invito() {
      const f = cima();
      if (!f) return 'Comando:';
      const q = f.richiesta, opzioni = q.opzioni && q.opzioni.length ? ' [' + q.opzioni.join('/') + ']' : '';
      const pre = q.predefinito === undefined || q.predefinito === null ? '' : ' <' + (typeof q.predefinito === 'number' ? misura(q.predefinito) : ePunto(q.predefinito) ? scriviPunto(q.predefinito) : q.predefinito) + '>';
      const quanti = q.tipo === 'selezione' ? ' (' + conta(lavoro.selezione.quanti(), 'selezionato', 'selezionati') + ', Invio per confermare)' : '';
      return f.def.titolo.toUpperCase() + '  ' + q.messaggio + opzioni + pre + quanti + ':';
    },
    anteprima(cursore) {
      const f = cima();
      if (!f || !cursore || !['punto', 'distanza', 'angolo'].includes(f.richiesta.tipo)) return [];
      if (f.richiesta.anteprima) { try { return f.richiesta.anteprima(cursore) || []; } catch (e) { return []; } }
      return f.richiesta.da ? [{ tipo: 'linea', da: f.richiesta.da, a: cursore }] : [];
    },

    avvia(nome, { fonte = 'codice' } = {}) {
      const def = comandoTrova(nome);
      if (!def) { s.scrivi('errore', 'Comando sconosciuto: ' + nome); return false; }
      const posto = tavAlPosto(lavoro, def);   // sul foglio, con una finestra scelta, Sposta, Copia, Ruota, Scala e Cancella valgono per lei
      if (posto) { if (!s.avvia('finestratavola', { fonte })) return false; s.opzione(posto); return true; }
      const vietato = comandoAmmesso(lavoro, def, { fonte });
      if (vietato) { s.scrivi('errore', vietato); return false; }
      if (!def.solaLettura) s.termina();   // un comando che scrive chiude quello in corso; uno di sola lettura (zoom, misure) gli passa sopra e poi lo lascia riprendere
      const f = { def, fonte, t: null, richiesta: null, ultimoPunto: null };
      f.ctx = { lavoro, doc: lavoro.doc, registro: lavoro.registro, comando: def, fonte, proposta: null, selezione: lavoro.selezione, vista: lavoro.vista, di: testo => s.scrivi('nota', testo),
        // la transazione del comando guidato si apre alla prima scrittura e si chiude quando il comando finisce: un comando, un passo
        get t() {
          if (def.solaLettura || def.senzaPasso) throw new Error(def.nome + ' non ha una transazione');
          return f.t || (f.t = lavoro.registro.apri(def.titolo, { fonte }));
        },
        // esegui(argomenti): la stessa funzione del comando in un colpo, dentro il passo di questo comando guidato.
        // Se gli argomenti non vanno o il lucido è bloccato lo dice nella riga di comando, non scrive nulla e risponde null: il dialogo continua.
        esegui(argomenti, { zitto = false } = {}) {
          const segno = f.t ? f.t.ops.length : 0;
          try {
            const esito = lavoro.registro.insieme(() => def.esegui(f.ctx, argomentiControlla(def, argomenti, lavoro.doc))) || {};
            if (esito.messaggio && !zitto) s.scrivi('esito', esito.messaggio);
            return esito;
          } catch (e) {
            if (f.t) f.t.tornaA(segno);
            if (!e.utente) throw e;
            s.scrivi('errore', e.message);
            return null;
          }
        } };
      pila.push(f);
      s.ultimo = def.nome;
      s.scrivi('comando', def.titolo.toUpperCase());
      f.gen = (def.subito ? guidaSubito : def.guida || guidaDaParametri).call(def, f.ctx);
      avanti(f, undefined);
      return true;
    },
    interrompi() { const f = cima(); if (!f) return false; chiudi(f, true); s.scrivi('nota', f.def.titolo + ': interrotto'); return true; },
    termina() { while (pila.length) chiudi(pila[pila.length - 1], true); },

    riga(testo) {
      const riga = String(testo).trim();
      if (!riga) return void s.invio();
      const f = cima();
      if (f && f.richiesta.tipo === 'testo' && !opzioneDi(f.richiesta, riga)) { s.scrivi('risposta', riga); return void rispondi(f, riga); }
      if (f && / /.test(riga) && (f.richiesta.opzioni || []).some(o => o.toLowerCase() === riga.toLowerCase())) return void s.opzione(riga);   // un'opzione di più parole
      for (const parola of riga.split(/\s+/)) parolaData(parola);
    },
    invio() {
      const f = cima();
      if (!f) { if (s.ultimo) s.avvia(s.ultimo, { fonte: 'riga' }); return; }
      const q = f.richiesta;
      if (q.tipo === 'selezione') {
        const scelti = lavoro.selezione.elenco();
        if (scelti.length || q.facoltativo) return void rispondi(f, scelti);
        return void s.scrivi('errore', 'Nessun oggetto selezionato: fai clic sugli oggetti, poi Invio');
      }
      if (q.predefinito !== undefined && q.predefinito !== null) return void rispondi(f, q.predefinito);
      if (q.facoltativo) return void rispondi(f, null);
      s.scrivi('errore', 'Serve una risposta: ' + q.messaggio + '. Esc per interrompere');
    },
    punto(p, idOggetto = null) {
      const f = cima();
      if (!f) return false;
      const q = f.richiesta;
      if (q.tipo === 'punto') { f.ctx.esatto = false; s.scrivi('risposta', scriviPunto(p)); rispondi(f, p); }
      else if (q.tipo === 'distanza' && q.da) rispondiNumero(f, pDist(q.da, p));
      else if (q.tipo === 'angolo' && q.da) rispondiNumero(f, pAngolo(q.da, p));
      else if (q.tipo === 'oggetto') { if (idOggetto) rispondi(f, { id: idOggetto, punto: p }); else s.scrivi('errore', 'Nessun oggetto in quel punto'); }
      else return false;
      return true;
    },
    opzione(nome) {
      const f = cima(), trovata = f && opzioneDi(f.richiesta, nome);
      if (trovata) { s.scrivi('risposta', trovata); rispondi(f, f.richiesta.tipo === 'opzione' ? trovata : { opzione: trovata }); }
      return !!trovata;
    }
  };

  // opzioneDi(richiesta, 'c') -> 'Chiudi': la parola intera o il suo inizio, purché indichi una sola opzione
  function opzioneDi(q, parola) {
    const cercata = String(parola).toLowerCase(), tutte = q.opzioni || [], inizi = tutte.filter(o => o.toLowerCase().startsWith(cercata));
    return tutte.find(o => o.toLowerCase() === cercata) || (inizi.length === 1 ? inizi[0] : null);
  }
  function rispondiNumero(f, n) {
    const q = f.richiesta;
    if (q.tipo === 'distanza' && !(n > 0)) return void s.scrivi('errore', 'Serve una misura maggiore di zero');
    if (q.min !== undefined && n < q.min) return void s.scrivi('errore', 'Il minimo è ' + misura(q.min));
    s.scrivi('risposta', misura(n));
    rispondi(f, n);
  }
  // una parola scritta nella riga di comando: prima un'opzione, poi un valore del tipo richiesto, poi il nome di un altro comando
  function parolaData(parola) {
    const f = cima();
    if (!f) return void s.avvia(parola, { fonte: 'riga' });
    const q = f.richiesta, scelta = opzioneDi(q, parola);
    if (scelta) return void s.opzione(scelta);
    if (q.tipo === 'punto') {
      const base = q.da || f.ultimoPunto, p = leggiPunto(parola, base), passo = leggiMisura(parola);
      f.ctx.esatto = !!p;
      if (p) { s.scrivi('risposta', parola); return void rispondi(f, p); }
      // una misura sola, con un punto di partenza: quel tanto nella direzione del cursore
      if (passo > 0 && base && s.cursore && !pUguali(base, s.cursore)) { s.scrivi('risposta', parola); return void rispondi(f, pPolare(base, passo, pAngolo(base, s.cursore))); }
    } else if (q.tipo === 'distanza' || q.tipo === 'numero' || q.tipo === 'angolo') {
      const n = q.tipo === 'angolo' ? leggiAngolo(parola) : leggiMisura(parola), p = q.da && leggiPunto(parola, q.da);
      if (!Number.isNaN(n)) return void rispondiNumero(f, n);
      if (p && q.tipo !== 'numero') return void rispondiNumero(f, q.tipo === 'angolo' ? pAngolo(q.da, p) : pDist(q.da, p));
    } else if (q.tipo === 'oggetto') {
      if (docOggetto(lavoro.doc, parola)) return void rispondi(f, { id: parola, punto: null });
    } else if (q.tipo === 'selezione') {
      if (/^tutt[oi]$/i.test(parola)) return void lavoro.selezione.solo(lavoro.doc.oggetti.filter(o => lucidoUsabile(lavoro.doc, o, false)).map(o => o.id));
      if (docOggetto(lavoro.doc, parola)) return void lavoro.selezione.aggiungi([parola]);
    } else if (q.tipo === 'testo') { s.scrivi('risposta', parola); return void rispondi(f, parola); }
    if (comandoTrova(parola)) return void s.avvia(parola, { fonte: 'riga' });
    s.scrivi('errore', { punto: 'Punto non valido: scrivi x;y, per esempio 4,40;2, oppure @1;0 dall\'ultimo punto', distanza: 'Misura non valida: scrivi un numero, per esempio 0,10',
      numero: 'Numero non valido', angolo: 'Angolo non valido: scrivi i gradi, per esempio 45', oggetto: 'Oggetto non trovato: ' + parola, selezione: 'Oggetto non trovato: ' + parola,
      opzione: 'Scegli fra ' + (q.opzioni || []).join(', ') }[q.tipo]);
  }
  function rispondi(f, valore) {
    if (f.richiesta.tipo === 'punto' && ePunto(valore)) f.ultimoPunto = valore;
    avanti(f, valore);
  }
  // fa proseguire il comando fino alla prossima richiesta, o fino alla fine
  function avanti(f, valore) {
    let passo;
    try { passo = f.gen.next(valore); }
    catch (e) {
      chiudi(f, false, true);
      if (!e.utente) { s.scrivi('errore', f.def.titolo + ': errore del programma, il comando è stato annullato'); throw e; }
      return void s.scrivi('errore', e.message);
    }
    if (passo.done) return void chiudi(f, false);
    if (!passo.value || !chiedi[passo.value.tipo]) { chiudi(f, false, true); throw new Error(f.def.nome + ': guida ha chiesto qualcosa che non è una richiesta'); }
    f.richiesta = passo.value;
    avvisa();
  }
  // chiude un comando: lo toglie dalla pila e registra il suo passo. Con disfa = true ciò che aveva scritto viene tolto.
  function chiudi(f, interrotto, disfa = false) {
    const posto = pila.indexOf(f);
    if (posto < 0) return;
    pila.splice(posto, 1);
    if (interrotto) { try { f.gen.return(); } catch (e) { disfa = true; } }
    if (f.t) { if (disfa) lavoro.registro.abbandona(f.t); else lavoro.registro.chiudi(f.t); }
    avvisa();
  }
  return s;
}
