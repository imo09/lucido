// DISPOSIZIONE DELL'INTERFACCIA, IL MODELLO: dove stanno barre, pannelli e pulsanti. Senza pagina: si prova con node (prove/disposizione.test.mjs).
// La resa a schermo sta in 55b-disposizione-bordi.js (bordi, trascinamento dei pannelli), 55c-disposizione-pulsanti.js (tavolozza e schede)
// e 55d-disposizione-personalizza.js (il pannello Personalizza, il comando, la finestra "Lettura").
//
// Una disposizione è un oggetto di soli dati, tenuto nelle preferenze (D.imp.disposizione). Dice solo ciò che chi usa l'app ha cambiato:
//   aspetto     'classica' (menu e tavolozza) o 'schede' (File e le schede con i gruppi di pulsanti)
//   posti       { sinistra: [['tavolozza']], alto: [], destra: [['lucidi', 'proprieta'], ['assistente']], basso: [] }, o null se non è cambiato nulla:
//               per ogni bordo le colonne da sinistra a destra, per ogni colonna i pannelli dall'alto in basso. In alto e in basso i pannelli
//               stanno uno accanto all'altro, quindi ogni colonna ne ha uno solo
//   misure      { lucidi: 260, alto: 180 }: larghezza della colonna (con il nome del suo primo pannello), altezza delle strisce in alto e in basso
//   nascosti    i pannelli tolti dalla vista
//   strumenti   { tolti: ['raccorda'], gruppi: { modifica: ['copia', 'sposta'] }, ordine: ['disegna', ...], schede: { misure: 'inizio' } }
// Ogni comando ha il suo pulsante: con la sua icona, o con la sua sigla se l'icona non c'è. tavolozza: false lo lascia fuori; tavolozza: 'altri'
// lo mette, nell'aspetto classico, nel menu del pulsante "Altri" in fondo al suo gruppo; con le schede ha un pulsante suo, che se manca spazio resta con la sola icona.
// Un comando o un pannello registrato dopo, che la disposizione salvata non conosce, va da solo al suo posto di partenza.

const DISP_LATI = ['sinistra', 'alto', 'destra', 'basso'];
const DISP_ASPETTI = [['classica', 'Classica'], ['schede', 'A schede']];

// ---------- schede ----------
// schedaNastro({ id, titolo, ordine }): una scheda della disposizione a schede. Compare se ha almeno un pulsante.
const SCHEDE_NASTRO = {};
function schedaNastro(def) { return SCHEDE_NASTRO[def.id] = { ordine: 100, ...def }; }
[['inizio', 'Inizio'], ['edilizia', 'Edilizia'], ['annota', 'Annota'], ['inserisci', 'Inserisci'], ['tavole', 'Tavole'], ['vista', 'Vista']]
  .forEach(([id, titolo], i) => schedaNastro({ id, titolo, ordine: (i + 1) * 10 }));

// ---------- gruppi di pulsanti: i valori di partenza dei gruppi che ci sono già ----------
// Un gruppo di comandi è anche un gruppo di pulsanti. Chi registra un gruppo può dire scheda, posto, icona, raccolto, pulsanti (docs/contratti.md, G7):
// quello che dice vince su questa tabella. Un gruppo che non è qui e non dice nulla va nella scheda Inserisci, al posto del suo ordine.
// Il posto mette vicini, in una colonna di quattro pulsanti, un gruppo da tre e uno da uno: così a 1280 x 800 non si scorre.
const DISP_GRUPPI = {
  disegna: { scheda: 'inizio', posto: 10 }, edilizia: { scheda: 'edilizia', posto: 15 }, esterni: { scheda: 'edilizia', posto: 55, raccolto: 'classica', icona: 'tracciato' }, modifica: { scheda: 'inizio', posto: 20 },
  selezione: { scheda: 'inizio', posto: 25 }, annota: { scheda: 'annota', posto: 30 }, lucidi: { scheda: 'inizio', posto: 54, raccolto: 'classica', icona: 'lucido' },
  interroga: { scheda: 'annota', posto: 45 }, legende: { scheda: 'annota', posto: 47 }, blocchi: { scheda: 'inserisci', posto: 50 },
  sottofondi: { scheda: 'inserisci', posto: 57, raccolto: true, icona: 'sottofondo-immagine' }, vista: { scheda: 'vista', posto: 26, raccolto: 'classica', icona: 'zoom' },
  tavole: { scheda: 'tavole', posto: 48, raccolto: 'classica', icona: 'tavola' }, file: { scheda: 'inserisci', posto: 52, raccolto: 'classica', icona: 'cartella' },
  aiuto: { scheda: 'vista', posto: 90, pulsanti: 'schede' }, assistente: { pulsanti: false }
};
// I comandi che stanno fra i pulsanti di un gruppo diverso dal loro, e quelli la cui icona non porta il loro nome.
const DISP_COMANDI = { stampa: 'tavole', etichettavani: 'annota', scaladisegno: 'vista' };
const DISP_ICONE = { blocco: 'creablocco' };

// dispGruppo('tavole', 'schede') -> { id, titolo, scheda, posto, raccolto, icona, pulsanti }: raccolto può valere per un aspetto solo
function dispGruppo(id, aspetto = dispAttuale().aspetto) {
  const g = GRUPPI[id], base = DISP_GRUPPI[id] || {}, scegli = campo => (g[campo] !== undefined ? g[campo] : base[campo]);
  const posto = scegli('posto'), pulsanti = scegli('pulsanti'), scheda = scegli('scheda'), raccolto = scegli('raccolto');
  return { id, titolo: g.titolo, scheda: SCHEDE_NASTRO[scheda] ? scheda : 'inserisci', posto: posto === undefined ? g.ordine : posto, raccolto: raccolto === true || raccolto === aspetto, icona: scegli('icona') || null, pulsanti: pulsanti === undefined ? true : pulsanti };
}
// dispIcona(comando) -> il nome della sua icona, o null: quella dichiarata, poi quella di ICONE che porta il suo nome
function dispIcona(def) { return [def.icona, DISP_ICONE[def.nome], def.nome].find(nome => nome && ICONE[nome]) || null; }
// voceIcona(voce) -> il nome dell'icona di una voce di menu o del clic destro: quella dichiarata, oppure quella del suo comando
function voceIcona(v) { const def = v.comando && comandoTrova(v.comando); return v.icona || (def && dispIcona(def)) || null; }
const dispGruppoDi = def => def.gruppoPulsanti && GRUPPI[def.gruppoPulsanti] ? def.gruppoPulsanti : DISP_COMANDI[def.nome] || def.gruppo;

// ---------- la disposizione in uso ----------
const dispVuota = () => ({ aspetto: 'classica', posti: null, misure: {}, nascosti: [], strumenti: { tolti: [], gruppi: {}, ordine: [], schede: {} } });
// dispOrdina(dati) -> una disposizione completa e in ordine. Ciò che non ha la forma giusta torna al valore di partenza: non può bloccare l'app.
function dispOrdina(dati) {
  const d = dati && typeof dati === 'object' ? dati : {}, vuota = dispVuota();
  const nomi = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))] : []), oggetto = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const posti = d.posti && typeof d.posti === 'object' ? Object.fromEntries(DISP_LATI.map(lato => [lato, (Array.isArray(d.posti[lato]) ? d.posti[lato] : []).map(nomi).filter(c => c.length)])) : null;
  const s = oggetto(d.strumenti);
  return { aspetto: DISP_ASPETTI.some(([a]) => a === d.aspetto) ? d.aspetto : vuota.aspetto, posti,
    misure: Object.fromEntries(Object.entries(oggetto(d.misure)).filter(([, v]) => Number.isFinite(v) && v > 0)), nascosti: nomi(d.nascosti),
    strumenti: { tolti: nomi(s.tolti), gruppi: Object.fromEntries(Object.entries(oggetto(s.gruppi)).map(([k, v]) => [k, nomi(v)])), ordine: nomi(s.ordine),
      schede: Object.fromEntries(Object.entries(oggetto(s.schede)).filter(([, v]) => typeof v === 'string')) } };
}
const dispAttuale = () => dispOrdina(typeof D !== 'undefined' && D ? D.imp.disposizione : null);
const dispCopia = d => JSON.parse(JSON.stringify(d));

// ---------- pannelli: chi sta dove ----------
// dispPosti(disposizione, pannelli) -> { sinistra, alto, destra, basso }: tutte le colonne, con i pannelli di partenza e quelli arrivati dopo.
//   pannelli = PANNELLI (54-registri.js). La tavolozza è un pannello come gli altri, con id 'tavolozza', ma sta sempre in una colonna sua.
function dispPosti(d, pannelli = PANNELLI) {
  const elenco = Object.values(pannelli).sort((a, b) => a.ordine - b.ordine), noti = new Set(['tavolozza', ...elenco.map(p => p.id)]), messi = new Set();
  const posti = Object.fromEntries(DISP_LATI.map(lato => [lato, []]));
  if (d.posti) for (const lato of DISP_LATI) for (const colonna of d.posti[lato]) {
    const suoi = colonna.filter(id => noti.has(id) && !messi.has(id) && messi.add(id));
    if (lato === 'alto' || lato === 'basso') posti[lato].push(...suoi.map(id => [id]));
    else {
      if (suoi.includes('tavolozza') && suoi.length > 1) posti[lato].push(['tavolozza']);
      const altri = suoi.length > 1 ? suoi.filter(id => id !== 'tavolozza') : suoi;
      if (altri.length) posti[lato].push(altri);
    }
  }
  if (!messi.has('tavolozza')) posti.sinistra.unshift(['tavolozza']);
  for (const p of elenco) {
    if (messi.has(p.id)) continue;
    if (p.zona === 'laterale') { posti.destra.push([p.id]); continue; }
    const pila = posti.destra.find(c => c.some(id => pannelli[id] && pannelli[id].zona === 'destra'));
    if (pila) pila.push(p.id); else posti.destra.unshift([p.id]);
  }
  return posti;
}
const dispLatoDi = (posti, id) => DISP_LATI.find(lato => posti[lato].some(c => c.includes(id)));
// dispSposta(disposizione, 'lucidi', dove) -> la disposizione nuova. dove è uno di questi:
//   { lato: 'sinistra' }                                  in quel bordo, in una colonna nuova accanto al disegno
//   { accanto: 'proprieta', come: 'sopra' | 'sotto' }     nella stessa colonna di un altro pannello
//   { accanto: 'proprieta', come: 'prima' | 'dopo' }      in una colonna nuova, a sinistra o a destra della sua
function dispSposta(d, id, { lato, accanto, come }, pannelli = PANNELLI) {
  if (accanto === id) return d;
  const nuova = dispCopia(d), posti = dispPosti(d, pannelli);
  for (const l of DISP_LATI) posti[l] = posti[l].map(c => c.filter(x => x !== id)).filter(c => c.length);
  if (accanto) {
    const l = dispLatoDi(posti, accanto), i = posti[l].findIndex(c => c.includes(accanto)), colonna = posti[l][i], inFila = l === 'alto' || l === 'basso';
    if ((come === 'sopra' || come === 'sotto') && !inFila && id !== 'tavolozza' && accanto !== 'tavolozza') colonna.splice(colonna.indexOf(accanto) + (come === 'sotto' ? 1 : 0), 0, id);
    else posti[l].splice(i + (come === 'dopo' || come === 'sotto' ? 1 : 0), 0, [id]);
  } else if (lato === 'destra') posti.destra.unshift([id]); else posti[lato].push([id]);
  nuova.posti = posti;
  nuova.nascosti = nuova.nascosti.filter(x => x !== id);
  return nuova;
}
function dispNascondi(d, id, nascosto = true) { const nuova = dispCopia(d); nuova.nascosti = nuova.nascosti.filter(x => x !== id); if (nascosto) nuova.nascosti.push(id); return nuova; }

// ---------- pulsanti ----------
// dispFila(base, salvata) -> i nomi nell'ordine salvato; quelli che la fila salvata non conosce entrano dopo il loro vicino di partenza
function dispFila(base, salvata) {
  const fila = salvata.slice();
  base.forEach((nome, i) => {
    if (fila.includes(nome)) return;
    const vicino = base.slice(0, i).findLast(x => fila.includes(x));
    fila.splice(vicino ? fila.indexOf(vicino) + 1 : 0, 0, nome);
  });
  return fila;
}
// dispStrumenti(disposizione, aspetto) -> [{ id, titolo, scheda, raccolto, icona, comandi: [definizioni], altri: [nomi] }]: i gruppi di pulsanti, in ordine,
// senza quelli vuoti. altri: i comandi che nell'aspetto classico stanno nel menu "Altri" del gruppo; messo a mano in un posto, un comando ne esce.
function dispStrumenti(d, aspetto = d.aspetto) {
  const { tolti, gruppi, ordine, schede } = d.strumenti, scelti = {};
  for (const id in gruppi) for (const n of gruppi[id]) scelti[n] = id;
  const base = Object.fromEntries(Object.keys(GRUPPI).map(id => [id, []]));
  for (const def of comandiElenco()) {
    const suo = dispGruppoDi(def);
    if (def.tavolozza !== false && (scelti[def.nome] || suo) === suo && !tolti.includes(def.nome)) base[suo].push(def);
  }
  for (const id in base) base[id].sort((a, b) => (a.tavolozza === 'altri') - (b.tavolozza === 'altri') || a.ordine - b.ordine);
  const info = Object.keys(GRUPPI).map(id => dispGruppo(id, aspetto)).filter(g => g.pulsanti === true || (g.pulsanti === aspetto) || (gruppi[g.id] || []).length).sort((a, b) => a.posto - b.posto);
  const fila = dispFila(info.map(g => g.id), ordine.filter(id => info.some(g => g.id === id)));
  return fila.map(id => {
    const g = info.find(x => x.id === id), partenza = g.pulsanti === true || g.pulsanti === aspetto ? base[id].map(c => c.nome) : [];
    const comandi = dispFila(partenza, (gruppi[id] || []).filter(n => COMANDI[n] && !tolti.includes(n))).map(n => COMANDI[n]);
    const altri = g.raccolto || aspetto === 'schede' ? [] : comandi.filter(c => c.tavolozza === 'altri' && !(gruppi[id] || []).includes(c.nome)).map(c => c.nome);
    return { ...g, scheda: SCHEDE_NASTRO[schede[id]] ? schede[id] : g.scheda, comandi, altri };
  }).filter(g => g.comandi.length);
}
// dispPulsante(disposizione, 'copia', { gruppo: 'modifica', prima: 'ruota' }) -> il pulsante va in quel gruppo, prima di un altro; senza "prima", in fondo
function dispPulsante(d, nome, { gruppo, prima = null }) {
  if (prima === nome) return d;
  const nuova = dispCopia(d), s = nuova.strumenti, attuale = dispStrumenti(d).find(g => g.id === gruppo);
  const fila = (attuale && !attuale.raccolto ? attuale.comandi.filter(c => c.tavolozza !== 'altri' || c.nome === prima || (s.gruppi[gruppo] || []).includes(c.nome)).map(c => c.nome) : s.gruppi[gruppo] || []).filter(n => n !== nome);
  for (const id in s.gruppi) s.gruppi[id] = s.gruppi[id].filter(n => n !== nome);
  s.tolti = s.tolti.filter(n => n !== nome);
  fila.splice(prima && fila.includes(prima) ? fila.indexOf(prima) : fila.length, 0, nome);
  s.gruppi[gruppo] = fila;
  return nuova;
}
function dispTogliPulsante(d, nome) {
  const nuova = dispCopia(d), s = nuova.strumenti;
  for (const id in s.gruppi) s.gruppi[id] = s.gruppi[id].filter(n => n !== nome);
  const suo = COMANDI[nome] && dispGruppo(dispGruppoDi(COMANDI[nome]), d.aspetto);
  if (!(suo && suo.raccolto) && !s.tolti.includes(nome)) s.tolti.push(nome);   // il comando di un gruppo raccolto torna nel suo menu
  return nuova;
}
// dispPasso(disposizione, 'copia', -1) -> il pulsante un posto prima (o dopo) nel suo gruppo
function dispPasso(d, nome, verso) {
  const g = dispStrumenti(d).find(g => !g.raccolto && g.comandi.some(c => c.nome === nome));
  if (!g) return d;
  const fila = g.comandi.map(c => c.nome).filter(n => !g.altri.includes(n)), i = fila.indexOf(nome), j = i + verso;
  if (i < 0 || j < 0 || j >= fila.length) return d;
  return dispPulsante(d, nome, { gruppo: g.id, prima: verso < 0 ? fila[j] : fila[j + 1] || null });
}
// dispMuoviGruppo(disposizione, 'annota', { prima: 'modifica' } oppure { scheda: 'inizio' } oppure { verso: -1 })
function dispMuoviGruppo(d, id, { prima, scheda, verso }) {
  const nuova = dispCopia(d), s = nuova.strumenti, gruppi = dispStrumenti(d);
  if (scheda) { s.schede[id] = scheda; return nuova; }
  // con le schede ci si muove fra i gruppi della stessa scheda
  const io = gruppi.find(g => g.id === id), vicini = gruppi.filter(g => d.aspetto !== 'schede' || !io || g.scheda === io.scheda).map(g => g.id);
  if (verso) { const j = vicini.indexOf(id) + verso; if (j < 0 || j >= vicini.length) return d; prima = verso < 0 ? vicini[j] : vicini[j + 1] || null; }
  const fila = gruppi.map(g => g.id).filter(x => x !== id), ultimo = vicini.filter(x => x !== id).at(-1);
  if (prima === id) return d;
  fila.splice(prima ? fila.indexOf(prima) : ultimo ? fila.indexOf(ultimo) + 1 : fila.length, 0, id);
  s.ordine = fila;
  return nuova;
}

// ---------- disposizioni salvate con un nome ----------
const dispSalvate = () => (Array.isArray(D.imp.disposizioni) ? D.imp.disposizioni.filter(v => v && typeof v.nome === 'string' && v.nome) : []);
// dispCambia(disposizione): la rende quella in uso, la salva nelle preferenze e lo dice con la notizia 'disposizione'
function dispCambia(d) { D.imp.disposizione = d; salva(); notizia('disposizione'); }
function dispSalvaCome(nome) {
  const pulito = String(nome || '').trim().slice(0, 40);
  if (!pulito) throw erroreUtente('Manca il nome della disposizione', 'argomento');
  D.imp.disposizioni = [...dispSalvate().filter(v => v.nome.toLowerCase() !== pulito.toLowerCase()), { nome: pulito, disposizione: dispCopia(dispAttuale()) }];
  salva(); notizia('disposizione');
  return pulito;
}
const dispTrovaSalvata = nome => { const v = dispSalvate().find(v => v.nome.toLowerCase() === String(nome || '').trim().toLowerCase()); if (!v) throw erroreUtente('La disposizione ' + (nome || '') + ' non c\'è', 'argomento'); return v; };
function dispApriSalvata(nome) { const v = dispTrovaSalvata(nome); dispCambia(dispOrdina(dispCopia(v.disposizione))); return v.nome; }
function dispEliminaSalvata(nome) { const v = dispTrovaSalvata(nome); D.imp.disposizioni = dispSalvate().filter(x => x !== v && x.nome !== v.nome); salva(); notizia('disposizione'); return v.nome; }
