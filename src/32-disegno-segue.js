// SEGUE: gli oggetti che ne seguono altri. Motore, senza pagina: si prova con node (prove/disegno-tratteggi.test.mjs, prove/disegno-quote.test.mjs).
// Un oggetto porta i suoi legami nel campo facoltativo "segue" (docs/contratti.md, C2): { nome del legame: [id degli oggetti seguiti] }.
// Quando un passo si chiude, il registro chiama disDopoPasso (DOPO_PASSO, 23-transazioni.js): chi segue un oggetto cambiato si rifà nello
// stesso passo, così un solo Annulla riporta tutto com'era. Rifarlo due volte dà lo stesso risultato: accettare una proposta non sposta nulla.
//   SEGUE.tratteggio = (cx, oggetto) -> { campi, avviso } oppure null se non c'è nulla da cambiare
//     cx = { doc, docPrima(), prima(id), toccati, creati, tolti }: prima(id) è l'oggetto com'era prima del passo (undefined se è nato adesso),
//     docPrima() tutto il disegno com'era

const disLegati = o => (o.segue ? Object.values(o.segue).flat() : []);
// disUguali(a, b) -> true se due contorni sono lo stesso, anche se cominciano da un altro punto o girano al contrario
function disUguali(a, b, tolleranza = 1e-7) {
  const n = a.punti.length;
  if (n !== b.punti.length) return false;
  const na = disArchi(a.punti, a.archi) || a.punti.map(() => 0), prova = (punti, archi) => punti.some((_, k) => a.punti.every((p, i) => pUguali(p, punti[(i + k) % n], tolleranza) && Math.abs(na[i] - archi[(i + k) % n]) < 1e-6));
  const nb = disArchi(b.punti, b.archi) || b.punti.map(() => 0);
  return prova(b.punti, nb) || prova([...b.punti].reverse(), b.punti.map((_, i) => -nb[(2 * n - 2 - i) % n]));
}
const disStessaArea = (a, b) => disUguali({ punti: a.contorno, archi: a.archi }, { punti: b.contorno, archi: b.archi }) && (a.isole || []).length === (b.isole || []).length && (a.isole || []).every(x => (b.isole || []).some(y => disUguali(x, y)));
const disSegueArea = (contorno, isole) => ({ contorno, ...(isole.length ? { isole } : {}) });

// Il tratteggio rilegge il contorno dagli oggetti che lo fanno. Se non si chiude più resta com'era; se è stato cambiato da solo, il legame finisce.
SEGUE.tratteggio = (cx, o) => {
  const sciolto = { segue: undefined, seme: undefined }, { contorno = [], isole = [] } = o.segue, vecchio = cx.prima(o.id), c1 = contorno.filter(id => docOggetto(cx.doc, id)), i1 = isole.filter(id => docOggetto(cx.doc, id));
  const mosso = vecchio && !disStessaArea(vecchio, o), sorgenti = [...contorno, ...isole].some(id => cx.toccati.has(id)), persi = c1.length < contorno.length;
  if (!sorgenti && !mosso) return null;
  const base = mosso && vecchio.segue ? vecchio : o;
  const cerca = ids => { try { return disAreaDaOggetti(cx.doc, base, ids, i1); } catch (e) { if (!e.utente) throw e; return null; } };
  let area = cerca(c1);
  if (mosso && !sorgenti) return area && disStessaArea(area, o) ? null : { campi: sciolto };   // l'hanno spostato o ritoccato da solo
  if ((persi || !area) && cx.creati.length) {   // un raccordo, un pezzo unito o esploso: gli oggetti nati nello stesso passo possono chiudere il giro
    area = cerca([...c1, ...cx.creati]) || area;
  }
  if (persi && area) {   // al posto dell'oggetto sparito ce n'è un altro: vale se chiude la stessa zona
    const qui = o.seme || disInterno(disGiroDi(base));
    if (!qui || !disContiene(disGiroDi(area), qui)) area = null;
  }
  if (!area) return persi ? { campi: sciolto, avviso: 'Un tratteggio ha perso un pezzo del suo contorno: resta com\'è e non lo segue più' } : { avviso: 'Il contorno di un tratteggio non si chiude più: il tratteggio resta com\'era finché non si richiude' };
  const segue = disSegueArea(area.chi, [...new Set([...i1, ...area.chiIsole])]), giro = disGiroDi(area), campi = {};
  if (!disStessaArea(area, o)) Object.assign(campi, { contorno: area.contorno, archi: area.archi, isole: area.isole });
  if (JSON.stringify(segue) !== JSON.stringify(o.segue)) campi.segue = segue;
  if (o.seme && !(disContiene(giro, o.seme) && !(area.isole || []).some(x => disContiene(disGiro(x.punti, x.archi, true), o.seme)))) campi.seme = disInterno(giro) || undefined;
  return Object.keys(campi).length ? { campi } : null;
};

// disDopoPasso(doc, passo) -> { cambiato, avvisi }: rifà chi segue qualcosa che il passo ha toccato, aggiungendo le operazioni al passo.
// Guarda solo le operazioni non ancora viste (passo.seguite): si può chiamare di nuovo se al passo se ne aggiungono altre.
function disDopoPasso(doc, passo) {
  const avvisi = [];
  let cambiato = false;
  for (let giri = 0; giri < 4 && (passo.seguite || 0) < passo.ops.length; giri++) {   // chi si rifà può essere seguito da altri: qualche giro basta
    const n = passo.ops.length, toccati = new Set(), creati = new Set(), tolti = new Set(), campi = new Map(), blocchi = {};
    for (let i = 0; i < n; i++) {
      const op = passo.ops[i], inversa = passo.inverse[n - 1 - i], nuova = i >= (passo.seguite || 0);
      if (op.su === 'blocchi') { if (op.fa === 'cambia' && !blocchi[op.id] && doc.blocchi[op.id]) blocchi[op.id] = { ...doc.blocchi[op.id], ...inversa.campi }; if (nuova && op.fa === 'cambia') for (const o of doc.oggetti) if (o.tipo === 'inserimento' && o.blocco === op.id) toccati.add(o.id); continue; }
      if (op.su !== 'oggetti') continue;
      const id = op.fa === 'aggiungi' ? op.voce.id : op.id;
      if (nuova) toccati.add(id);
      if (op.fa === 'aggiungi') { if (!campi.has(id)) campi.set(id, null); if (!tolti.delete(id)) creati.add(id); }
      else if (op.fa === 'togli') { if (campi.get(id) !== null) campi.set(id, { ...inversa.voce, ...(campi.get(id) || {}) }); creati.delete(id); tolti.add(id); }
      else if (!campi.has(id)) campi.set(id, inversa.campi); else if (campi.get(id) && !campi.get(id).tipo) campi.set(id, { ...inversa.campi, ...campi.get(id) });
    }
    passo.seguite = n;
    const prima = id => {   // com'era: l'oggetto di adesso con i campi che aveva, oppure quello tolto
      const ora = docOggetto(doc, id), suoi = campi.get(id);
      if (suoi === undefined) return ora;   // il passo non l'ha toccato
      if (suoi === null) return undefined;
      const era = { ...ora, ...suoi };
      for (const [k, v] of Object.entries(era)) if (v === undefined) delete era[k];
      return era;
    };
    let docPrima = null;
    const cx = { doc, toccati, creati: [...creati], tolti, prima, docPrima: () => docPrima || (docPrima = { ...doc, blocchi: { ...doc.blocchi, ...blocchi }, oggetti: [...doc.oggetti.map(o => o.id), ...tolti].map(prima).filter(Boolean) }) };
    // gli spigoli di un muro dipendono anche dai muri vicini: chi segue un muro si guarda quando ne cambia uno qualsiasi
    const eMuro = id => { const o = docOggetto(doc, id) || prima(id); return !!o && o.tipo === 'muro'; }, muri = [...toccati].some(eMuro);
    for (const o of doc.oggetti.filter(x => x.segue && SEGUE[x.tipo] && !creati.has(x.id) && (toccati.has(x.id) || disLegati(x).some(id => toccati.has(id) || (muri && eMuro(id)))))) {
      const esito = SEGUE[o.tipo](cx, o);
      if (!esito) continue;
      const l = docLucido(doc, o.lucido);
      if (esito.campi && l && l.bloccato && !toccati.has(o.id)) { avvisi.push('Un oggetto su un lucido bloccato non ha seguito quello a cui è legato'); continue; }
      if (esito.avviso) avvisi.push(esito.avviso);
      if (!esito.campi) continue;
      const op = { su: 'oggetti', fa: 'cambia', id: o.id, campi: esito.campi };
      passo.inverse.unshift(opApplica(doc, op)); passo.ops.push(op); cambiato = true;
    }
  }
  return { cambiato, avvisi: [...new Set(avvisi)] };
}
DOPO_PASSO.push(disDopoPasso);
