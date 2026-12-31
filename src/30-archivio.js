// ARCHIVIO DELLE PREFERENZE (Regola R10). Solo questo file legge e scrive le preferenze, in localStorage; i disegni stanno nel
// magazzino (31-magazzino.js). Due promesse, le stesse per tutti e due: ogni salvataggio dichiara il suo esito; dati salvati
// che non si leggono non vengono mai sovrascritti in silenzio.

const SCHEMA = 1;                                   // sale di uno ogni volta che cambia la forma dei dati
const CHIAVE_DATI = '{{NOME}}-dati';
const CHIAVE_DA_PARTE = '{{NOME}}-da-parte';        // qui finiscono, intatti, i dati che non si sono letti

// ---------- forma dei dati ----------
// Qui stanno solo le preferenze: sono poche e servono prima del primo disegno. I disegni sono grandi e stanno nel magazzino
// (31-magazzino.js, IndexedDB). Il resto dell'app conosce questi dati solo attraverso: PREFERENZE, controlla, datiNuovi,
// riassuntoDati, unisciDati, novitaUnione (il patto sui dati del guscio, vedi LEGGIMI.md).

// Preferenze: per ognuna i valori ammessi; il primo è il predefinito. Le prime tre sono della dotazione comune.
// "stati" fa eccezione: sono gli interruttori della barra di stato, uno per chiave (vero o falso); li dichiara chi li registra
// con interruttoreStato (54-registri.js), quindi qui non c'è il loro elenco.
const PREFERENZE = {
  tema: ['auto', 'chiaro', 'scuro'],
  avvio: ['tempo', 'tocco', 'no'],
  aiuti: [true, false]
};

// controlla(dati) -> gli stessi dati, completi e in ordine. Lancia un errore se non sono dati che l'app può usare.
// Ciò che non conosce (un campo in più, scritto a mano o da una versione più nuova) lo conserva: non butta via nulla.
function controlla(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || (d.imp !== undefined && (!d.imp || typeof d.imp !== 'object'))) throw new Error('forma non riconosciuta');
  const imp = { ...d.imp };
  for (const [nome, ammessi] of Object.entries(PREFERENZE)) if (!ammessi.includes(imp[nome])) imp[nome] = ammessi[0];
  imp.stati = Object.fromEntries(Object.entries(imp.stati && typeof imp.stati === 'object' ? imp.stati : {}).filter(([, v]) => typeof v === 'boolean'));
  return { ...d, schema: SCHEMA, imp };
}

// datiNuovi() -> i dati della prima apertura. Non ci sono contenuti di esempio: l'argomento del guscio qui non cambia nulla.
function datiNuovi() { return controlla({}); }

// riassuntoDati(dati, quanti) -> poche parole che dicono quanto c'è dentro: "3 disegni". Il numero dei disegni lo dà chi chiama,
// perché i disegni non stanno qui; senza numero vale quello dell'archivio aperto (55-stato.js).
function riassuntoDati(dati, quanti = typeof INDICE === 'undefined' ? 0 : INDICE.length) { return conta(quanti, 'disegno', 'disegni'); }

// unisciDati(miei, altri) -> i due insieme: le preferenze restano le mie. I disegni si uniscono a parte (unisciDisegni).
function unisciDati(miei) { return miei; }

// novitaUnione(miei, altri) -> che cosa porterebbe l'unione delle preferenze: nulla, restano le mie. Dei disegni parla novitaDisegni.
function novitaUnione() { return ''; }

// novitaDisegni(indice, disegni) -> che cosa porterebbe unire questi disegni a quelli dell'archivio, a parole: "1 disegno nuovo, 2 aggiornati".
// indice = le voci dell'archivio ({ id, modificato }); disegni = i documenti del file. A parità di id vince la modifica più recente.
function novitaDisegni(indice, disegni) {
  const miei = new Map(indice.map(v => [v.id, v.modificato || 0]));
  const nuovi = disegni.filter(d => !miei.has(d.id)).length, aggiornati = disegni.filter(d => miei.has(d.id) && (d.modificato || 0) > miei.get(d.id)).length;
  return [nuovi && conta(nuovi, 'disegno nuovo', 'disegni nuovi'), aggiornati && conta(aggiornati, 'aggiornato', 'aggiornati')].filter(Boolean).join(', ');
}

// ---------- lettura e scrittura: DA TENERE ----------

let fermo = false;   // true quando i dati salvati non si leggono: finché resta true non si scrive nulla

// leggiArchivio() -> { esito, dati, ... }
//   'nuovo'        non c'era niente: dati di partenza
//   'ok'           dati letti
//   'illeggibile'  c'è qualcosa ma non si capisce. Resta dov'è; dati è null; in più:
//                    grezzo     il testo così com'è
//                    daParte    true solo se la copia messa da parte esiste davvero (se manca lo spazio non si può fare)
//                    piuNuovi   true se i dati sono stati scritti da una versione più nuova dell'app
//   'chiuso'       il browser non concede l'archivio (per esempio in certe finestre anonime)
function leggiArchivio() {
  let grezzo;
  try { grezzo = localStorage.getItem(CHIAVE_DATI); }
  catch (e) { return { esito: 'chiuso', dati: datiNuovi() }; }
  if (grezzo === null) return { esito: 'nuovo', dati: datiNuovi() };
  let piuNuovi = false, daParte = false;
  try {
    const letti = JSON.parse(grezzo);
    piuNuovi = !!letti && letti.schema > SCHEMA;   // scritti da una versione più nuova: non si provano nemmeno a usare
    if (!piuNuovi) return { esito: 'ok', dati: controlla(letti) };
  } catch (e) { /* il testo non si legge, oppure non ha la forma giusta */ }
  fermo = true;
  try { localStorage.setItem(CHIAVE_DA_PARTE, grezzo); daParte = localStorage.getItem(CHIAVE_DA_PARTE) === grezzo; }
  catch (e) { /* manca lo spazio: l'originale resta comunque intatto, e chi chiama sa che la copia non c'è */ }
  return { esito: 'illeggibile', dati: null, grezzo, daParte, piuNuovi };
}

// salvaArchivio(dati) -> true se ha scritto, false se non ci è riuscito. Chi chiama deve guardare la risposta.
function salvaArchivio(dati) {
  if (fermo) return false;
  try { localStorage.setItem(CHIAVE_DATI, JSON.stringify(dati)); return true; }
  catch (e) { return false; }
}

// sbloccaArchivio(): solo dopo la scelta esplicita di ricominciare. La copia messa da parte resta.
function sbloccaArchivio() { fermo = false; }

function datiDaParte() { try { return localStorage.getItem(CHIAVE_DA_PARTE); } catch (e) { return null; } }

// ---------- copia di sicurezza (Buona prassi B22) ----------

// pacchetto(dati, disegni, illeggibili) -> il testo del file .json da scaricare: si legge anche fuori dall'app.
//   dati          le preferenze;   disegni   tutti i documenti;   illeggibili   [{ id, testo }] dei disegni che l'archivio non riesce a leggere, così come sono
//   libreria      i blocchi personali (37-libreria-unione.js), se ce ne sono;   texture   le texture personali (37-texture-personale.js), se ce ne sono
function pacchetto(dati, disegni = [], illeggibili = [], quando = new Date(), libreria = undefined, texture = undefined) {
  return JSON.stringify({ app: '{{NOME}}', versione: '{{VERSIONE}}', esportato: quando.toISOString(), dati, disegni, ...(libreria ? { libreria } : {}), ...(texture ? { texture } : {}), ...(illeggibili.length ? { illeggibili } : {}) }, null, 1);
}

// apriPacchetto(testo) -> { dati, disegni, libreria?, texture? }: preferenze (null se il file non le porta), documenti, controllati, blocchi e texture personali se ci sono. Se il file non va bene
// lancia un errore il cui messaggio dice perché, con parole da mostrare a schermo. Accetta anche le sole preferenze senza involucro
// (il file scaricato dalla schermata di recupero) e un disegno singolo nel formato proprio.
function apriPacchetto(testo) {
  let p;
  try { p = JSON.parse(testo); } catch (e) { throw new Error('Questo file non si legge'); }
  if (p && p.app && p.app !== '{{NOME}}') throw new Error('È la copia di un\'altra app');
  const singolo = p && p.formato === FORMATO_DOC, dati = singolo ? null : p && p.app ? p.dati : p;
  const libreria = p && p.app && p.libreria && typeof p.libreria === 'object' && p.libreria.blocchi && typeof p.libreria.blocchi === 'object' ? p.libreria : null;
  const texture = p && p.app && p.texture && p.texture.blocchi && typeof p.texture.blocchi === 'object' ? p.texture : null;
  if ((dati && dati.schema > SCHEMA) || (libreria && libreria.versione > 1) || (texture && texture.versione > 1) || (singolo ? [p] : p && Array.isArray(p.disegni) ? p.disegni : []).some(d => d && d.versione > VERSIONE_DOC)) throw new Error('Copia più nuova: aggiorna l\'app');
  try { return { dati: singolo ? null : controlla(dati), disegni: (singolo ? [p] : p.app && Array.isArray(p.disegni) ? p.disegni : []).map(docControlla), ...(libreria ? { libreria } : {}), ...(texture ? { texture } : {}) }; }
  catch (e) { throw new Error('Questo file non è una copia'); }
}
