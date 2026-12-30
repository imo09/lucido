// DWG: lettura e scrittura con LibreDWG compilata in WebAssembly (lib/libredwg/, licenza GPL-3.0). Nucleo, senza pagina.
// LibreDWG traduce fra DWG e DXF; il DXF lo leggiamo e lo scriviamo noi (35-dxf.js): così DWG e DXF danno lo stesso disegno.
// La libreria non sta nella pagina: si carica solo quando si apre o si salva un DWG, in un Web Worker, e dopo il primo uso resta
// nella memoria dell'app per funzionare senza rete.
//   dwgLeggi(ArrayBuffer, { unita }) -> promessa di { doc, avvisi, rapporto }     legge i DWG da R13 a 2018 (e alcuni più vecchi)
//   dwgScrivi(doc)                   -> promessa di { dati: Uint8Array, avvisi }  scrive nel formato di AutoCAD 2000
// Un DWG si apre sempre in copia (copia: true): l'originale non si riscrive mai. LibreDWG non garantisce una conversione senza perdite:
// ciò che non passa viene contato e detto, e il file scritto viene riletto per controllare che gli oggetti ci siano tutti.

const DWG_CARTELLA = 'lib/libredwg/';
let dwgMotore = null, dwgLavoratore = null, dwgConto = 0, dwgRiposo = 0;
const dwgAttese = new Map();
// dwgUsa(motore): nelle prove senza browser il motore è una funzione (fai, dati) -> esito, al posto del Web Worker
function dwgUsa(motore) { dwgMotore = motore; }

// dwgChiedi('leggi' | 'scrivi', dati) -> promessa dell'esito del lavoratore
function dwgChiedi(fai, dati) {
  if (!dwgMotore && typeof Worker === 'undefined') return Promise.reject(erroreUtente('Qui il DWG non si può convertire: serve un browser', 'formato'));
  return (dwgMotore ? Promise.resolve().then(() => dwgMotore(fai, dati)) : new Promise((ok, no) => {
    if (!dwgLavoratore) {
      dwgLavoratore = new Worker(DWG_CARTELLA + 'dwg-lavoratore.js');
      dwgLavoratore.onmessage = e => { const attesa = dwgAttese.get(e.data.n); if (attesa) { dwgAttese.delete(e.data.n); attesa.ok(e.data); } };
      dwgLavoratore.onerror = e => {   // il file del lavoratore non è arrivato (senza rete al primo uso), oppure si è fermato
        if (e.preventDefault) e.preventDefault();
        for (const attesa of dwgAttese.values()) attesa.ok({ ok: false, guasto: 'carico' });
        dwgAttese.clear(); dwgLavoratore.terminate(); dwgLavoratore = null;
      };
    }
    const n = ++dwgConto;
    dwgAttese.set(n, { ok, no });
    dwgLavoratore.postMessage({ n, fai, dati, memoria: '{{NOME}}-{{VERSIONE}}-' });
  })).then(esito => {
    // la libreria occupa decine di MB: un minuto dopo l'ultimo uso il lavoratore si chiude, e alla prossima richiesta riparte
    if (dwgLavoratore) { clearTimeout(dwgRiposo); dwgRiposo = setTimeout(() => { if (dwgLavoratore && !dwgAttese.size) { dwgLavoratore.terminate(); dwgLavoratore = null; } }, 60000); }
    if (esito.guasto === 'carico') throw erroreUtente('Il convertitore DWG non si è caricato: la prima volta serve la rete. Riprova', 'rete');
    return esito;
  });
}
// dwgCarica(): prepara il convertitore prima che serva. Se non riesce non lo dice qui: lo dirà la lettura o la scrittura, che riprovano.
const dwgCarica = async () => {};

// dwgSigla(dati) -> 'AC1027': i primi sei caratteri di un DWG dicono la versione
const dwgSigla = dati => String.fromCharCode(...new Uint8Array(dati.slice(0, 6)));

async function dwgLeggi(contenuto, opzioni = {}) {
  const dati = ArrayBuffer.isView(contenuto) ? contenuto.buffer.slice(contenuto.byteOffset, contenuto.byteOffset + contenuto.byteLength) : contenuto, sigla = dwgSigla(dati);
  if (!/^(AC1|AC2|MC0)/.test(sigla)) throw erroreUtente('Questo file non è un DWG', 'illeggibile');
  const anno = DXF_VERSIONI[sigla], esito = await dwgChiedi('leggi', dati);
  if (!esito.ok || !esito.dxf) throw erroreUtente('LibreDWG non è riuscita a leggere questo DWG' + (anno ? ' di AutoCAD ' + anno : ' (' + sigla + ')') + '. Prova a salvarlo dal tuo CAD in DXF, oppure in DWG 2000', 'illeggibile');
  const letto = dxfLeggi(new Uint8Array(esito.dxf), { ...opzioni, origine: 'DWG' });
  if (!letto.rapporto.versione && anno) letto.avvisi[0] = letto.avvisi[0].replace('File DWG', 'File DWG di AutoCAD ' + anno);
  letto.avvisi.splice(1, 0, 'Letto con LibreDWG ' + esito.libreria + ': la conversione può perdere qualcosa. Lavori su una copia, il file originale resta com\'è.');
  if (esito.errore) letto.avvisi.push('LibreDWG ha segnalato parti del file che non ha saputo leggere (codice ' + esito.errore + '): controlla il disegno.');
  return { ...letto, rapporto: { ...letto.rapporto, versione: sigla, libreria: esito.libreria, errore: esito.errore } };
}

async function dwgScrivi(doc, opzioni = {}) {
  const scritto = dxfScrivi(doc, { versione: 'AC1015', perLibreDWG: true }), esito = await dwgChiedi('scrivi', scritto.testo);
  if (!esito.ok || !esito.dwg) throw erroreUtente('LibreDWG non è riuscita a scrivere il DWG. Esporta in DXF: AutoCAD lo apre allo stesso modo', 'formato');
  const avvisi = [...scritto.avvisi, 'DWG in formato 2000; verifica il file in AutoCAD prima di consegnarlo.'];
  if ([...doc.lucidi, ...doc.oggetti, ...Object.values(doc.blocchi).flatMap(b => b.oggetti)].some(v => /^#/.test(v.colore || ''))) avvisi.push('I colori fuori dalla tavolozza di AutoCAD diventano il più vicino dei suoi 255: il formato 2000 non ne ha altri.');
  // controllo: il file appena scritto si rilegge e si contano gli oggetti, tipo per tipo
  const conta1 = oggetti => oggetti.reduce((c, v) => { if (!['VERTEX', 'SEQEND', 'ATTRIB'].includes(v.tipo)) c[v.tipo] = (c[v.tipo] || 0) + 1; return c; }, {});
  let riletti = null;
  try { const dietro = await dwgChiedi('leggi', esito.dwg.slice(0)); if (dietro.ok) riletti = conta1(dxfStruttura(dxfCoppie(dxfTesto(new Uint8Array(dietro.dxf)))).oggetti); } catch (e) { if (!e.utente) throw e; }
  const attesi = conta1(dxfStruttura(dxfCoppie(scritto.testo)).oggetti), mancano = Object.entries(attesi).map(([tipo, n]) => [tipo, n - ((riletti || {})[tipo] || 0)]).filter(x => x[1] > 0);
  if (!riletti) avvisi.push('Il file scritto non si è potuto rileggere per controllo.');
  else if (mancano.length) avvisi.push('Attenzione: rileggendo il DWG scritto mancano ' + conta(mancano.reduce((n, x) => n + x[1], 0), 'oggetto', 'oggetti') + ' (' + mancano.map(([tipo, n]) => n + ' ' + tipo).join(', ') + '). Per questo disegno è più sicuro il DXF.');
  return { dati: new Uint8Array(esito.dwg), avvisi, rapporto: { scritti: attesi, riletti, mancano: Object.fromEntries(mancano) } };
}

convertitore({
  nome: 'dwg', titolo: 'DWG', estensioni: ['.dwg'], mime: 'application/acad', binario: true, copia: true,
  carica: dwgCarica,
  leggi: async (contenuto, { nome } = {}) => { const letto = await dwgLeggi(contenuto); return { doc: letto.doc, avvisi: letto.avvisi }; },
  scrivi: async (doc, opzioni) => (await dwgScrivi(doc, opzioni)).dati
});
