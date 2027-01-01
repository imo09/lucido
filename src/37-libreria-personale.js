// LIBRERIA PERSONALE, FAMIGLIE E LUCIDI: ciò che sta fra il catalogo e il disegno. Motore, senza pagina: si prova con node.
// I blocchi personali stanno su questo dispositivo, in una voce di localStorage tutta loro, e valgono per tutti i disegni. Un disegno che ne usa
// uno se ne porta dentro una copia, quindi si apre uguale anche altrove. Il file per scambiarli:
//   { formato: 'lucido-libreria', versione: 1, blocchi: [{ nome, titolo, descrizione, base, oggetti, misure, ... }] }
// Nel deposito c'è in più la storia dei blocchi, che serve a unire due dispositivi: 37-libreria-unione.js.

const LIB_CHIAVE = '{{NOME}}-libreria', LIB_FORMATO = 'lucido-libreria', LIB_VERSIONE = 1;
const LIB_PERSONALI = { blocchi: {}, letto: false };
const libDeposito = () => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch (e) { return null; } };
// libPersonaliLeggi(): li prende dal dispositivo. Ciò che non si legge si lascia dov'è: non si scrive sopra finché non si salva di nuovo.
function libPersonaliLeggi() {
  LIB_PERSONALI.letto = true;
  let testo = null;
  try { testo = libDeposito() && libDeposito().getItem(LIB_CHIAVE); } catch (e) { return false; }
  libPersonaliAccogli([]); delete LIB_PERSONALI.guasto;
  if (!testo) return true;
  try { libFileLeggi(testo); libPersonaliAccogli(JSON.parse(testo).blocchi); return true; } catch (e) { LIB_PERSONALI.guasto = testo; return false; }
}
// in memoria: blocchi, quelli che si possono usare; fuori, i nomi di quelli scritti ma che questa versione non sa usare, da non perdere
function libPersonaliAccogli(elenco) {
  const { blocchi, scartati } = libBlocchiBuoni(elenco);
  LIB_PERSONALI.blocchi = Object.fromEntries(blocchi.map(b => [b.nome, b])); LIB_PERSONALI.fuori = scartati;
}
// libPersonaliScrivi(blocchi) -> li mette al posto di quelli di prima, sul dispositivo e in memoria; se non c'è spazio non cambia nulla
function libPersonaliScrivi(blocchi) {
  try {
    libGuastaDaParte();
    const qui = libQui(), fuori = Object.fromEntries((LIB_PERSONALI.fuori || []).filter(n => qui.blocchi[n]).map(n => [n, qui.blocchi[n]]));
    libGrezzaScrivi(libConStoria(qui, { ...fuori, ...blocchi }));
  } catch (e) { throw erroreUtente('Sul dispositivo non c\'è posto per la libreria personale: esportala e togli qualche blocco'); }
  notizia('sincronizza-voce', 'libreria');
}
function libGuastaDaParte() { const dep = libDeposito(); if (dep && LIB_PERSONALI.guasto) dep.setItem(LIB_CHIAVE + '-da-parte', LIB_PERSONALI.guasto); }
const libFileScrivi = blocchi => JSON.stringify({ formato: LIB_FORMATO, versione: LIB_VERSIONE, blocchi });
// libFileLeggi(testo) -> { blocchi, scartati: [nomi] }: ogni blocco passa dallo stesso controllo dei blocchi di un disegno
function libFileLeggi(testo) {
  let dati;
  try { dati = JSON.parse(testo); } catch (e) { throw erroreUtente('Il file non è una libreria: non si legge'); }
  if (!dati || dati.formato !== LIB_FORMATO || !Array.isArray(dati.blocchi)) throw erroreUtente('Il file non è una libreria di {{NOME}}');
  if (dati.versione > LIB_VERSIONE) throw erroreUtente('La libreria è di una versione più nuova: aggiorna l\'app');
  return libBlocchiBuoni(dati.blocchi);
}
function libBlocchiBuoni(elenco) {
  const blocchi = [], scartati = [];
  for (const b of elenco) {
    try { if (!b || typeof b.nome !== 'string' || !b.nome.trim() || libBlocco(b.nome)) throw new Error('nome'); const pronto = bloccoControlla(b); if (!pronto.oggetti.length) throw new Error('vuoto'); blocchi.push(pronto); }
    catch (e) { scartati.push(b && typeof b.nome === 'string' ? b.nome : 'senza nome'); }
  }
  return { blocchi, scartati };
}
// libDentro(blocco) -> i nomi dei blocchi che contiene, a tutti i livelli di dettaglio
const libDentro = blocco => [...new Set([blocco.oggetti, ...Object.values(blocco.dettagli || {})].flat().filter(o => o.tipo === 'inserimento').map(o => o.blocco))];
// libConAnnidati(b, di) -> il blocco e quelli che servono a disegnarlo, i più interni per primi; di(nome) li trova
function libConAnnidati(blocco, di, visti = new Set()) {
  if (visti.has(blocco.nome)) return [];
  visti.add(blocco.nome);
  return [...libDentro(blocco).flatMap(n => { const b = di(n); return b ? libConAnnidati(b, di, visti) : []; }), blocco];
}
// libPersonaleDa(blocco) -> la copia da tenere sul dispositivo: senza lucidi del disegno, con la sua origine
function libPersonaleDa(blocco) {
  const senza = oggetti => oggetti.map(({ lucido, ...o }) => 'muro' in o ? { ...o, muro: null } : o), prima = LIB_PERSONALI.blocchi[blocco.nome], { libreria, categoria, ...resto } = copia(blocco);
  return bloccoControlla({ ...resto, oggetti: senza(resto.oggetti), ...(resto.dettagli ? { dettagli: Object.fromEntries(Object.entries(resto.dettagli).map(([k, v]) => [k, senza(v)])) } : {}), categoria: 'personali',
    origine: { libreria: 'personale', nome: blocco.nome, edizione: prima && prima.origine ? (prima.origine.edizione || 1) + 1 : 1 } });
}

// ---------- dal catalogo al disegno ----------
// libMetti(ctx, blocco): il blocco e quelli che contiene entrano nel disegno, se non ci sono
function libMetti(ctx, blocco) {
  for (const b of libConAnnidati(blocco, n => libDi(ctx.doc, n))) if (!ctx.doc.blocchi[b.nome]) ctx.t.blocco.aggiungi(disDaBlocco(ctx, texDaBlocco(ctx, libPerDisegno(ctx.doc, b))));
}
// libSulLucido(ctx, scelto, 'VERDE') -> { lucido } da dare all'oggetto nuovo. Il lucido consigliato si crea se è uno di quelli della libreria;
// se c'è ma è bloccato, o non si conosce, l'oggetto va sul lucido corrente.
function libSulLucido(ctx, scelto, consigliato) {
  if (scelto) return { lucido: scelto };
  const l = consigliato && docLucido(ctx.doc, consigliato);
  if (l) return l.bloccato ? {} : { lucido: l.id };
  return consigliato && LIB_LUCIDI[consigliato] ? { lucido: ctx.t.lucido.aggiungi({ nome: consigliato, colore: LIB_LUCIDI[consigliato][0], penna: LIB_LUCIDI[consigliato][1] }) } : {};
}
// libVarianti(doc, 'LAVABO') -> i nomi della sua famiglia, nell'ordine del catalogo; vuoto se il blocco non ne ha una
function libVarianti(doc, nome) {
  const b = libDi(doc, nome), famiglia = b && (b.famiglia || (libBlocco(nome) || {}).famiglia);
  return famiglia ? libElenco(doc).filter(v => v.famiglia === famiglia).map(v => v.nome) : [];
}
// libAggiornabile(blocco del disegno) -> il blocco di oggi con cui rifarlo, o null se è già l'ultimo o non viene da una libreria
function libAggiornabile(b) {
  const o = b.origine, nuovo = o && o.libreria === 'personale' ? LIB_PERSONALI.blocchi[o.nome] : b.libreria || o ? libBlocco(o ? o.nome : b.nome) : null;
  return nuovo && (nuovo.origine.edizione || 1) > ((o && o.edizione) || 1) ? nuovo : null;
}
