// lucido - lavoratore del DWG. Gira in un Web Worker, fuori dalla pagina: carica LibreDWG (libredwg.js e libredwg.wasm, in questa
// cartella) la prima volta che serve e traduce fra DWG e DXF. Il resto lo fa l'app, che il DXF lo sa leggere e scrivere da sé.
//   richiesta: { n, fai: 'leggi', dati: ArrayBuffer del DWG }   risposta: { n, ok, dxf: ArrayBuffer, versione, libreria, errore }
//   richiesta: { n, fai: 'scrivi', dati: testo DXF }            risposta: { n, ok, dwg: ArrayBuffer, libreria, errore }
// "errore" è il codice di LibreDWG: 0 tutto letto, sotto 128 qualche parte saltata, da 128 in su file non convertito.
// Licenza GPL-3.0-or-later, come LibreDWG (file COPYING).

// dwgConverti(modulo, fai, dati): una conversione, sui file del disco in memoria del modulo. Serve anche alle prove, che lo usano con node.
function dwgConverti(M, fai, dati) {
  const via = f => { try { M.FS.unlink(f); } catch (e) { /* non c'era */ } };
  const letto = f => { try { const d = M.FS.readFile(f); return d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength); } catch (e) { return null; } };
  const libreria = M.ccall('lucido_libreria', 'string', [], []);
  try {
    if (fai === 'leggi') {
      M.FS.writeFile('/ingresso.dwg', new Uint8Array(dati));
      const errore = M.ccall('lucido_dwg_dxf', 'number', ['string', 'string'], ['/ingresso.dwg', '/uscita.dxf']), dxf = errore < 128 ? letto('/uscita.dxf') : null;
      return { ok: !!dxf, dxf, errore, versione: M.ccall('lucido_versione', 'string', [], []), libreria };
    }
    M.FS.writeFile('/ingresso.dxf', dati);
    const errore = M.ccall('lucido_dxf_dwg', 'number', ['string', 'string'], ['/ingresso.dxf', '/uscita.dwg']), dwg = errore < 128 ? letto('/uscita.dwg') : null;
    return { ok: !!dwg, dwg, errore, libreria };
  } finally { for (const f of ['/ingresso.dwg', '/uscita.dxf', '/ingresso.dxf', '/uscita.dwg']) via(f); }
}

if (typeof importScripts === 'function') {
  let pronto = null;
  const FILE = ['libredwg.js', 'libredwg.wasm', 'dwg-lavoratore.js'];
  const prepara = () => pronto || (pronto = (async () => {
    importScripts('libredwg.js');
    const risposta = await fetch('libredwg.wasm');
    if (!risposta.ok) throw new Error('libredwg.wasm: ' + risposta.status);
    return LibreDWG({ wasmBinary: await risposta.arrayBuffer(), print: () => {}, printErr: () => {} });
  })());
  // dopo il primo uso i file restano nella memoria dell'app (quella del service worker), così il DWG si apre anche senza rete
  const tieni = async memoria => {
    try { for (const k of await caches.keys()) if (memoria && k.startsWith(memoria)) { const c = await caches.open(k); if (!await c.match(FILE[1])) await c.addAll(FILE); } }
    catch (e) { /* senza memoria si va avanti lo stesso: servirà la rete anche la prossima volta */ }
  };
  self.onmessage = async e => {
    const { n, fai, dati, memoria } = e.data;
    let M;
    try { M = await prepara(); } catch (errore) { pronto = null; self.postMessage({ n, ok: false, guasto: 'carico', dettaglio: String(errore && errore.message || errore) }); return; }
    try {
      const esito = dwgConverti(M, fai, dati);
      self.postMessage({ n, ...esito }, [esito.dxf, esito.dwg].filter(Boolean));
    } catch (errore) { pronto = null; self.postMessage({ n, ok: false, guasto: 'conversione', dettaglio: String(errore && errore.message || errore) }); }   // dopo un arresto il modulo si ricarica
    tieni(memoria);
  };
}
if (typeof module !== 'undefined') module.exports = { dwgConverti };
