// SINCRONIZZAZIONE, il motore: che cosa deve andare su Dropbox, che cosa deve arrivare, che cosa fare quando le due parti non coincidono.
// Senza pagina: ciò che serve sapere del disegno aperto arriva da SINC_GANCI, che riempie 72-sincronizza.js.
//
// Le regole (docs/contratti.md, K4), tutte per non perdere un disegno:
//   1. che cosa è cambiato lo dicono la revisione di Dropbox e l'impronta del contenuto all'ultimo allineamento, mai l'ora dei dispositivi;
//   2. ogni scrittura è condizionata: qui al "modificato" letto poco prima, su Dropbox alla revisione. Se nel frattempo è cambiato si ricomincia;
//   3. cambiato da tutte e due le parti: restano tutti e due. Quello di qui diventa una copia, e la copia si scrive per prima;
//   4. eliminato da una parte e cambiato dall'altra: resta;
//   5. la memoria dell'allineamento si aggiorna solo a cose fatte. Se un giro si ferma a metà, il prossimo trova uno stato vero;
//   6. ciò che non si legge, qui o su Dropbox, non si tocca.
//
// La cartella su Dropbox:
//   disegni/<id>.lucido            il documento, nel formato proprio: si apre anche a mano con "Apri un file"
//   allegati/<id>.allegato         una riga JSON { id, disegno, nome, tipo, creato, peso }, poi i byte. Un allegato non cambia mai
//   eliminati/<id>-<rev>.json      il segno di un'eliminazione: vale per quella revisione del disegno, e solo per quella
//   voci/<nome>.json               i dati degli altri moduli (sincVoce)

const SINC_GIORNI = 90;                             // quanto restano i segni delle eliminazioni
const SINC_MEMORIA = '{{NOME}}-sincronizza';
const SINC_FERMANO = ['rete', 'limite', 'scollegato', 'permessi', 'server'];   // con questi errori il giro si ferma; con gli altri si salta il disegno

// SINC_GANCI: ciò che il motore chiede alla pagina. Nelle prove senza pagina non c'è nessun disegno aperto.
//   prepara()                                  scrive ciò che aspetta di essere salvato
//   aperto(id)                                 è il disegno aperto qui?
//   sostituisci(doc, modificato) -> esito      il disegno aperto, senza modifiche sue, prende la versione arrivata
//   copia(id, modificato, idCopia, nome) -> esito   il disegno aperto diventa la copia, con il suo id nuovo, e resta aperto
//       esito: 'ok', 'occupato' (c'è un comando, una proposta o una modifica in corso: si riprova), 'archivio' (non si scrive)
//   scritto(id, modificato), eliminato(id)     un disegno non aperto è stato scritto o tolto
//   allegato(id)                               è arrivato un allegato
const SINC_GANCI = { prepara: async () => {}, aperto: () => false, sostituisci: async () => 'occupato', copia: async () => 'occupato', scritto: () => {}, eliminato: () => {}, allegato: () => {} };

// ---------- voci degli altri moduli ----------
// sincVoce({ nome, leggi, scrivi, unisci }): contratti, K4
const SINC_VOCI = {};
function sincVoce(def) {
  if (!/^[a-z0-9-]+$/.test(def.nome || '')) throw new Error('sincVoce: il nome ha solo minuscole, cifre e trattini');
  for (const k of ['leggi', 'scrivi', 'unisci']) if (typeof def[k] !== 'function') throw new Error('sincVoce ' + def.nome + ': manca ' + k);
  return SINC_VOCI[def.nome] = def;
}

// ---------- memoria dell'allineamento ----------
// { v, conto, ultimo, disegni: { id: { rev, impronta, modificato, allegati, nome, inviata } }, eliminati: { id: { quando } }, voci: { nome: { rev, impronta } } }
//   rev, impronta, modificato   il disegno com'era all'ultimo allineamento, su Dropbox e qui
//   inviata                     l'impronta di un caricamento di cui non è arrivata la risposta
//   eliminati                   disegni eliminati qui, da dire a Dropbox
let sincRicordo = null;                             // la memoria che localStorage non ha voluto scrivere: vale finché l'app è aperta
function sincStato() {
  const s = sincRicordo || sincVoceLeggi(SINC_MEMORIA), o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return { ...o(s), v: 1, conto: s && s.conto || null, disegni: o(s && s.disegni), eliminati: o(s && s.eliminati), voci: o(s && s.voci) };
}
// si rilegge e si riscrive in un colpo solo, perché anche un'altra scheda può segnare un'eliminazione
function sincSegnaStato(fn) {
  const s = sincStato();
  fn(s);
  sincRicordo = sincVoceScrivi(SINC_MEMORIA, s) ? null : s;
  return !sincRicordo;
}
const sincScorda = id => sincSegnaStato(s => { delete s.disegni[id]; delete s.eliminati[id]; });
// Se si collega un altro Dropbox, ciò che si sapeva di quello di prima non vale più
function sincContoNuovo(conto) { return sincSegnaStato(s => { if (s.conto !== conto) { s.disegni = {}; s.eliminati = {}; s.voci = {}; delete s.ultimo; } s.conto = conto; }); }
// Un'eliminazione fatta qui si segna subito, anche senza rete. Anche da scollegati, se il disegno era allineato.
alla('eliminato', id => { if (sincConto() || sincStato().disegni[id]) sincSegnaStato(s => { s.eliminati[id] = { quando: Date.now() }; }); });

// ---------- impronte e nomi ----------
// il contenuto con le chiavi in ordine: due copie uguali danno lo stesso testo anche se i campi sono stati scritti in un altro ordine
function sincTesto(v) {
  if (Array.isArray(v)) return '[' + v.map(x => x === undefined ? 'null' : sincTesto(x)).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + sincTesto(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
async function sincSha(testo) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo))), b => b.toString(16).padStart(2, '0')).join('').slice(0, 40); }
// sincImpronta(doc): del disegno. L'ultima vista e l'ora del salvataggio non sono modifiche.
const sincImpronta = ({ vista, modificato, ...resto }) => sincSha(sincTesto(resto));

// Dropbox non distingue maiuscole e minuscole e non ammette certi segni: in un nome di file tutto ciò che non è a-z o 0-9 diventa _xxxx
const sincNomeFile = id => String(id).replace(/[^a-z0-9]/g, c => '_' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const sincDaNomeFile = nome => nome.replace(/_([0-9a-f]{4})/g, (_, c) => String.fromCharCode(parseInt(c, 16)));
const sincPercorso = (cartella, id) => '/' + cartella + '/' + sincNomeFile(id) + { disegni: '.lucido', allegati: '.allegato', voci: '.json' }[cartella];

// sincNomeCopia('Pianta', momento) -> 'Pianta (copia del 31-12-2026 10.42)', entro gli 80 caratteri di un nome
function sincNomeCopia(nome, momento) {
  const d = new Date(momento), coda = ' (copia del ' + due(d.getDate()) + '-' + due(d.getMonth() + 1) + '-' + d.getFullYear() + ' ' + ora(d).replace(':', '.') + ')';
  return nome.slice(0, 80 - coda.length).trim() + coda;
}
// sincVuoto(doc): un disegno appena nato, com'è quello che l'app crea alla prima apertura. Non parte finché non c'è qualcosa dentro.
function sincVuoto(doc) {
  const nuovo = docNuovo(doc.nome), togli = ({ id, nome, creato, modificato, vista, ...resto }) => sincTesto(resto);
  return /^Disegno \d+$/.test(doc.nome) && togli(doc) === togli(nuovo);
}

// ---------- la cartella su Dropbox ----------
// sincRemoto(voci) -> che cosa c'è: { disegni, allegati, voci: Map id -> { percorso, rev, peso, quando }, eliminati: Map id -> [{ rev, percorso, revSegno, quando }], adesso }
//   adesso = la data più recente fra quelle scritte da Dropbox: serve per le scadenze, e non dipende dall'orologio di qui
function sincRemoto(voci) {
  const r = { disegni: new Map(), allegati: new Map(), voci: new Map(), eliminati: new Map(), adesso: 0 };
  for (const v of voci) {
    const quando = Date.parse(v.server_modified) || 0, dato = { percorso: v.path_lower, rev: v.rev, peso: v.size || 0, quando };
    r.adesso = Math.max(r.adesso, quando);
    let m;
    if ((m = /^\/disegni\/([a-z0-9_]+)\.lucido$/.exec(v.path_lower))) r.disegni.set(sincDaNomeFile(m[1]), dato);
    else if ((m = /^\/allegati\/([a-z0-9_]+)\.allegato$/.exec(v.path_lower))) r.allegati.set(sincDaNomeFile(m[1]), dato);
    else if ((m = /^\/voci\/([a-z0-9_]+)\.json$/.exec(v.path_lower))) r.voci.set(sincDaNomeFile(m[1]), dato);
    else if ((m = /^\/eliminati\/([a-z0-9_]+)-([a-z0-9]+)\.json$/.exec(v.path_lower))) {
      const id = sincDaNomeFile(m[1]);
      r.eliminati.set(id, [...(r.eliminati.get(id) || []), { rev: m[2], percorso: v.path_lower, revSegno: v.rev, quando }]);
    }
  }
  return r;
}
const sincJson = valore => new Blob([JSON.stringify(valore)], { type: 'application/json' });

// ---------- allegati ----------
const sincPresenti = new Set();                     // allegati che si sa di avere: non si rileggono a ogni giro
async function sincAllegatoQui(id) {
  if (sincPresenti.has(id)) return true;
  const a = await allegatoLeggi(id);
  if (a) sincPresenti.add(id);
  return !!a;
}
// un allegato può essere a sua volta un disegno tenuto in copia, con allegati suoi (36-riferimenti.js)
async function sincDentro(a) {
  if (!/\.(lucido|json)$/i.test(a.nome || '')) return null;
  try { return JSON.parse(new TextDecoder().decode(await rifByte(a.dati))); } catch (e) { return null; }
}
// sincAllegatiDi(valore, remoto) -> gli id degli allegati che un disegno nomina, in qualunque campo: un modulo nuovo non deve fare nulla
async function sincAllegatiDi(valore, remoto, trovati = new Set()) {
  const testo = JSON.stringify(valore), nominati = new Set((Array.isArray(valore.sottofondi) ? valore.sottofondi : []).map(s => s && s.allegato).filter(Boolean));
  const possibili = new Set([...nominati, ...[...testo.matchAll(/"(a[a-z0-9]{8,30})"/g)].map(m => m[1])]);
  for (const id of possibili) {
    if (trovati.has(id)) continue;
    const a = await allegatoLeggi(id);
    if (!a && !remoto.allegati.has(id) && !nominati.has(id)) continue;
    trovati.add(id);
    const dentro = a && await sincDentro(a);
    if (dentro) await sincAllegatiDi(dentro, remoto, trovati);
  }
  return [...trovati];
}
async function sincAllegatiSu(ids, remoto) {
  for (const id of ids) {
    if (remoto.allegati.has(id)) continue;
    const a = await allegatoLeggi(id);
    if (!a) continue;                               // non c'è nemmeno qui: lo manderà chi ce l'ha
    const byte = await rifByte(a.dati), testa = JSON.stringify({ id, disegno: a.disegno, nome: a.nome, tipo: a.tipo, creato: a.creato, peso: byte.byteLength });
    let meta = {};
    try { meta = await sincMetti(sincPercorso('allegati', id), new Blob([testa + '\n', byte]), null); } catch (e) { if (e.tipo !== 'conflitto') throw e; }   // l'ha già messo un altro
    remoto.allegati.set(id, { percorso: sincPercorso('allegati', id), rev: meta.rev, peso: byte.byteLength, quando: remoto.adesso });
  }
}
// restituisce gli id, compresi quelli che si scoprono dentro un disegno tenuto in copia
async function sincAllegatiGiu(ids, remoto) {
  const tutti = new Set(ids);
  for (const id of tutti) {                         // l'insieme cresce mentre lo si percorre
    if (await sincAllegatoQui(id) || !remoto.allegati.has(id)) continue;
    const R = remoto.allegati.get(id), { byte } = await sincScarica(R.percorso, R.peso), fine = byte.indexOf(10);
    let testa = null;
    try { testa = JSON.parse(new TextDecoder().decode(byte.subarray(0, fine))); } catch (e) { /* sotto */ }
    const dati = byte.slice(fine + 1);
    if (!testa || testa.id !== id || testa.peso !== dati.byteLength) throw new SincErrore('illeggibile', 'Un allegato su Dropbox non si legge');
    const a = { id, disegno: testa.disegno, nome: testa.nome, tipo: testa.tipo, creato: testa.creato, dati: new Blob([dati], { type: testa.tipo || 'application/octet-stream' }) };
    if (!await allegatoMetti(a)) throw sincArchivio();
    sincPresenti.add(id);
    SINC_GANCI.allegato(id);
    const dentro = await sincDentro(a);
    if (dentro) for (const altro of await sincAllegatiDi(dentro, remoto)) tutti.add(altro);
  }
  return [...tutti];
}
const sincArchivio = () => new SincErrore('archivio', 'Il browser non lascia scrivere: manca spazio?');
const sincCambiato = () => new SincErrore('cambiato', 'Il disegno è cambiato qui nel frattempo');

// ---------- un disegno ----------
// sincLocale(id, voce, base) -> il disegno di qui: { doc, impronta, modificato, cambiato } (doc è null se non è cambiato: si legge solo se serve)
async function sincLocale(id, voce, base) {
  if (base && voce.modificato === base.modificato) return { doc: null, impronta: base.impronta, modificato: voce.modificato, cambiato: false };
  const doc = await sincLeggiQui(id), impronta = await sincImpronta(doc);
  return { doc, impronta, modificato: doc.modificato, cambiato: !base || impronta !== base.impronta };
}
async function sincLeggiQui(id) {
  const letto = await magazzinoLeggi(id);
  if (letto.esito === 'ok') return letto.doc;
  if (letto.esito === 'assente') throw sincCambiato();
  throw letto.esito === 'chiuso' ? sincArchivio() : new SincErrore('illeggibile', 'Il disegno salvato qui non si legge');
}
// sincRicevi(R, id) -> il disegno su Dropbox: { doc, impronta, rev }
async function sincRicevi(R, id) {
  const { byte, rev } = await sincScarica(R.percorso, R.peso);
  let doc;
  try { doc = docControlla(JSON.parse(new TextDecoder().decode(byte))); }
  catch (e) { throw e.piuNuovo ? new SincErrore('piuNuovo', 'Scritto da una versione più nuova: aggiorna l\'app') : new SincErrore('illeggibile', 'Su Dropbox c\'è un file che non si legge'); }
  if (doc.id !== id) throw new SincErrore('illeggibile', 'Su Dropbox c\'è un file che non si legge');
  return { doc, impronta: await sincImpronta(doc), rev: rev || R.rev };
}
// sincLega: qui e su Dropbox c'è la stessa cosa. È l'ultimo passo di ogni strada.
function sincLega(id, { rev, impronta, modificato, nome, allegati }) { sincSegnaStato(s => { s.disegni[id] = { rev, impronta, modificato, nome, allegati }; }); }

async function sincCaricaDisegno(id, L, rev, g) {
  const doc = L.doc || await sincLeggiQui(id), allegati = await sincAllegatiDi(doc, g.remoto);
  await sincAllegatiSu(allegati, g.remoto);         // prima gli allegati: chi riceve il disegno li trova già
  sincSegnaStato(s => { s.disegni[id] = { ...s.disegni[id], inviata: L.impronta }; });
  const meta = await sincMetti(sincPercorso('disegni', id), sincJson(doc), rev);
  sincLega(id, { rev: meta.rev, impronta: L.impronta, modificato: L.modificato, nome: doc.nome, allegati });
  g.remoto.disegni.set(id, { percorso: sincPercorso('disegni', id), rev: meta.rev, peso: 0, quando: g.remoto.adesso });
  return doc;
}
// sincScriviQui(id, A, L): la versione arrivata prende il posto di quella di qui (L), o entra se qui non c'era (L = null)
async function sincScriviQui(id, A, L, g) {
  const nominati = await sincAllegatiDi(A.doc, g.remoto), se = L ? L.modificato : null;
  for (const a of nominati) sincPresenti.delete(a);
  const allegati = await sincAllegatiGiu(nominati, g.remoto);
  if (L && SINC_GANCI.aperto(id)) {
    const esito = await SINC_GANCI.sostituisci(A.doc, L.modificato);
    if (esito !== 'ok') throw esito === 'archivio' ? sincArchivio() : new SincErrore('occupato', 'Il disegno aperto è in uso');
  } else {
    if (!await magazzinoSalva(A.doc, { tenere: true, se })) throw await sincPerche(id, se);
    SINC_GANCI.scritto(id, A.doc.modificato);
  }
  sincSegnaStato(s => { delete s.eliminati[id]; });
  sincLega(id, { rev: A.rev, impronta: A.impronta, modificato: A.doc.modificato, nome: A.doc.nome, allegati });
}
// una scrittura condizionata non è riuscita: perché il disegno è cambiato, o perché non si scrive?
async function sincPerche(id, se) {
  const adesso = await magazzinoLeggi(id);
  if (adesso.esito === 'illeggibile') return new SincErrore('illeggibile', 'Il disegno salvato qui non si legge');
  return (adesso.doc ? adesso.doc.modificato : null) !== se ? sincCambiato() : sincArchivio();
}
async function sincTogliSegni(id, g, tieni = () => false) {
  for (const t of g.remoto.eliminati.get(id) || []) if (!tieni(t)) await sincTogli(t.percorso, t.revSegno);
}

// sincConflitto: cambiato qui e su Dropbox. La copia ha un id che dipende dal contenuto: se il giro si ferma a metà e riparte, non ne nasce un'altra.
async function sincConflitto(id, L, A, g) {
  const doc = L.doc || await sincLeggiQui(id), idCopia = 'd' + (await sincSha(id + '/' + L.impronta)).slice(0, 18), nome = sincNomeCopia(doc.nome, L.modificato);
  const gia = (await magazzinoLeggi(idCopia)).esito;
  if (gia === 'chiuso') throw sincArchivio();
  if (gia !== 'assente') return sincScriviQui(id, A, L, g);   // la copia c'è già, da un giro interrotto
  if (!SINC_GANCI.aperto(id)) {
    if (!await magazzinoSalva({ ...doc, id: idCopia, nome }, { tenere: true, se: null })) throw await sincPerche(idCopia, null);
  } else {
    const esito = await SINC_GANCI.copia(id, L.modificato, idCopia, nome);
    if (esito !== 'ok') throw esito === 'archivio' ? sincArchivio() : new SincErrore('occupato', 'Il disegno aperto è in uso');
  }
  g.esito.copie.push(nome);
  g.esito.ancora = true;                            // la copia sale al giro dopo, come un disegno nuovo
  await sincScriviQui(id, A, L, g);
}

async function sincDisegno(id, g) {
  const s = sincStato(), nota = s.disegni[id], base = nota && nota.rev ? nota : null, inviata = nota && nota.inviata;
  const R = g.remoto.disegni.get(id), segni = g.remoto.eliminati.get(id) || [], nome = (g.locali.get(id) || nota || {}).nome || id;
  const eliminatoLa = segni.length > 0 && (!R || segni.some(t => t.rev === R.rev));
  let voce = g.locali.get(id), eliminatoQui = !!s.eliminati[id];
  if (eliminatoQui) {                               // rimesso con "Annulla" o da una copia? Allora non è più eliminato
    const letto = await magazzinoLeggi(id);
    if (letto.esito === 'chiuso') throw sincArchivio();
    if (letto.esito !== 'assente') { sincSegnaStato(x => { delete x.eliminati[id]; }); eliminatoQui = false; voce = voce || { modificato: null, nome }; }
    else voce = null;
  }

  if (!voce) {
    if (!eliminatoQui) {
      if (R && eliminatoLa) await sincTogli(R.percorso, R.rev);   // un'eliminazione rimasta a metà
      else if (R) { const A = await sincRicevi(R, id); await sincScriviQui(id, A, null, g); g.esito.ricevuti.push(A.doc.nome); await sincTogliSegni(id, g); return; }
      if (nota) sincScorda(id);
      return;
    }
    // eliminato qui: vale solo per la versione che qui si conosceva
    let rev = base && (!R || R.rev === base.rev) ? base.rev : null, A = null;
    if (R && !rev) { A = await sincRicevi(R, id); if ((base && A.impronta === base.impronta) || A.impronta === inviata) rev = A.rev; }
    if (R && !rev) { await sincScriviQui(id, A, null, g); g.esito.tornati.push(A.doc.nome); await sincTogliSegni(id, g); return; }
    if (rev && !segni.some(t => t.rev === rev)) {
      try { await sincMetti('/eliminati/' + sincNomeFile(id) + '-' + rev + '.json', sincJson({ id, nome, rev }), null); } catch (e) { if (e.tipo !== 'conflitto') throw e; }
    }
    if (R) await sincTogli(R.percorso, rev);
    sincScorda(id);
    if (rev) g.esito.tolti.push(nome);
    return;
  }

  const L = await sincLocale(id, voce, base);
  if (eliminatoLa) {
    if (base && !L.cambiato) {                      // qui nessuno l'ha toccato: l'eliminazione vale anche qui
      if (SINC_GANCI.aperto(id)) { g.esito.daChiudere.push(nome); return; }   // non sparisce sotto gli occhi: quando si apre un altro disegno
      if (!await magazzinoElimina(id, { se: L.modificato })) throw await sincPerche(id, L.modificato);
      sincScorda(id);
      SINC_GANCI.eliminato(id);
      if (R) await sincTogli(R.percorso, R.rev);
      g.esito.eliminati.push(nome);
      return;
    }
    await sincCaricaDisegno(id, L, R ? R.rev : null, g);
    await sincTogliSegni(id, g);
    g.esito.rimessi.push(nome);
    return;
  }
  if (!R) {
    if (!base && sincVuoto(L.doc || await sincLeggiQui(id))) return;
    await sincCaricaDisegno(id, L, null, g);
    g.esito.caricati.push(nome);
    return;
  }
  if (base && R.rev === base.rev) {
    if (L.cambiato) { await sincCaricaDisegno(id, L, R.rev, g); g.esito.caricati.push(nome); }
    else {
      if (L.modificato !== base.modificato) sincSegnaStato(x => { if (x.disegni[id]) x.disegni[id].modificato = L.modificato; });
      const ids = base.allegati || [];              // un allegato che manca da una delle due parti si rimette
      await sincAllegatiSu(ids, g.remoto);
      await sincAllegatiGiu(ids, g.remoto);
    }
    return sincTogliSegni(id, g);
  }
  const A = await sincRicevi(R, id);
  if (A.impronta === L.impronta) {
    const allegati = await sincAllegatiGiu(await sincAllegatiDi(A.doc, g.remoto), g.remoto);
    await sincAllegatiSu(allegati, g.remoto);
    sincLega(id, { rev: A.rev, impronta: A.impronta, modificato: L.modificato, nome: A.doc.nome, allegati });
  } else if (base && !L.cambiato) { await sincScriviQui(id, A, L, g); g.esito.ricevuti.push(A.doc.nome); }
  else if ((base && A.impronta === base.impronta) || A.impronta === inviata) { await sincCaricaDisegno(id, L, A.rev, g); g.esito.caricati.push(nome); }
  else await sincConflitto(id, L, A, g);
  await sincTogliSegni(id, g);
}

// ---------- una voce di un altro modulo ----------
async function sincUnaVoce(v, g) {
  const base = sincStato().voci[v.nome], R = g.remoto.voci.get(v.nome), percorso = sincPercorso('voci', v.nome);
  const mio = await v.leggi(), c = mio !== null && mio !== undefined, mia = c ? await sincSha(sincTesto(mio)) : null;
  const manda = async (valore, impronta, rev) => {
    const meta = await sincMetti(percorso, sincJson({ formato: '{{NOME}}-voce', versione: 1, nome: v.nome, valore }), rev);
    sincSegnaStato(s => { s.voci[v.nome] = { rev: meta.rev, impronta }; });
  };
  if (!R) { if (c) await manda(mio, mia, null); return; }
  if (base && base.rev === R.rev) { if (c && mia !== base.impronta) await manda(mio, mia, R.rev); else if (!c) await scriviVoce(); return; }
  await scriviVoce();
  // prende ciò che c'è su Dropbox, unendolo a ciò che c'è qui se sono cambiati tutti e due
  async function scriviVoce() {
    const { byte, rev } = await sincScarica(R.percorso, R.peso);
    let j = null;
    try { j = JSON.parse(new TextDecoder().decode(byte)); } catch (e) { /* sotto */ }
    if (!j || j.formato !== '{{NOME}}-voce' || j.valore === undefined || j.valore === null) throw new SincErrore('illeggibile', 'Su Dropbox c\'è un file che non si legge');
    if (j.versione > 1) throw new SincErrore('piuNuovo', 'Scritto da una versione più nuova: aggiorna l\'app');
    const altra = await sincSha(sincTesto(j.valore)), qui = base && mia === base.impronta;
    if (c && base && altra === base.impronta) return manda(mio, mia, rev || R.rev);
    const valore = !c || qui || altra === mia ? j.valore : await v.unisci(mio, j.valore), nuova = await sincSha(sincTesto(valore));
    if (nuova !== mia && await v.scrivi(valore, mio) !== true) throw sincCambiato();
    if (nuova === altra) sincSegnaStato(s => { s.voci[v.nome] = { rev: rev || R.rev, impronta: altra }; });
    else await manda(valore, nuova, rev || R.rev);
  }
}

// ---------- un giro ----------
// Pulizie, solo dopo un giro senza intoppi: i segni scaduti o superati, e gli allegati che nessun disegno nomina più da almeno 90 giorni.
async function sincPulisci(g) {
  const s = sincStato(), vecchio = quando => g.remoto.adesso - quando > SINC_GIORNI * 86400000;
  for (const id of g.remoto.eliminati.keys()) { const R = g.remoto.disegni.get(id); await sincTogliSegni(id, g, t => !vecchio(t.quando) && !(R && R.rev !== t.rev)); }
  const usati = new Set();
  for (const id of g.remoto.disegni.keys()) { if (!s.disegni[id] || !s.disegni[id].rev) return; for (const a of s.disegni[id].allegati || []) usati.add(a); }
  for (const [id, a] of g.remoto.allegati) if (!usati.has(id) && vecchio(a.quando)) await sincTogli(a.percorso, a.rev);
}

const sincEsito = () => ({ caricati: [], ricevuti: [], copie: [], eliminati: [], tolti: [], tornati: [], rimessi: [], inUso: [], daChiudere: [], problemi: [], ancora: false });
// sincPassata(esito): confronta tutto una volta. Lancia solo gli errori che fermano (SINC_FERMANO); gli altri finiscono in esito.problemi.
async function sincPassata(esito) {
  await SINC_GANCI.prepara();
  const elenco = await magazzinoElenco();
  if (elenco.esito !== 'ok') throw sincArchivio();
  const g = { esito, remoto: sincRemoto(await sincElenca()), locali: new Map(elenco.disegni.map(v => [v.id, v])) }, s = sincStato();
  esito.ancora = false; esito.problemi = []; esito.inUso = []; esito.daChiudere = [];
  const prova = async (nome, fai) => {
    try { await fai(); }
    catch (e) {
      if (!(e instanceof SincErrore)) throw e;
      if (SINC_FERMANO.includes(e.tipo)) throw e;
      if (['conflitto', 'cambiato', 'manca', 'posto'].includes(e.tipo)) esito.ancora = true;   // qualcosa si è mosso mentre si lavorava: si riguarda
      else if (e.tipo === 'occupato') esito.inUso.push(nome);
      else esito.problemi.push({ nome, tipo: e.tipo, testo: e.message });
    }
  };
  for (const id of new Set([...g.locali.keys(), ...g.remoto.disegni.keys(), ...g.remoto.eliminati.keys(), ...Object.keys(s.disegni), ...Object.keys(s.eliminati)]))
    await prova((g.locali.get(id) || s.disegni[id] || {}).nome || 'Un disegno su Dropbox', () => sincDisegno(id, g));
  for (const v of Object.values(SINC_VOCI)) await prova(v.titolo || v.nome, () => sincUnaVoce(v, g));
  if (!esito.ancora && !esito.problemi.length && !esito.inUso.length && !esito.daChiudere.length) await prova('Pulizie', () => sincPulisci(g));
  return esito;
}
// sincGiro() -> promessa dell'esito: { caricati, ricevuti, copie, eliminati, tolti, tornati, rimessi, inUso, problemi, ancora }
//   caricati, ricevuti  nomi dei disegni andati e arrivati          copie       copie nate da un conflitto
//   eliminati           tolti qui perché eliminati altrove          tolti       eliminazioni di qui portate su Dropbox
//   tornati             eliminati qui ma cambiati altrove: tornano  rimessi     eliminati altrove ma cambiati qui: restano
//   inUso               aspettano che il disegno aperto si liberi   daChiudere  eliminati altrove ma aperti qui: spariscono aprendone un altro
//   problemi            [{ nome, tipo, testo }]: lasciati com'erano ancora      vero se qualcosa si muove ancora: serve un altro giro
// Se il giro si ferma (senza rete, collegamento scaduto) lancia un SincErrore che porta in esito ciò che ha già fatto.
async function sincGiro() {
  if (!sincSegnaStato(() => {})) throw sincArchivio();   // senza memoria ogni giro prenderebbe le modifiche di qui per conflitti: meglio non cominciare
  const esito = sincEsito();
  try { for (let giro = 0; giro < 4; giro++) { await sincPassata(esito); if (!esito.ancora) break; } } catch (e) { e.esito = esito; throw e; }
  if (!esito.ancora && !esito.problemi.length) sincSegnaStato(s => { s.ultimo = Date.now(); });
  return esito;
}
