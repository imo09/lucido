// Aiuto per le prove senza browser: carica i file di src/ in un ambiente isolato, senza pagina, e ne restituisce i nomi.
// I sorgenti sono script semplici (niente import): qui si eseguono in fila, come farà la pagina.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const RADICE = path.join(import.meta.dirname, '..');
export const leggi = f => fs.readFileSync(path.join(RADICE, f), 'utf8');
export const CONF = JSON.parse(leggi('versione.json'));
export const SORGENTI = fs.readdirSync(path.join(RADICE, 'src')).filter(f => f.endsWith('.js')).sort();

// Un localStorage finto, con due guasti a comando: pieno (non scrive) e chiuso (non legge né scrive).
export function depositoFinto(iniziale = {}) {
  const mappa = new Map(Object.entries(iniziale));
  const d = {
    pieno: false, chiuso: false, mappa,
    getItem(k) { if (d.chiuso) throw new Error('chiuso'); return mappa.has(k) ? mappa.get(k) : null; },
    setItem(k, v) { if (d.chiuso || d.pieno) throw new Error('pieno'); mappa.set(k, String(v)); },
    removeItem(k) { mappa.delete(k); }
  };
  return d;
}

// carica(['20-formati.js', ...], { localStorage }) -> prendi('nome'): il valore di una funzione o costante dei file caricati
export function carica(file, ambiente = {}) {
  const contesto = vm.createContext({ console, ...ambiente });
  for (const f of file) vm.runInContext(leggi('src/' + f), contesto, { filename: f });
  return nome => vm.runInContext(nome, contesto);
}

// ---------- il nucleo di lucido ----------
// NUCLEO: i file che non toccano la pagina, nell'ordine in cui li unisce la build. Sono quelli da 20 a 39, più i file dei comandi
// (da 60 a 79) che dichiarano in testa "si provano con node". Un modulo che aggiunge un file di motore o di comandi
// non deve fare nulla: viene preso da solo, se rispetta la regola di non toccare la pagina mentre viene letto.
const eNucleo = f => /^(2\d|3\d)-/.test(f) || (/^[67]\d-/.test(f) && /si provano con node/.test(leggi('src/' + f).slice(0, 600)));
export const NUCLEO = SORGENTI.filter(eNucleo);

// nucleo({ localStorage, ... }) -> prendi: tutto il nucleo caricato in un ambiente pulito
export const nucleo = (ambiente = {}) => carica(NUCLEO, ambiente);

// banchetto() -> { m, lavoro, doc, esegui, riga, oggetti }: un disegno vuoto aperto, pronto per provare un comando
//   esegui('linea', { punti: [[0,0],[1,0]] })   il comando in un colpo; restituisce l'esito
//   riga('L 0;0 1;0', '')                       le righe scritte nella riga di comando, una dopo l'altra ('' = Invio a vuoto)
//   oggetti()                                   gli oggetti del disegno, come dati semplici
//   m('nome')                                   qualsiasi funzione del nucleo
export function banchetto(ambiente = {}) {
  const m = nucleo(ambiente), lavoro = m('lavoroNuovo')(m('docNuovo')('Prova'));
  return { m, lavoro, doc: lavoro.doc,
    esegui: (nome, argomenti, opzioni) => m('comandoEsegui')(lavoro, nome, argomenti, opzioni),
    riga: (...righe) => { for (const r of righe) lavoro.sessione.riga(r); return lavoro.sessione.attiva(); },
    oggetti: () => semplice(lavoro.doc.oggetti),
    storia: () => lavoro.sessione.storia.map(r => r.tipo + ': ' + r.testo) };
}
// semplice(valore): una copia fatta di soli dati, per confrontare ciò che viene da un altro ambiente
export const semplice = valore => valore === undefined ? undefined : JSON.parse(JSON.stringify(valore));

// magazzinoFinto() -> un deposito in memoria per 31-magazzino.js, con due guasti a comando: pieno (non scrive) e chiuso (non legge né scrive).
//   const dep = magazzinoFinto(); m('magazzinoUsa')(dep);
export function magazzinoFinto() {
  const negozi = { indice: new Map(), disegni: new Map(), allegati: new Map() };
  const d = { pieno: false, chiuso: false, negozi,
    async leggi(n, k) { if (d.chiuso) throw new Error('chiuso'); return negozi[n].get(k); },
    async tutti(n) { if (d.chiuso) throw new Error('chiuso'); return [...negozi[n].values()]; },
    async scrivi(voci, se) { if (d.chiuso || d.pieno) throw new Error('pieno'); if (se && !se[2](negozi[se[0]].get(se[1]))) return false; for (const [n, k, v] of voci) { if (v === undefined) negozi[n].delete(k); else negozi[n].set(k, v); } } };
  return d;
}

// Tutti i file di aiuto: quello comune e quelli dei moduli (da 42 a 49), nell'ordine in cui li unisce la build.
export const FILE_AIUTO = SORGENTI.filter(f => /^4\d-/.test(f));
