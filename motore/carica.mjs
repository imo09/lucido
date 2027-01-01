// Il motore senza browser: carica i file di src/ che non toccano la pagina (contratti, A3) in un ambiente isolato e ne dà i nomi.
// I sorgenti sono script semplici (niente import): si eseguono in fila, come fa la pagina. Lo usano le prove (prove/carica.mjs)
// e il programma da terminale (motore/lucido.mjs).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const RADICE = path.join(import.meta.dirname, '..');
export const leggi = f => fs.readFileSync(path.join(RADICE, f), 'utf8');
export const CONF = JSON.parse(leggi('versione.json'));
export const SORGENTI = fs.readdirSync(path.join(RADICE, 'src')).filter(f => f.endsWith('.js')).sort();

// NUCLEO: i file da 20 a 39, più i file dei comandi (da 60 a 79) che dichiarano in testa "si provano con node". Un modulo che aggiunge un file
// di motore o di comandi non deve fare nulla: viene preso da solo, se rispetta la regola di non toccare la pagina mentre viene letto.
const eNucleo = f => /^(2\d|3\d)-/.test(f) || (/^[67]\d-/.test(f) && /si provano con node/.test(leggi('src/' + f).slice(0, 600)));
export const NUCLEO = SORGENTI.filter(eNucleo);

// carica(['src/20-formati.js', ...], { ambiente, prepara }) -> prendi('nome'): il valore di una funzione o costante dei file caricati
//   prepara(testo) -> testo   facoltativa: cambia il sorgente prima di eseguirlo (i segnaposto, che nella pagina sostituisce la build)
export function carica(file, { ambiente = {}, prepara = t => t } = {}) {
  const contesto = vm.createContext({ console, ...ambiente });
  for (const f of file) vm.runInContext(prepara(leggi(f)), contesto, { filename: path.basename(f) });
  return nome => vm.runInContext(nome, contesto);
}

// motore() -> prendi: il nucleo pronto per il terminale, con nome e versione veri e con le istruzioni
export const motore = (ambiente = {}) => carica([...NUCLEO.map(f => 'src/' + f), 'motore/istruzioni.js'], {
  ambiente: { TextDecoder, TextEncoder, crypto, setTimeout, clearTimeout, ...ambiente },   // ciò che una pagina ha già
  prepara: t => t.replaceAll('{{NOME}}', CONF.nome).replaceAll('{{VERSIONE}}', CONF.versione).replaceAll('{{DESCRIZIONE}}', CONF.descrizione).replaceAll('{{CHIAVE_DROPBOX}}', '') });
