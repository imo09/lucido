// COPIA DI SICUREZZA CON GLI ALLEGATI, e promemoria quando la copia è vecchia. Motore senza pagina (prove/affidabilita.test.mjs).
// La copia senza allegati è il file .json di sempre (pacchetto e apriPacchetto, 30-archivio.js). Quella con gli allegati è un file .{{NOME}}copia:
//   la riga "LUCIDOCOPIA 1 <n>", poi il JSON della copia di sempre lungo n byte, con in più
//   allegati: [{ id, disegno, nome, tipo, creato, peso, da }], poi i contenuti uno dopo l'altro (da: dove comincia ognuno, dopo il JSON).
// Gli allegati tengono il loro id: i disegni li nominano con quello, qui e sugli altri dispositivi (39-sincronizza.js).

const COP_TESTA = 'LUCIDOCOPIA', COP_ESTENSIONE = '.{{NOME}}copia', COP_VOCE = '{{NOME}}-ultima-copia', COP_GIORNO = 86400000;
PREFERENZE.promemoria = [14, 7, 30, 0];   // ogni quanti giorni ricordare la copia; 0: mai

// copAllegatiDi(disegni, allegati) -> le voci degli allegati che servono a questi disegni: quelli messi per loro, o nominati da loro
function copAllegatiDi(disegni, allegati) {
  const ids = new Set(disegni.map(d => d.id)), nominati = new Set(disegni.flatMap(d => (d.sottofondi || []).map(s => s.allegato)));
  return allegati.filter(a => ids.has(a.disegno) || nominati.has(a.id));
}
// copComponi(testo, voci, contenuto) -> promessa di { pezzi, mancanti }: i pezzi del file, da mettere in un Blob. testo: la copia di sempre;
// contenuto(id) -> promessa dell'allegato con i suoi dati. Un allegato che non si legge più resta fuori e si conta.
async function copComponi(testo, voci, contenuto) {
  const elenco = [], dati = [];
  let da = 0, mancanti = 0;
  for (const v of voci) {
    const a = await contenuto(v.id), corpo = a && a.dati, peso = corpo ? (corpo.size !== undefined ? corpo.size : corpo.byteLength) : 0;
    if (!corpo) { mancanti++; continue; }
    elenco.push({ id: v.id, disegno: v.disegno, nome: v.nome, tipo: v.tipo, creato: v.creato, peso, da });
    dati.push(corpo); da += peso;
  }
  const testa = new TextEncoder().encode(testo.replace(/\s*\}\s*$/, ',\n "allegati": ' + JSON.stringify(elenco) + '\n}'));
  return { pezzi: [COP_TESTA + ' 1 ' + testa.length + '\n', testa, ...dati], mancanti };
}
// copApri(file) -> promessa di { dati, disegni, libreria?, texture?, allegati: [{ ..., dati: Blob }] }. Legge i due formati; con quello grande non porta in memoria
// i contenuti. Come apriPacchetto, se il file non va lancia un errore con parole da mostrare a schermo.
async function copApri(file) {
  const m = new RegExp('^' + COP_TESTA + ' (\\d+) (\\d+)\n').exec(await file.slice(0, 64).text());
  if (!m) return { ...apriPacchetto(await file.text()), allegati: [] };
  if (Number(m[1]) > 1) throw new Error('Copia più nuova: aggiorna l\'app');
  const fine = m[0].length + Number(m[2]), testo = await file.slice(m[0].length, fine).text(), letto = apriPacchetto(testo), allegati = JSON.parse(testo).allegati;
  if (!Array.isArray(allegati) || allegati.some(a => !a || typeof a.id !== 'string' || !(a.da >= 0) || !(a.peso >= 0))) throw new Error('Questo file non è una copia');
  if (allegati.some(a => fine + a.da + a.peso > file.size)) throw new Error('File incompleto: mancano allegati');
  return { ...letto, allegati: allegati.map(a => ({ ...a, dati: file.slice(fine + a.da, fine + a.da + a.peso, a.tipo || '') })) };
}
// copDaMettere(allegati, disegni, presenti) -> quelli del file che qui mancano e che serviranno a un disegno. Un allegato non cambia mai: se c'è, è quello.
function copDaMettere(allegati, disegni, presenti) {
  const qui = new Set(presenti.map(a => a.id));
  return copAllegatiDi(disegni, allegati).filter(a => !qui.has(a.id));
}
// copMetti(allegati) -> promessa di true se sono entrati tutti. Se uno non entra (lo spazio è finito) toglie quelli appena messi: o tutti o nessuno.
async function copMetti(allegati) {
  const messi = [];
  for (const a of allegati) {
    let id = null;
    try { id = await allegatoMetti({ id: a.id, disegno: a.disegno, nome: a.nome, tipo: a.tipo, creato: a.creato, dati: new Blob([await a.dati.arrayBuffer()], { type: a.tipo || '' }) }); } catch (e) { /* il file non si legge più */ }
    if (!id) { for (const m of messi) await allegatoTogli(m); return false; }
    messi.push(id);
  }
  return true;
}
// copElenco(['2 disegni', '1 blocco personale', '3 allegati']) -> "2 disegni, 1 blocco personale e 3 allegati"
const copElenco = voci => voci.length > 1 ? voci.slice(0, -1).join(', ') + ' e ' + voci[voci.length - 1] : voci.join('');
// copPeso(24500000) -> "24,50 MB"
const copPeso = byte => misura(Math.max(byte, 10000) / 1e6) + ' MB';

// ---------- promemoria ----------
// L'ultima copia sta in una voce sua: { quando, ricordato }. È di questo dispositivo: non entra nelle preferenze né nella copia.
function copMemoria() { try { const v = JSON.parse(localStorage.getItem(COP_VOCE)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
function copSegna(campi) { try { localStorage.setItem(COP_VOCE, JSON.stringify({ ...copMemoria(), ...campi })); } catch (e) { /* senza archivio non si ricorda */ } }
// copVecchia(indice, memoria, ogni, adesso) -> i giorni passati dall'ultima copia (o dal primo disegno, se non ce n'è mai stata una), quando è ora di
// ricordarlo; altrimenti 0. Conta solo se dopo l'ultima copia si è disegnato; non si ripete nello stesso giorno.
function copVecchia(indice, memoria, ogni, adesso = Date.now()) {
  const pieni = indice.filter(v => v.oggetti > 0);
  if (!ogni || !pieni.length || adesso - (memoria.ricordato || 0) < COP_GIORNO) return 0;
  if (memoria.quando && !pieni.some(v => v.modificato > memoria.quando)) return 0;
  const giorni = Math.floor((adesso - (memoria.quando || Math.min(...pieni.map(v => v.creato || v.modificato)))) / COP_GIORNO);
  return giorni >= ogni ? giorni : 0;
}
