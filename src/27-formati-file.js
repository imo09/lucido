// FORMATI DI FILE: lo strato fra i disegni e i file. Nucleo, senza pagina.
// Ogni formato è un convertitore registrato dal proprio file: il resto dell'app non sa come è fatto un DXF o un DWG,
// chiede a formatoLeggi e formatoScrivi. Il formato proprio è registrato qui sotto.
//
// convertitore({
//   nome: 'dxf',                         una parola minuscola
//   titolo: 'DXF',                       come si chiama nei menu
//   estensioni: ['.dxf'],                minuscole, con il punto; la prima è quella dei file scritti
//   mime: 'application/dxf',
//   binario: false,                      true: leggi riceve un ArrayBuffer e scrivi può restituire un Uint8Array; false: testo
//   copia: false,                        true: il file aperto si lavora sempre in copia, l'originale non si riscrive (DWG); l'app lo dice
//   carica: async () => {},              facoltativa: prepara ciò che serve una volta sola (per esempio una libreria caricata a richiesta)
//   leggi(contenuto, { nome }) -> doc,   facoltativa. Può restituire una promessa. Il doc passa poi da docControlla
//   scrivi(doc, opzioni) -> contenuto    facoltativa. Può restituire una promessa
// })
// leggi può restituire anche { doc, avvisi: ['3 oggetti non convertiti'] }: gli avvisi arrivano a chi ha chiesto la lettura.
const CONVERTITORI = {};
function convertitore(def) {
  if (!/^[a-z][a-z0-9]*$/.test(def.nome || '') || !Array.isArray(def.estensioni) || !def.estensioni.length || (!def.leggi && !def.scrivi)) throw new Error('convertitore: servono nome, estensioni e almeno leggi o scrivi');
  if (CONVERTITORI[def.nome]) throw new Error('convertitore ' + def.nome + ' già registrato');
  return CONVERTITORI[def.nome] = { titolo: def.nome.toUpperCase(), mime: 'application/octet-stream', binario: false, copia: false, pronto: null, ...def };
}
// convertitoreDi('pianta.DXF') -> il convertitore che ne riconosce l'estensione, o undefined. Vince l'estensione più lunga.
function convertitoreDi(nomeFile) {
  const nome = String(nomeFile).toLowerCase();
  return Object.values(CONVERTITORI).flatMap(c => c.estensioni.map(e => [e, c])).filter(([e]) => nome.endsWith(e)).sort((a, b) => b[0].length - a[0].length).map(v => v[1])[0];
}
// estensioniLeggibili() -> ['.lucido', '.json', '.dxf', ...]: per il campo di scelta del file.    formatiScrivibili() -> i convertitori che sanno scrivere
const estensioniLeggibili = () => Object.values(CONVERTITORI).filter(c => c.leggi).flatMap(c => c.estensioni);
const formatiScrivibili = () => Object.values(CONVERTITORI).filter(c => c.scrivi);
const senzaEstensione = nomeFile => { const c = convertitoreDi(nomeFile), e = c && c.estensioni.find(x => nomeFile.toLowerCase().endsWith(x)); return e ? nomeFile.slice(0, -e.length) : nomeFile.replace(/\.[^.]+$/, ''); };
async function convertitorePronto(c) { if (c.carica) await (c.pronto || (c.pronto = c.carica())); }

// formatoLeggi('pianta.dxf', contenuto) -> promessa di { doc, formato, copia, avvisi }. Il documento è già controllato e ha un id nuovo
// (tranne nel formato proprio, che tiene il suo). Se il file non va, la promessa fallisce con un errore scritto per chi usa l'app.
async function formatoLeggi(nomeFile, contenuto) {
  const c = convertitoreDi(nomeFile);
  if (!c || !c.leggi) throw erroreUtente('Formato non riconosciuto: ' + nomeFile, 'formato');
  try {
    await convertitorePronto(c);
    const letto = await c.leggi(contenuto, { nome: nomeFile }), grezzo = letto && letto.doc ? letto.doc : letto;
    const doc = docControlla(c.nome === FORMATO_DOC ? grezzo : { nome: senzaEstensione(nomeFile), ...grezzo, formato: FORMATO_DOC, versione: VERSIONE_DOC, id: idCasuale('d') });
    return { doc, formato: c.nome, copia: c.copia, avvisi: letto && letto.doc && letto.avvisi || [] };
  } catch (e) {
    if (e.utente) throw e;
    throw erroreUtente(e.piuNuovo ? 'Disegno più nuovo: aggiorna l\'app' : 'Questo file non si legge come ' + c.titolo, e.piuNuovo ? 'piu-nuovo' : 'illeggibile');
  }
}
// formatoScrivi('dxf', doc, opzioni) -> promessa di { nomeFile, contenuto, mime }
async function formatoScrivi(nome, doc, opzioni = {}) {
  const c = CONVERTITORI[nome];
  if (!c || !c.scrivi) throw erroreUtente('Non so scrivere il formato ' + nome, 'formato');
  await convertitorePronto(c);
  const pulito = String(doc.nome).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'disegno';
  return { nomeFile: pulito + c.estensioni[0], contenuto: await c.scrivi(doc, opzioni), mime: c.mime };
}

// Il formato proprio: il documento così com'è, in JSON leggibile anche fuori dall'app (Buone prassi B24 e B26).
// Porta formato e versione in testa; un file scritto da una versione più nuova non si apre e lo dice.
convertitore({
  nome: FORMATO_DOC, titolo: 'Disegno {{NOME}}', estensioni: ['.' + FORMATO_DOC, '.json'], mime: 'application/json',
  leggi(testo) { let dati; try { dati = JSON.parse(testo); } catch (e) { throw erroreUtente('Questo file non si legge', 'illeggibile'); } return dati; },
  scrivi: doc => JSON.stringify(doc, null, 1)
});
