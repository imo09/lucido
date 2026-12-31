// SINCRONIZZAZIONE, il servizio: collegamento con PKCE, rinnovo dell'accesso, chiamate, caricamento a pezzi. Adattato dal modulo di plico.
// L'app vede soltanto la cartella che Dropbox le riserva (Applicazioni/{{NOME}}). Che cosa ci va lo decide 39-sincronizza.js.
//
// La chiave dell'app è pubblica: dice a Dropbox quale app chiede il permesso. La mette la build da dropbox.json; vuota = tutto spento.
// Il segreto dell'app non serve (PKCE) e non va scritto da nessuna parte. I gettoni di chi si collega stanno solo nella loro voce di
// localStorage: mai nelle preferenze, nei disegni, nella copia di sicurezza, nella cartella su Dropbox.

let SINC_CHIAVE = '{{CHIAVE_DROPBOX}}';
const sincPossibile = () => /^[a-z0-9]+$/.test(SINC_CHIAVE);
const SINC_API = 'https://api.dropboxapi.com', SINC_CONTENUTI = 'https://content.dropboxapi.com', SINC_PERMESSO = 'https://www.dropbox.com/oauth2/authorize';
let SINC_PEZZO = 8 * 1048576;                       // oltre questa misura un file sale a pezzi
let sincAttendi = ms => new Promise(ok => setTimeout(ok, ms));

// Errori: tipo dice che cosa fare, message è la frase da mostrare.
//   rete         non si raggiunge il servizio: si riprova da soli            limite     troppe richieste: si riprova da soli
//   scollegato   il collegamento non vale più                                permessi   all'app mancano dei permessi su Dropbox
//   spazio       Dropbox è pieno       server   il servizio non risponde come dovrebbe
//   conflitto    il file è cambiato nel frattempo      manca   il file non c'è      rifiutata   questa richiesta non va bene
class SincErrore extends Error {
  constructor(tipo, messaggio, dettaglio = '') { super(messaggio); this.tipo = tipo; this.dettaglio = dettaglio; }
}
const sincSenzaRete = () => new SincErrore('rete', 'Dropbox non si raggiunge');

// ---------- voci di localStorage ----------
const SINC_CONTO = '{{NOME}}-dropbox', SINC_ATTESA = '{{NOME}}-dropbox-attesa';
function sincVoceLeggi(nome) { try { return JSON.parse(localStorage.getItem(nome)); } catch (e) { return null; } }
function sincVoceScrivi(nome, valore) {
  try { if (valore === null) localStorage.removeItem(nome); else localStorage.setItem(nome, JSON.stringify(valore)); return true; } catch (e) { return false; }
}
// sincConto() -> { rinnovo, accesso, scadenza, conto, nome, email } se un Dropbox è collegato, altrimenti null
function sincConto() { const c = sincVoceLeggi(SINC_CONTO); return c && c.rinnovo ? c : null; }
let sincAccesso = null;                             // l'accesso di adesso, in memoria: vale anche se localStorage non scrive

// ---------- collegamento (PKCE) ----------
const sincBase64 = byte => btoa(String.fromCharCode(...new Uint8Array(byte))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sincCasuale = n => sincBase64(crypto.getRandomValues(new Uint8Array(n)));
// L'indirizzo a cui Dropbox riporta: la cartella dell'app, senza nome del file, domande o #. Deve essere fra i Redirect URI dell'app.
const sincIndirizzoRitorno = () => new URL('.', location.origin + location.pathname).href;

// sincCollega(): porta alla pagina di Dropbox che chiede il permesso. Si torna qui con un codice nell'indirizzo (sincRitorno).
async function sincCollega(vai = indirizzo => location.assign(indirizzo)) {
  const verifica = sincCasuale(48), stato = sincCasuale(18), ritorno = sincIndirizzoRitorno();
  const prova = sincBase64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifica)));
  if (!sincVoceScrivi(SINC_ATTESA, { verifica, stato, ritorno, hash: location.hash })) throw new SincErrore('archivio', 'Il browser non lascia salvare il collegamento');
  vai(SINC_PERMESSO + '?' + new URLSearchParams({ client_id: SINC_CHIAVE, response_type: 'code', code_challenge: prova, code_challenge_method: 'S256', token_access_type: 'offline', redirect_uri: ritorno, state: stato }));
}
// sincRitorno() -> { codice, verifica, ritorno } o { errore } se la pagina si è aperta tornando da Dropbox, altrimenti null.
// Va chiamata prima dell'avvio: ripulisce subito l'indirizzo, così percorsi con #, "Indietro" e ricarica non vedono mai il codice.
function sincRitorno() {
  const q = new URLSearchParams(location.search), stato = q.get('state'), codice = q.get('code'), rifiuto = q.get('error');
  if (!stato || !(codice || rifiuto)) return null;
  const attesa = sincVoceLeggi(SINC_ATTESA), mio = !!attesa && attesa.stato === stato;
  history.replaceState(history.state, '', location.pathname + (mio && attesa.hash || location.hash));
  if (mio) sincVoceScrivi(SINC_ATTESA, null);
  if (!mio) return { errore: 'Il collegamento non è partito da qui: riprova' };
  if (rifiuto) return { errore: rifiuto === 'access_denied' ? 'Collegamento annullato' : 'Dropbox ha rifiutato il collegamento' };
  return { codice, verifica: attesa.verifica, ritorno: attesa.ritorno };
}
// sincCompleta(ritorno) -> il conto collegato. Scambia il codice, che vale una volta sola, con i gettoni.
async function sincCompleta({ errore, codice, verifica, ritorno }) {
  if (errore) throw new SincErrore('collegamento', errore);
  const j = await sincGettoni({ grant_type: 'authorization_code', code: codice, code_verifier: verifica, redirect_uri: ritorno });
  if (!j.refresh_token) throw new SincErrore('server', 'Dropbox non risponde come dovrebbe');
  sincAccesso = null;
  const conto = { rinnovo: j.refresh_token, accesso: j.access_token, scadenza: Date.now() + (j.expires_in || 14400) * 1000, conto: j.account_id || '', nome: '', email: '' };
  if (!sincVoceScrivi(SINC_CONTO, conto)) throw new SincErrore('archivio', 'Il browser non lascia salvare il collegamento');
  return conto;
}
// sincScollega(): i disegni restano qui e su Dropbox; il permesso si restituisce, se c'è la rete.
async function sincScollega() {
  try { await sincChiama('auth/token/revoke'); } catch (e) { /* senza rete il permesso si toglie da dropbox.com */ }
  sincAccesso = null;
  return sincVoceScrivi(SINC_CONTO, null);
}

// ---------- richieste ----------
// una richiesta che non torna non deve tenere fermo tutto: tempo massimo secondo il peso, da 60 secondi in su
const sincTempo = peso => typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(60000 + Math.ceil(peso / 20)) : undefined;
async function sincFetch(indirizzo, opzioni, peso = 0) {
  try { return await fetch(indirizzo, { method: 'POST', signal: sincTempo(peso), ...opzioni }); } catch (e) { throw sincSenzaRete(); }
}
// leggere la risposta può fallire a metà, come la richiesta
async function sincCorpo(leggi) { try { return await leggi(); } catch (e) { throw sincSenzaRete(); } }

async function sincGettoni(corpo) {
  const r = await sincFetch(SINC_API + '/oauth2/token', { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: String(new URLSearchParams({ client_id: SINC_CHIAVE, ...corpo })) });
  const j = await r.json().catch(() => ({}));
  if (r.ok && j.access_token) return j;
  if (j.error === 'invalid_grant') throw new SincErrore('scollegato', 'Il collegamento con Dropbox è scaduto: collega di nuovo', j.error);
  throw new SincErrore('server', 'Dropbox non risponde come dovrebbe', j.error || String(r.status));
}
async function sincGettone(daCapo) {
  const c = sincConto();
  if (!c) throw new SincErrore('scollegato', 'Dropbox non è collegato');
  const buono = a => !daCapo && a && a.rinnovo === c.rinnovo && a.accesso && a.scadenza > Date.now() + 60000;
  if (buono(sincAccesso)) return sincAccesso.accesso;
  if (buono(c)) return c.accesso;
  const j = await sincGettoni({ grant_type: 'refresh_token', refresh_token: c.rinnovo });
  sincAccesso = { rinnovo: c.rinnovo, accesso: j.access_token, scadenza: Date.now() + (j.expires_in || 14400) * 1000 };
  const adesso = sincConto();                       // un'altra scheda può averlo scollegato mentre si aspettava
  if (adesso && adesso.rinnovo === c.rinnovo) sincVoceScrivi(SINC_CONTO, { ...adesso, ...sincAccesso });
  return j.access_token;
}
// Nell'intestazione Dropbox-API-Arg i caratteri fuori dall'ASCII si scrivono \uXXXX
const sincArgomento = o => JSON.stringify(o).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

async function sincRichiesta(indirizzo, opzioni = {}, peso = 0) {
  let rinnovato = false;
  for (let tentativo = 0; ; tentativo++) {
    const gettone = await sincGettone(rinnovato);
    const r = await sincFetch(indirizzo, { ...opzioni, headers: { ...opzioni.headers, Authorization: 'Bearer ' + gettone } }, peso);
    if (r.ok) return r;
    const testo = await sincCorpo(() => r.text());
    let j = {};
    try { j = JSON.parse(testo) || {}; } catch (e) { /* certi errori sono testo semplice */ }
    const sommario = String(j.error_summary || testo).slice(0, 200);
    if (r.status === 401 && /missing_scope/.test(sommario)) throw new SincErrore('permessi', 'All\'app su Dropbox mancano dei permessi', sommario);
    if (r.status === 401 && !rinnovato) { rinnovato = true; sincAccesso = null; continue; }
    if (r.status === 401) throw new SincErrore('scollegato', 'Il collegamento con Dropbox è scaduto: collega di nuovo', sommario);
    if (r.status === 429 || r.status === 503) {     // troppe richieste: si aspetta quanto chiede, se è poco
      const secondi = Number(r.headers.get('Retry-After')) || Number(j.error && j.error.retry_after) || 2 ** tentativo;
      if (tentativo < 3 && secondi <= 30) { await sincAttendi(secondi * 1000); continue; }
      throw new SincErrore('limite', 'Dropbox chiede di aspettare', String(secondi));
    }
    if (r.status >= 500) throw new SincErrore('server', 'Dropbox non risponde come dovrebbe', String(r.status));
    if (/insufficient_space/.test(sommario)) throw new SincErrore('spazio', 'Lo spazio su Dropbox è finito', sommario);
    if (/conflict/.test(sommario)) throw new SincErrore('conflitto', 'Il file su Dropbox è cambiato nel frattempo', sommario);
    const giusto = /incorrect_offset/.test(sommario) && /"correct_offset"\s*:\s*(\d+)/.exec(testo);
    if (giusto) throw Object.assign(new SincErrore('posto', 'Il pezzo non è nel posto giusto', sommario), { posto: Number(giusto[1]) });
    if (/not_found/.test(sommario)) throw new SincErrore('manca', 'Il file non è più su Dropbox', sommario);
    throw new SincErrore('rifiutata', 'Dropbox ha rifiutato la richiesta', r.status + ' ' + sommario);
  }
}
async function sincChiama(rotta, argomento) {
  const r = await sincRichiesta(SINC_API + '/2/' + rotta, argomento === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(argomento) });
  const testo = await sincCorpo(() => r.text());
  return testo ? JSON.parse(testo) : null;
}
// sincChiSono(): completa il conto con nome e indirizzo, da mostrare nelle Impostazioni. Se non riesce non importa.
async function sincChiSono() {
  try {
    const a = await sincChiama('users/get_current_account'), c = sincConto();
    if (a && c) sincVoceScrivi(SINC_CONTO, { ...c, nome: a.name && a.name.display_name || '', email: a.email || '' });
  } catch (e) { /* si vede "collegato", senza nome */ }
}

// ---------- file della cartella ----------
// voce = { path_lower, rev, size, server_modified }
async function sincElenca() {
  let j = await sincChiama('files/list_folder', { path: '', recursive: true, include_deleted: false, limit: 2000 });
  const voci = [...j.entries];
  while (j.has_more) { j = await sincChiama('files/list_folder/continue', { cursor: j.cursor }); voci.push(...j.entries); }
  return voci.filter(v => v['.tag'] === 'file');
}
async function sincScarica(percorso, peso = 0) {
  const r = await sincRichiesta(SINC_CONTENUTI + '/2/files/download', { headers: { 'Dropbox-API-Arg': sincArgomento({ path: percorso }) } }, peso);
  let rev = null;
  try { rev = JSON.parse(r.headers.get('Dropbox-API-Result')).rev || null; } catch (e) { /* vale la revisione letta nell'elenco */ }
  return { byte: new Uint8Array(await sincCorpo(() => r.arrayBuffer())), rev };
}
// sincMetti(percorso, blob, rev) -> { rev, ... }. rev = la revisione che il file deve avere ancora; null = il file non deve esserci.
// Se non è così l'errore è 'conflitto' e su Dropbox non cambia nulla. Un file a pezzi compare solo con l'ultimo: a metà non esiste.
async function sincMetti(percorso, blob, rev) {
  const commit = { path: percorso, mode: rev ? { '.tag': 'update', update: rev } : 'add', autorename: false, mute: true, strict_conflict: true };
  const binario = (rotta, argomento, corpo) => sincRichiesta(SINC_CONTENUTI + '/2/' + rotta, { headers: { 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': sincArgomento(argomento) }, body: corpo }, corpo.size)
    .then(r => sincCorpo(() => r.text())).then(t => t ? JSON.parse(t) : null);
  if (blob.size <= SINC_PEZZO) return binario('files/upload', commit, blob);
  // un pezzo che non arriva si riprova fino a 3 volte
  const pezzo = async fai => { for (let i = 0; ; i++) { try { return await fai(); } catch (e) { if (!['rete', 'server'].includes(e.tipo) || i >= 2) throw e; await sincAttendi(2000 * (i + 1)); } } };
  const { session_id } = await pezzo(() => binario('files/upload_session/start', { close: false }, blob.slice(0, SINC_PEZZO)));
  let posto = SINC_PEZZO;
  while (blob.size - posto > SINC_PEZZO) {
    const fine = posto + SINC_PEZZO;
    // se il pezzo era arrivato e si è persa solo la risposta, Dropbox dice che il posto giusto è già quello dopo
    try { await pezzo(() => binario('files/upload_session/append_v2', { cursor: { session_id, offset: posto }, close: false }, blob.slice(posto, fine))); }
    catch (e) { if (e.tipo !== 'posto' || e.posto !== fine) throw e.tipo === 'posto' ? sincSenzaRete() : e; }
    posto = fine;
  }
  // un'ultima riga persa: il file può esserci già. Come per un conflitto, si torna a guardare che cosa c'è su Dropbox
  try { return await pezzo(() => binario('files/upload_session/finish', { cursor: { session_id, offset: posto }, commit }, blob.slice(posto))); }
  catch (e) { throw e.tipo === 'posto' || /lookup_failed/.test(e.dettaglio) ? new SincErrore('conflitto', 'Il caricamento va ripreso', e.dettaglio) : e; }
}
// sincTogli(percorso, rev): toglie il file, se ha ancora quella revisione. Se non c'è già più va bene così.
async function sincTogli(percorso, rev) {
  try { await sincChiama('files/delete_v2', { path: percorso, ...(rev ? { parent_rev: rev } : {}) }); } catch (e) { if (e.tipo !== 'manca') throw e; }
}
