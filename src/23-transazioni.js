// TRANSAZIONI: l'unico modo di cambiare un disegno. Nucleo, senza pagina.
//   operazione    il cambiamento più piccolo, sempre invertibile (opApplica)
//   transazione   una serie di operazioni che vale come un passo solo (registro.esegui)
//   registro      i passi fatti, da annullare e ripetere
//   proposta      una serie di passi provata su una copia del disegno: diventa vera solo con accetta(), ed è un solo passo di annulla
// Tavolozza, riga di comando e assistente passano tutti da qui (docs/contratti.md, sezione E).

// erroreUtente('Il lucido MURI è bloccato') -> un errore il cui messaggio è scritto per chi usa l'app: va mostrato così com'è.
// Gli altri errori sono guasti del codice.
function erroreUtente(messaggio, codice = 'no') { return Object.assign(new Error(messaggio), { utente: true, codice }); }

// ---------- operazioni ----------
// su: 'oggetti' | 'lucidi' | 'tavole' | 'sottofondi'
// { su, fa: 'aggiungi', voce, indice }     voce ha già il suo id; indice = posto nell'elenco (in fondo se manca)
// { su, fa: 'togli', id }
// { su, fa: 'cambia', id, campi }          un campo a undefined viene tolto
// { su: 'blocchi', fa: 'aggiungi' | 'togli' | 'cambia', ... }               come sopra; l'id di un blocco è il suo nome
// { su: 'doc', fa: 'cambia', campi }                                        nome, corrente, scala
// opApplica(doc, operazione) -> l'operazione inversa. Le voci non si modificano mai sul posto: una voce cambiata è un oggetto nuovo.
function opApplica(doc, op) {
  const metti = (vecchia, campi) => { const nuova = { ...vecchia }; for (const [k, v] of Object.entries(campi)) if (v === undefined) delete nuova[k]; else nuova[k] = v; return nuova; };
  const prima = (vecchia, campi) => Object.fromEntries(Object.keys(campi).map(k => [k, vecchia[k]]));
  let inversa, toccato;
  if (op.su === 'doc') {
    inversa = { su: 'doc', fa: 'cambia', campi: prima(doc, op.campi) };
    for (const [k, v] of Object.entries(op.campi)) if (v === undefined) delete doc[k]; else doc[k] = v;
  } else if (op.su === 'blocchi') {
    const nome = op.fa === 'aggiungi' ? op.voce.nome : op.id, vecchio = doc.blocchi[nome];
    if ((op.fa === 'aggiungi') === !!vecchio) throw new Error('blocco ' + nome + (vecchio ? ' già presente' : ' assente'));
    if (op.fa === 'aggiungi') { doc.blocchi[nome] = op.voce; inversa = { su: 'blocchi', fa: 'togli', id: nome }; }
    else if (op.fa === 'togli') { delete doc.blocchi[nome]; inversa = { su: 'blocchi', fa: 'aggiungi', voce: vecchio }; }
    else { doc.blocchi[nome] = metti(vecchio, op.campi); inversa = { su: 'blocchi', fa: 'cambia', id: nome, campi: prima(vecchio, op.campi) }; }
  } else {
    const elenco = doc[op.su];
    if (!Array.isArray(elenco)) throw new Error('operazione su ' + op.su);
    const id = op.fa === 'aggiungi' ? op.voce.id : op.id, posto = op.su === 'oggetti' ? docPosto(doc, id) : elenco.findIndex(v => v.id === id);
    if ((op.fa === 'aggiungi') === (posto >= 0)) throw new Error(op.su + ': ' + id + (posto >= 0 ? ' già presente' : ' assente'));
    if (op.fa === 'aggiungi') {
      elenco.splice(op.indice === undefined ? elenco.length : op.indice, 0, toccato = op.voce);
      const numero = Number((/(\d+)$/.exec(id) || [0, 0])[1]);
      if (numero >= doc.prossimo) doc.prossimo = numero + 1;   // un id non si ripete mai
      inversa = { su: op.su, fa: 'togli', id };
    } else if (op.fa === 'togli') { inversa = { su: op.su, fa: 'aggiungi', voce: toccato = elenco[posto], indice: posto }; elenco.splice(posto, 1); }
    else { inversa = { su: op.su, fa: 'cambia', id, campi: prima(elenco[posto], op.campi) }; elenco[posto] = toccato = metti(elenco[posto], op.campi); }
  }
  docToccato(doc, op, toccato);
  return inversa;
}

// ---------- transazione ----------
// Chi scrive un comando non costruisce operazioni a mano: usa i gesti della transazione, che controllano e spiegano.
//   t.aggiungi({ tipo: 'linea', da, a })    -> id     (sul lucido corrente, se non ne indica uno)
//   t.cambia(id, { a: [4, 0] })      t.togli(id)
//   t.lucido.aggiungi({ nome })  -> id       t.lucido.cambia(id, campi)       t.lucido.togli(id)
//   t.blocco.aggiungi({ nome, base, oggetti })      t.blocco.cambia(nome, { oggetti })      t.blocco.togli(nome)
//   t.tavola.aggiungi({ nome, formato, scala }) -> id     t.tavola.cambia(id, campi)     t.tavola.togli(id)
//   t.sottofondo.aggiungi({ genere, allegato, pos }) -> id     t.sottofondo.cambia(id, campi)     t.sottofondo.togli(id)
//   t.documento({ corrente: idLucido })      nome, corrente, scala
function transazione(doc, nome) {
  const scrivibile = idLucido => {
    const l = docLucido(doc, idLucido);
    if (!l) throw erroreUtente('Il lucido ' + idLucido + ' non esiste');
    if (l.bloccato) throw erroreUtente('Il lucido ' + l.nome + ' è bloccato', 'bloccato');
    return l;
  };
  const oggetto = id => { const o = docOggetto(doc, id); if (!o) throw erroreUtente('L\'oggetto ' + id + ' non esiste'); scrivibile(o.lucido); return o; };
  const blocco = b => { try { const pronto = bloccoControlla(b), via = oggetti => oggetti.map(senzaLegami); return { ...pronto, oggetti: via(pronto.oggetti), ...(pronto.dettagli ? { dettagli: Object.fromEntries(Object.entries(pronto.dettagli).map(([k, v]) => [k, via(v)])) } : {}) }; }   // dentro un blocco nessuno segue oggetti del disegno
    catch (e) { throw erroreUtente(e.message); } };
  const valido = o => { try { return oggettoControlla(o); } catch (e) { throw erroreUtente(e.message); } };
  const lucido = id => { const l = doc.lucidi.find(v => v.id === id); if (!l) throw erroreUtente('Il lucido ' + id + ' non esiste'); return l; };
  const nomeLibero = (nome, tranne) => {
    if (typeof nome !== 'string' || !nome.trim()) throw erroreUtente('Il lucido deve avere un nome');
    if (doc.lucidi.some(l => l.id !== tranne && l.nome.toLowerCase() === nome.trim().toLowerCase())) throw erroreUtente('Esiste già un lucido ' + nome.trim());
    return nome.trim();
  };
  const stileLucido = campi => {
    if (campi.colore !== undefined && !INCHIOSTRI.includes(campi.colore) && !/^#[0-9a-f]{6}$/i.test(campi.colore)) throw erroreUtente('Colore non valido: ' + campi.colore);
    if (campi.tipoLinea !== undefined && !TIPI_LINEA.includes(campi.tipoLinea)) throw erroreUtente('Tipo di linea non valido: ' + campi.tipoLinea);
    if (campi.penna !== undefined && !(campi.penna > 0)) throw erroreUtente('Penna non valida');
  };
  const t = {
    doc, nome, ops: [], inverse: [], chiusa: false,
    op(op) {
      if (t.chiusa) throw new Error('transazione già chiusa');
      const inversa = opApplica(doc, op);
      t.ops.push(op); t.inverse.unshift(inversa);
      return op;
    },
    aggiungi(dati) {
      const o = valido({ lucido: doc.corrente, ...dati, id: docIdNuovo(doc, 'o') });
      o.lucido = scrivibile(o.lucido).id;
      t.op({ su: 'oggetti', fa: 'aggiungi', voce: o });
      return o.id;
    },
    cambia(id, campi) {
      const o = oggetto(id);
      if ('id' in campi || 'tipo' in campi) throw new Error('id e tipo di un oggetto non si cambiano');
      const nuovo = valido({ ...o, ...campi });
      if (campi.lucido !== undefined) campi = { ...campi, lucido: scrivibile(campi.lucido).id };
      t.op({ su: 'oggetti', fa: 'cambia', id, campi: Object.fromEntries(Object.keys(campi).map(k => [k, k === 'lucido' ? campi.lucido : nuovo[k]])) });
    },
    togli(id) { oggetto(id); t.op({ su: 'oggetti', fa: 'togli', id }); },
    lucido: {
      aggiungi(dati) {
        stileLucido(dati);
        const voce = { colore: 'nero', tipoLinea: 'continua', penna: 0.25, visibile: true, bloccato: false, ...dati, nome: nomeLibero(dati.nome), id: docIdNuovo(doc, 'l') };
        t.op({ su: 'lucidi', fa: 'aggiungi', voce });
        return voce.id;
      },
      cambia(id, campi) {
        lucido(id); stileLucido(campi);
        if ('id' in campi) throw new Error('l\'id di un lucido non si cambia');
        t.op({ su: 'lucidi', fa: 'cambia', id, campi: campi.nome === undefined ? campi : { ...campi, nome: nomeLibero(campi.nome, id) } });
      },
      togli(id) {
        const l = lucido(id), sopra = doc.oggetti.filter(o => o.lucido === id).length;
        if (doc.corrente === id) throw erroreUtente('Il lucido corrente non si elimina: prima scegline un altro');
        if (sopra) throw erroreUtente('Il lucido ' + l.nome + ' contiene ' + conta(sopra, 'oggetto', 'oggetti') + ': prima vanno spostati o cancellati');
        t.op({ su: 'lucidi', fa: 'togli', id });
      }
    },
    blocco: {
      aggiungi(dati) {
        if (typeof dati.nome !== 'string' || !dati.nome.trim()) throw erroreUtente('Il blocco deve avere un nome');
        if (doc.blocchi[dati.nome]) throw erroreUtente('Esiste già un blocco ' + dati.nome);
        t.op({ su: 'blocchi', fa: 'aggiungi', voce: blocco({ base: [0, 0], ...dati, oggetti: dati.oggetti || [] }) });
        return dati.nome;
      },
      cambia(nome, campi) {   // un campo undefined si toglie; gli inserimenti restano dove sono e prendono il disegno nuovo
        const vecchio = doc.blocchi[nome];
        if (!vecchio) throw erroreUtente('Il blocco ' + nome + ' non esiste');
        if ('nome' in campi && campi.nome !== nome) throw new Error('il nome di un blocco non si cambia');
        const nuovo = blocco({ ...vecchio, ...campi });
        t.op({ su: 'blocchi', fa: 'cambia', id: nome, campi: Object.fromEntries(Object.keys(campi).map(k => [k, nuovo[k]])) });
      },
      togli(nome) {
        if (!doc.blocchi[nome]) throw erroreUtente('Il blocco ' + nome + ' non esiste');
        if (doc.oggetti.some(o => o.tipo === 'inserimento' && o.blocco === nome)) throw erroreUtente('Il blocco ' + nome + ' è usato nel disegno');
        t.op({ su: 'blocchi', fa: 'togli', id: nome });
      }
    },
    tavola: {
      aggiungi(dati) {
        const voce = tavControlla({ nome: 'Tavola ' + (doc.tavole.length + 1), scala: doc.scala, ...dati, id: docIdNuovo(doc, 't') });
        t.op({ su: 'tavole', fa: 'aggiungi', voce });
        return voce.id;
      },
      cambia(id, campi) {
        const vecchia = doc.tavole.find(v => v.id === id);
        if (!vecchia) throw erroreUtente('La tavola ' + id + ' non esiste');
        const nuova = tavControlla({ ...vecchia, ...campi });   // la forma resta sempre in ordine, chiunque scriva
        t.op({ su: 'tavole', fa: 'cambia', id, campi: Object.fromEntries(Object.keys(campi).map(k => [k, nuova[k]])) });
      },
      togli(id) { if (!doc.tavole.some(v => v.id === id)) throw erroreUtente('La tavola ' + id + ' non esiste'); t.op({ su: 'tavole', fa: 'togli', id }); },
      sposta(id, indice) {   // l'ordine delle tavole è quello dell'elenco
        const voce = doc.tavole.find(v => v.id === id);
        if (!voce) throw erroreUtente('La tavola ' + id + ' non esiste');
        t.op({ su: 'tavole', fa: 'togli', id }); t.op({ su: 'tavole', fa: 'aggiungi', voce, indice });
      }
    },
    // sottofondi: riferimenti esterni messi sotto il modello (docs/contratti.md, sezione C). Il contenuto sta negli allegati dell'archivio.
    sottofondo: {
      aggiungi(dati) {
        if (!GENERI_SOTTOFONDO.includes(dati.genere)) throw erroreUtente('Sottofondo: genere non valido');
        const voce = sottofondoControlla({ lucido: doc.corrente, ...dati, id: docIdNuovo(doc, 's') });
        if (!docLucido(doc, voce.lucido)) throw erroreUtente('Il lucido ' + voce.lucido + ' non esiste');
        t.op({ su: 'sottofondi', fa: 'aggiungi', voce });
        return voce.id;
      },
      cambia(id, campi) {
        const vecchio = doc.sottofondi.find(v => v.id === id);
        if (!vecchio) throw erroreUtente('Il sottofondo ' + id + ' non esiste');
        sottofondoControlla({ ...vecchio, ...campi });
        t.op({ su: 'sottofondi', fa: 'cambia', id, campi });
      },
      togli(id) { if (!doc.sottofondi.some(v => v.id === id)) throw erroreUtente('Il sottofondo ' + id + ' non esiste'); t.op({ su: 'sottofondi', fa: 'togli', id }); }
    },
    documento(campi) {
      for (const k of Object.keys(campi)) if (!['nome', 'corrente', 'scala'].includes(k)) throw new Error('documento: il campo ' + k + ' non si cambia da qui');
      if (campi.corrente !== undefined) lucido(campi.corrente);
      if (campi.nome !== undefined && !String(campi.nome).trim()) throw erroreUtente('Il disegno deve avere un nome');
      if (campi.scala !== undefined && !(campi.scala > 0)) throw erroreUtente('Scala non valida');
      t.op({ su: 'doc', fa: 'cambia', campi });
    },
    // tornaA(n): toglie le operazioni fatte dopo le prime n (n = t.ops.length preso prima di un tentativo).   disfa(): le toglie tutte e chiude
    tornaA(n) { while (t.ops.length > n) { t.ops.pop(); opApplica(doc, t.inverse.shift()); } },
    disfa() { t.tornaA(0); t.chiusa = true; }
  };
  return t;
}

// ---------- registro ----------
// DOPO_PASSO: funzioni (doc, passo) -> { cambiato, avvisi } chiamate ogni volta che un passo si chiude, dopo gli ascoltatori. Servono agli
// oggetti che ne seguono altri: aggiungono le loro operazioni in coda allo stesso passo. Gli avvisi arrivano a chi ascolta con l'evento 'vivo'.
const DOPO_PASSO = [];
// SEGUE.nomeTipo = (cx, oggetto) -> { campi, avviso } o null: come si rifà un oggetto che ne segue altri (32-disegno-segue.js)
const SEGUE = {};
// registroNuovo(doc) -> il registro di un disegno aperto.
//   r.esegui('Linea', t => { t.aggiungi(...) })    un passo; se la funzione lancia un errore il disegno torna com'era. Restituisce il passo, o null se non è cambiato nulla
//   r.apri('Linea') -> t ... r.chiudi(t)           lo stesso, per un comando guidato che scrive un po' alla volta; r.abbandona(t) lo disfa
//   r.annulla()   r.ripeti()                       -> il passo annullato o ripetuto, o null
//   r.fatti, r.rifare                              i passi: { n, nome, fonte, quando, ops, inverse }
//   r.ascolta(fn)                                  fn({ tipo: 'passo' | 'annulla' | 'ripeti' | 'vivo' | 'proposta', passo, proposta })
function registroNuovo(doc, { limite = 200 } = {}) {
  const ascoltatori = [];
  const r = {
    doc, fatti: [], rifare: [], aperta: null, proposta: null, contatore: 0, zitto: 0, arretrato: false, taciuti: [],
    ascolta(fn) { ascoltatori.push(fn); return () => ascoltatori.splice(ascoltatori.indexOf(fn), 1); },
    avvisa(evento) { if (evento.tipo === 'vivo' && r.zitto) { r.arretrato = true; r.taciuti.push(...(evento.avvisi || [])); return; } for (const fn of [...ascoltatori]) fn(evento); },
    // insieme(fn): le operazioni fatte da fn danno una notizia 'vivo' sola, alla fine, con tutti gli avvisi
    insieme(fn) { r.zitto++; try { return fn(); } finally { r.zitto--; if (!r.zitto && r.arretrato) { const avvisi = r.taciuti; r.arretrato = false; r.taciuti = []; r.avvisa({ tipo: 'vivo', ...(avvisi.length ? { avvisi } : {}) }); } } },
    apri(nome, { fonte = 'codice' } = {}) {
      if (r.aperta) throw new Error('c\'è già una transazione aperta: ' + r.aperta.nome);
      const t = transazione(doc, nome), op = t.op;
      t.fonte = fonte;
      t.op = o => { const fatta = op(o); r.avvisa({ tipo: 'vivo' }); return fatta; };
      return r.aperta = t;
    },
    chiudi(t) {
      if (r.aperta !== t) throw new Error('questa transazione non è quella aperta');
      r.aperta = null; t.chiusa = true;
      if (!t.ops.length) return null;
      const passo = { n: ++r.contatore, nome: t.nome, fonte: t.fonte, quando: Date.now(), ops: t.ops, inverse: t.inverse };
      r.fatti.push(passo); r.rifare = [];
      if (r.fatti.length > limite) r.fatti.shift();
      r.avvisa({ tipo: 'passo', passo });
      const dopo = DOPO_PASSO.map(fn => fn(doc, passo)), avvisi = dopo.flatMap(x => x.avvisi);
      if (avvisi.length) passo.avvisi = avvisi;
      if (avvisi.length || dopo.some(x => x.cambiato)) r.avvisa({ tipo: 'vivo', avvisi });
      return passo;
    },
    abbandona(t) { if (r.aperta === t) r.aperta = null; const cera = t.ops.length > 0; t.disfa(); if (cera) r.avvisa({ tipo: 'vivo' }); },
    esegui(nome, fn, opzioni) {
      const t = r.apri(nome, opzioni);
      r.zitto++;   // mille operazioni di un comando sono una notizia sola: quella del passo
      try { fn(t); } catch (e) { r.zitto--; r.arretrato = false; r.abbandona(t); throw e; }
      r.zitto--; r.arretrato = false;
      return r.chiudi(t);
    },
    annulla() {
      if (r.aperta) throw new Error('transazione aperta');
      const passo = r.fatti.pop();
      if (!passo) return null;
      for (const inversa of passo.inverse) opApplica(doc, inversa);
      r.rifare.push(passo);
      r.avvisa({ tipo: 'annulla', passo });
      return passo;
    },
    ripeti() {
      if (r.aperta) throw new Error('transazione aperta');
      const passo = r.rifare.pop();
      if (!passo) return null;
      for (const op of passo.ops) opApplica(doc, op);
      r.fatti.push(passo);
      r.avvisa({ tipo: 'ripeti', passo });
      return passo;
    }
  };
  return r;
}

// ---------- proposte ----------
// propostaApri(registro, { titolo, fonte }) -> p. Il disegno vero non cambia: i passi si provano su una copia.
//   p.doc                      la copia, con i passi già applicati: i comandi in proposta leggono e scrivono qui
//   p.registro                 il registro della copia: p.registro.esegui(...), e anche annulla() dell'ultimo passo della proposta
//   p.operazioni()             quante operazioni contiene
//   p.differenze()             { aggiunti: [oggetti], tolti: [oggetti], cambiati: [{ prima, dopo }], altro: { lucidi, blocchi, tavole, sottofondi, doc } }
//   p.accetta() -> passo       tutto entra nel disegno vero come UN solo passo di annulla, con il titolo della proposta
//   p.rifiuta()                la copia si butta, il disegno non è mai cambiato
//   p.stato                    'aperta' | 'accettata' | 'rifiutata'
// Una proposta alla volta per disegno: registro.proposta è quella aperta, o null. Dopo una ricarica la rimette a posto 68-attesa.js.
function propostaApri(r, { titolo = 'Proposta', fonte = 'assistente' } = {}) {
  if (r.proposta) throw erroreUtente('C\'è già una proposta in attesa: va accettata o rifiutata', 'proposta');
  if (r.aperta) throw new Error('transazione aperta');
  const doc = docCopia(r.doc), base = docRevisione(r.doc);
  const p = {
    titolo, fonte, doc, registro: registroNuovo(doc), stato: 'aperta', creata: Date.now(),
    operazioni: () => p.registro.fatti.reduce((n, passo) => n + passo.ops.length, 0),
    superata: () => docRevisione(r.doc) !== base,
    differenze() {
      const toccati = new Set(), altro = { lucidi: 0, blocchi: 0, tavole: 0, sottofondi: 0, doc: 0 }, d = { aggiunti: [], tolti: [], cambiati: [], altro };
      for (const passo of p.registro.fatti) for (const op of passo.ops) { if (op.su === 'oggetti') toccati.add(op.fa === 'aggiungi' ? op.voce.id : op.id); else altro[op.su]++; }
      for (const id of toccati) {
        const prima = docOggetto(r.doc, id), dopo = docOggetto(doc, id);
        if (!prima && dopo) d.aggiunti.push(dopo);
        else if (prima && !dopo) d.tolti.push(prima);
        else if (prima && dopo && JSON.stringify(prima) !== JSON.stringify(dopo)) d.cambiati.push({ prima, dopo });
      }
      return d;
    },
    accetta() {
      if (p.stato !== 'aperta') throw new Error('proposta già ' + p.stato);
      if (p.registro.aperta) throw new Error('transazione aperta nella proposta');
      if (p.superata()) throw erroreUtente('Il disegno è cambiato dopo la proposta: va preparata di nuovo', 'superata');
      const passo = r.esegui(titolo, t => { for (const fatto of p.registro.fatti) for (const op of fatto.ops) t.op(op); }, { fonte });
      p.stato = 'accettata'; r.proposta = null;
      r.avvisa({ tipo: 'proposta', proposta: p });
      return passo;
    },
    rifiuta() {
      if (p.stato !== 'aperta') return;
      p.stato = 'rifiutata'; r.proposta = null;
      r.avvisa({ tipo: 'proposta', proposta: p });
    }
  };
  p.registro.ascolta(() => r.avvisa({ tipo: 'proposta', proposta: p }));
  r.proposta = p;
  r.avvisa({ tipo: 'proposta', proposta: p });
  return p;
}
