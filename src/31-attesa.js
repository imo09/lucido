// IN ATTESA: la proposta non ancora accettata e la conversazione con l'assistente, che sopravvivono a una ricarica. Motore senza pagina
// (prove/affidabilita.test.mjs); la parte a schermo è 68-attesa.js.
// Stanno in un archivio loro, una voce per disegno: { id, quando, impronta, proposta, conversazione, voci }. Restano su questo dispositivo:
// non entrano nel disegno, nella copia di sicurezza (che legge solo il magazzino dei disegni) né nella cartella su Dropbox.
//   attesaScrivi(voce, chiave)   attesaLeggi(id)   attesaTogli(id)   attesaSvuota()   attesaElenco()   promesse; non lanciano mai

let ATTESA_DEPOSITO = null;
function attesaUsa(deposito) { ATTESA_DEPOSITO = deposito; }   // per le prove
const attesaDeposito = () => ATTESA_DEPOSITO || (ATTESA_DEPOSITO = depositoIDB('{{NOME}}-attesa', ['attesa']));

// attesaTesto(voce, chiave) -> il testo da scrivere. La chiave dell'assistente non sta nella conversazione; se qualcuno l'ha incollata in un messaggio
// qui sparisce. Un'immagine mandata sta sia negli allegati sia nei messaggi: si scrive una volta sola.
function attesaTesto(voce, chiave = '') {
  const allegati = voce.conversazione ? voce.conversazione.allegati : [], posto = new Map(allegati.map((a, i) => [a.dati, i]));
  const testo = JSON.stringify(voce, function (campo, v) { return campo === 'data' && typeof v === 'string' && v.length > 100 && posto.has(v) ? { attesaAllegato: posto.get(v) } : v; });
  return chiave ? testo.replaceAll(JSON.stringify(chiave).slice(1, -1), '[chiave tolta]') : testo;
}
function attesaDaTesto(testo) {
  const voce = JSON.parse(testo), allegati = voce.conversazione ? voce.conversazione.allegati : [];
  const scendi = v => { if (Array.isArray(v)) v.forEach(scendi); else if (v && typeof v === 'object') for (const k of Object.keys(v)) { if (k === 'data' && v[k] && Number.isInteger(v[k].attesaAllegato)) v[k] = (allegati[v[k].attesaAllegato] || {}).dati || ''; else scendi(v[k]); } };
  if (voce.conversazione) scendi(voce.conversazione.messaggi);
  return voce;
}
async function attesaScrivi(voce, chiave) { try { await attesaDeposito().scrivi([['attesa', voce.id, attesaTesto({ ...voce, quando: Date.now() }, chiave)]]); return true; } catch (e) { return false; } }
async function attesaLeggi(id) { try { const testo = await attesaDeposito().leggi('attesa', id); return testo === undefined ? null : attesaDaTesto(testo); } catch (e) { return null; } }
async function attesaTogli(id) { try { await attesaDeposito().scrivi([['attesa', id, undefined]]); return true; } catch (e) { return false; } }
async function attesaElenco() { try { return (await attesaDeposito().tutti('attesa')).map(t => { try { return JSON.parse(t).id; } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } }
async function attesaSvuota() { let bene = true; for (const id of await attesaElenco()) bene = await attesaTogli(id) && bene; return bene; }

// ---------- la proposta ----------
// attesaProposta(p) -> i dati per rifarla: { titolo, fonte, creata, passi: [{ nome, fonte, ops }] }. In un'operazione "cambia" un campo undefined vuol
// dire "toglilo", e il JSON lo perderebbe: i campi da togliere si scrivono a parte, in "senza".
function attesaProposta(p) {
  const scrivi = op => { const senza = op.campi ? Object.keys(op.campi).filter(k => op.campi[k] === undefined) : []; return senza.length ? { ...op, senza } : op; };
  return { titolo: p.titolo, fonte: p.fonte, creata: p.creata, passi: p.registro.fatti.map(f => ({ nome: f.nome, fonte: f.fonte, ops: f.ops.map(scrivi) })) };
}
// attesaRiapri(registro, dati) -> la proposta di nuovo aperta, con gli stessi passi, o null se non si applica più. Chi ascolta ha una notizia sola, alla fine.
function attesaRiapri(r, dati) {
  const avvisa = r.avvisa;
  let p = null;
  r.avvisa = () => {};
  try {
    p = propostaApri(r, { titolo: dati.titolo, fonte: dati.fonte });
    p.creata = dati.creata || p.creata;
    for (const passo of dati.passi) p.registro.esegui(passo.nome, t => { for (const { senza, ...op } of passo.ops) t.op(senza ? { ...op, campi: { ...op.campi, ...Object.fromEntries(senza.map(k => [k, undefined])) } } : op); }, { fonte: passo.fonte });
  } catch (e) { if (p) p.rifiuta(); p = null; } finally { r.avvisa = avvisa; }
  if (p) r.avvisa({ tipo: 'proposta', proposta: p });
  return p;
}
