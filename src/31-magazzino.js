// MAGAZZINO DEI DISEGNI (Regola R10): i disegni e i loro allegati stanno nel browser, in IndexedDB, perché possono essere grandi.
// Solo questo file li legge e li scrive. Le stesse due promesse dell'archivio delle preferenze: ogni salvataggio dichiara
// il suo esito; un disegno salvato che non si legge resta dov'è, non si apre e non viene mai sovrascritto.
// Tutte le funzioni restituiscono una promessa e non lanciano mai: l'esito sta nella risposta.
//
// Sotto c'è un deposito, cioè tre negozi di coppie chiave-valore: 'indice' (una voce leggera per disegno), 'disegni' (il testo
// JSON del documento), 'allegati' (immagini, PDF e altri file messi sotto il modello). Nel browser il deposito è IndexedDB;
// nelle prove è una mappa in memoria (prove/carica.mjs, magazzinoFinto). Un deposito sa fare tre cose:
//   leggi(negozio, chiave) -> valore o undefined        tutti(negozio) -> [valori]
//   scrivi([[negozio, chiave, valore], ...], se)        tutto o niente; valore undefined = togli. se = [negozio, chiave, prova] (facoltativo):
//                                                       si scrive solo se prova(valore presente) è vera, nella stessa operazione; risponde falso se non lo è

const NEGOZI = ['indice', 'disegni', 'allegati'];
let DEPOSITO = null;
function magazzinoUsa(deposito) { DEPOSITO = deposito; }

function depositoIDB(nome = '{{NOME}}-magazzino', negozi = NEGOZI) {
  let base = null;
  const apri = () => base || (base = new Promise((ok, no) => {
    const r = indexedDB.open(nome, 1);
    r.onupgradeneeded = () => { for (const n of negozi) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); };
    r.onsuccess = () => ok(r.result);
    r.onerror = r.onblocked = () => { base = null; no(r.error || new Error('archivio occupato')); };
  }));
  const fai = async (modo, quali, lavoro) => {
    const db = await apri();
    return new Promise((ok, no) => {
      const tx = db.transaction(quali, modo);
      let esito;
      tx.oncomplete = () => ok(esito);
      tx.onerror = tx.onabort = () => no(tx.error || new Error('scrittura non riuscita'));
      lavoro(tx, v => { esito = v; });
    });
  };
  return {
    leggi: (negozio, chiave) => fai('readonly', [negozio], (tx, dai) => { const r = tx.objectStore(negozio).get(chiave); r.onsuccess = () => dai(r.result); }),
    tutti: negozio => fai('readonly', [negozio], (tx, dai) => { const r = tx.objectStore(negozio).getAll(); r.onsuccess = () => dai(r.result); }),
    scrivi: (voci, se) => fai('readwrite', [...new Set(voci.map(v => v[0]))], (tx, dai) => {
      const metti = () => { dai(true); for (const [n, k, v] of voci) { if (v === undefined) tx.objectStore(n).delete(k); else tx.objectStore(n).put(v, k); } };
      if (!se) return metti();
      const r = tx.objectStore(se[0]).get(se[1]);
      r.onsuccess = () => { if (se[2](r.result)) metti(); else dai(false); };
    })
  };
}
function deposito() {
  if (!DEPOSITO) DEPOSITO = depositoIDB();   // se il browser non ha IndexedDB, la prima chiamata fallisce e l'esito è 'chiuso'
  return DEPOSITO;
}

// ---------- disegni ----------

// magazzinoElenco() -> { esito: 'ok', disegni: [{ id, nome, modificato, creato, oggetti, peso }] }, dal più recente; oppure { esito: 'chiuso', disegni: [] }
async function magazzinoElenco() {
  try { return { esito: 'ok', disegni: (await deposito().tutti('indice')).sort((a, b) => b.modificato - a.modificato) }; }
  catch (e) { return { esito: 'chiuso', disegni: [] }; }
}

// magazzinoLeggi(id) -> { esito, ... }
//   'ok'           doc: il documento, controllato
//   'assente'      non c'è
//   'illeggibile'  c'è ma non si capisce: resta dov'è. grezzo = il testo così com'è; piuNuovo = true se lo ha scritto una versione più nuova
//   'chiuso'       il browser non concede l'archivio
async function magazzinoLeggi(id) {
  let grezzo;
  try { grezzo = await deposito().leggi('disegni', id); } catch (e) { return { esito: 'chiuso' }; }
  if (grezzo === undefined) return { esito: 'assente' };
  try { return { esito: 'ok', doc: docControlla(JSON.parse(grezzo)) }; }
  catch (e) { return { esito: 'illeggibile', grezzo: String(grezzo), piuNuovo: !!e.piuNuovo }; }
}

// magazzinoSalva(doc) -> true se ha scritto, false se non ci è riuscito. Chi chiama deve guardare la risposta.
// Segna il momento della modifica (tenere = true lo lascia com'è: serve a importare e a rimettere un disegno eliminato).
// Non scrive mai sopra un disegno che non si legge: quello va prima scaricato o eliminato dall'elenco dei disegni.
// se = il "modificato" che il disegno salvato deve avere ancora (null: non deve esserci): se un'altra scheda l'ha cambiato non scrive.
const magazzinoCondizione = (id, se) => se === undefined ? undefined : ['indice', id, v => (v ? v.modificato : null) === se];
let MAG_ULTIMO = { id: '', testo: '' };   // l'ultimo testo scritto da qui: se nel magazzino c'è ancora quello, si legge di sicuro e non serve ricontrollarlo tutto
async function magazzinoSalva(doc, { tenere = false, se } = {}) {
  try {
    const presente = await deposito().leggi('disegni', doc.id);
    if (presente !== undefined && !(MAG_ULTIMO.id === doc.id && MAG_ULTIMO.testo === presente)) { try { docControlla(JSON.parse(presente)); } catch (e) { return false; } }
    if (!tenere || !doc.modificato) doc.modificato = Date.now();
    const testo = JSON.stringify(doc);
    const scritto = await deposito().scrivi([['disegni', doc.id, testo],
      ['indice', doc.id, { id: doc.id, nome: doc.nome, modificato: doc.modificato, creato: doc.creato || doc.modificato, oggetti: doc.oggetti.length, peso: testo.length }]], magazzinoCondizione(doc.id, se)) !== false;
    if (scritto) MAG_ULTIMO = { id: doc.id, testo };
    return scritto;
  } catch (e) { return false; }
}

// magazzinoElimina(id, { se }) -> true o false. Toglie il disegno e lo dice con la notizia 'eliminato'; se come sopra. I suoi allegati restano finché non li toglie chi li gestisce (allegatiDi, allegatoTogli).
async function magazzinoElimina(id, { se } = {}) {
  try { if (await deposito().scrivi([['disegni', id, undefined], ['indice', id, undefined]], magazzinoCondizione(id, se)) === false) return false; } catch (e) { return false; }
  notizia('eliminato', id);
  return true;
}

// magazzinoTutti() -> { esito, disegni: [doc], illeggibili: [{ id, testo }] }: tutto, per la copia di sicurezza
async function magazzinoTutti() {
  const elenco = await magazzinoElenco(), disegni = [], illeggibili = [];
  for (const voce of elenco.disegni) {
    const letto = await magazzinoLeggi(voce.id);
    if (letto.esito === 'ok') disegni.push(letto.doc); else if (letto.esito === 'illeggibile') illeggibili.push({ id: voce.id, testo: letto.grezzo });
  }
  return { esito: elenco.esito, disegni, illeggibili };
}

// ---------- allegati ----------
// Un allegato è il contenuto di un sottofondo (22-documento.js): un'immagine, un PDF, un disegno esterno. Sta fuori dal documento,
// che ne tiene solo l'id, così il disegno resta leggero e si salva in fretta.
//   allegatoMetti({ disegno, nome, tipo, dati }) -> id, o null se non riesce      dati: Blob o ArrayBuffer; tipo: il tipo MIME
//                 id e creato si danno solo per un allegato che arriva da un altro dispositivo: i disegni lo nominano con quell'id
//   allegatoLeggi(id) -> { id, disegno, nome, tipo, dati, creato, peso }, o null
//   allegatoTogli(id) -> true o false
//   allegatiDi(idDisegno) -> [{ id, nome, tipo, creato, peso }]   (senza i dati)
//   allegatiTutti() -> [{ id, disegno, nome, tipo, creato, peso }]   tutti gli allegati dell'archivio, senza i dati; [] se l'archivio non risponde
async function allegatoMetti({ disegno, nome = '', tipo = 'application/octet-stream', dati, id = idCasuale('a'), creato = Date.now() }) {
  const peso = dati && (dati.size !== undefined ? dati.size : dati.byteLength) || 0;
  try { await deposito().scrivi([['allegati', id, { id, disegno, nome, tipo, dati, creato, peso }]]); return id; } catch (e) { return null; }
}
async function allegatoLeggi(id) { try { return (await deposito().leggi('allegati', id)) || null; } catch (e) { return null; } }
async function allegatoTogli(id) { try { await deposito().scrivi([['allegati', id, undefined]]); return true; } catch (e) { return false; } }
async function allegatiTutti() { try { return (await deposito().tutti('allegati')).map(({ dati, ...resto }) => resto); } catch (e) { return []; } }
async function allegatiDi(idDisegno) {
  try { return (await deposito().tutti('allegati')).filter(a => a.disegno === idDisegno).map(({ dati, ...resto }) => resto); } catch (e) { return []; }
}
