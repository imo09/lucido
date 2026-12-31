# lucido - modulo sincronizzazione: gli stessi disegni su più dispositivi, con Dropbox

Facoltativa: senza, l'app funziona come prima. Contratti: K4 (regole), H2, H3, H5, H7.8, I. **Oggi è spenta**, perché manca la chiave dell'app: la sezione nelle Impostazioni lo dice, e non ha pulsanti.

## A. Come si accende

La chiave dell'app ("App key") è un identificativo pubblico, non un segreto. La **App secret non serve e non va mai scritta da nessuna parte**.

1. Su dropbox.com/developers/apps: Create app, Scoped access, **App folder** (l'app vede solo la sua cartella), un nome.
2. Scheda Permissions: `files.metadata.read`, `files.metadata.write`, `files.content.read`, `files.content.write`, poi **Submit**. Vanno messi prima di collegare il primo dispositivo: chi si è collegato prima deve ricollegarsi.
3. Scheda Settings: in Redirect URIs l'indirizzo dell'app con la barra finale, `https://lucido.nautargo.com/` (per provare sul computer anche `http://localhost:8000/`). "Allow public clients (Implicit Grant & PKCE)" su Allow.
4. Copiare la App key in **`dropbox.json`**, campo `chiaveApp`, e rifare `node build.mjs`. È il solo punto. La build la porta in pagina e apre la regola di sicurezza ai due indirizzi di Dropbox; con il campo vuoto la regola resta chiusa.

Per provare senza toccare il file: `LUCIDO_DROPBOX=chiave node build.mjs`. La variabile vince sul file.

## B. File del modulo

| File | Che cosa contiene |
|---|---|
| `dropbox.json` | la chiave dell'app |
| `src/39-sincronizza-dropbox.js` | le chiamate a Dropbox: collegamento, gettoni, elenco, caricamento a pezzi, errori detti a parole (`SincErrore`) |
| `src/39-sincronizza.js` | il motore, senza pagina: impronte, memoria dell'allineamento, decisioni, conflitti, eliminazioni, allegati, `sincVoce` |
| `src/49-aiuto-sincronizza.js` | voci di aiuto `sincronizza` e `sincConflitti` |
| `src/72-sincronizza.js`, `src/19-sincronizza.css` | quando parte un giro, il disegno aperto, la sezione, gli avvisi |
| `prove/sincronizza-banco.mjs` | il Dropbox finto: nessuna prova fa richieste vere |
| `prove/sincronizza.test.mjs`, `prove/sincronizza-schermo.test.mjs` | prove del motore con più dispositivi, e con due browser veri |

## C. Come è fatto

1. **Quando**: aprendo l'app e tornandoci, mezzo minuto dopo l'ultima modifica, lasciando l'app con modifiche in attesa, quando torna la rete, ogni due minuti ad app in vista; a mano con "Sincronizza ora" (Impostazioni e menu File, che ha la voce solo se la chiave c'è). Una scheda sola alla volta.
2. **Che cosa è cambiato** lo dicono la revisione di Dropbox e l'impronta del contenuto all'ultimo allineamento, mai gli orologi. La vista e l'ora del salvataggio non contano.
3. **Ogni scrittura è condizionata**: se nel frattempo qualcosa è cambiato, qui o là, si riguarda da capo.
4. **Conflitto**: la versione su Dropbox tiene nome e id; quella di qui diventa "Pianta (copia del 31-12-2026 10.42)". La copia si scrive per prima. Se il disegno era aperto resta aperta la copia, con il suo Annulla.
5. **Eliminazioni**: un segno su Dropbox per 90 giorni, valido per una sola revisione. Chi ha cambiato il disegno nel frattempo lo tiene. Un archivio svuotato dal browser non è un'eliminazione: i disegni tornano.
6. **Allegati**: salgono prima del disegno che li nomina e scendono prima che il disegno si scriva. Si tolgono da Dropbox quando nessun disegno li nomina più e hanno almeno 90 giorni.
7. **Disegno aperto**: riceve la novità tenendo la vista, e l'annulla ricomincia da lì. Se c'è un comando, una proposta, una finestra o una modifica non salvata, si aspetta.
8. **Non viaggiano**: preferenze, chiave dell'assistente, gettoni di Dropbox. Non sono nemmeno nella copia di sicurezza.

La cartella: `disegni/<id>.lucido` (si apre anche a mano), `allegati/<id>.allegato` (una riga JSON, poi i byte), `eliminati/<id>-<revisione>.json`, `voci/<nome>.json`. Un file messo a mano nella cartella non si tocca.

In `localStorage`: `lucido-dropbox` (gettoni e conto), `lucido-dropbox-attesa` (solo durante il collegamento), `lucido-sincronizza` (memoria dell'allineamento; resta anche dopo Scollega, così ricollegando lo stesso conto si riprende da lì).

## D. Per gli altri moduli

`sincVoce({ nome, leggi, scrivi, unisci })` aggiunge dati che non sono disegni (contratti, K4); chi li cambia manda `notizia('sincronizza-voce', nome)`. Lo svuotamento si dice con un valore vuoto (`{}`, `[]`), non con `null`: `null` vuol dire "qui non c'è ancora nulla" e fa arrivare ciò che è su Dropbox. La usa la libreria personale (`src/67-libreria-voce.js`, docs/moduli/libreria.md): un modello da copiare per chi ha un elenco di cose con un nome.

Un allegato nuovo viaggia da solo se il documento ne contiene l'id, in qualunque campo.

## E. Limiti dichiarati

1. Mai provata con il Dropbox vero: serve la chiave. Il primo collegamento vero va guardato, soprattutto il ritorno sull'app installata su iPhone e iPad, dove il permesso può aprirsi in Safari.
2. Ad app chiusa non parte nulla. Su telefono, lasciando l'app, il caricamento può essere interrotto dal sistema: riprende alla riapertura.
3. Un disegno si carica intero a ogni giro in cui è cambiato. Due versioni non si fondono mai: si tengono tutte e due.
4. Un dispositivo rimasto spento più di 90 giorni può far ricomparire un disegno eliminato.
5. I nomi dei file nella cartella sono gli identificativi, non i nomi dei disegni.
6. "Sostituisci" nell'importazione della copia di sicurezza elimina i disegni e i blocchi personali di qui: collegati, si eliminano anche altrove.
7. Nessuna scelta "solo con Wi-Fi": un browser non lo sa dire in modo affidabile.
8. Un disegno vuoto con il nome proposto dall'app ("Disegno 1") non parte finché non ci si mette qualcosa.
