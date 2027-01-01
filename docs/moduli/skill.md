# lucido - skill e motore da terminale

Come si usa il motore di lucido senza browser, e come una chat lo usa per preparare un disegno. Il patto è nei contratti, H8; le decisioni in `docs/piattaforma.md`, sezione B.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `skill/SKILL.md` | la skill: come scaricare la repo, quale comando dare, poche regole di comportamento |
| `skill/lucido-skill.zip` | il pacchetto da caricare nella chat, fatto dalla build |
| `motore/lucido.mjs` | il programma, con i verbi |
| `motore/istruzioni.js` | indice e descrizione dei comandi, generati dal registro |
| `motore/immagine.mjs` | l'anteprima in PNG, senza programmi esterni |
| `motore/carica.mjs` | il caricamento del motore, lo stesso delle prove |
| `src/70-skill.js` | la sezione "Skill" delle Impostazioni |
| `.github/workflows/prove.yml` | tutte le prove a ogni richiesta di unione e su main |
| `prove/motore-terminale.test.mjs` | prove: istruzioni, ricerche, disegno, errori, anteprima, pacchetto |

## B. Verbi

| Verbo | Che cosa fa |
|---|---|
| `istruzioni` | le regole dell'elenco, un esempio, una riga per comando, le categorie della libreria |
| `comandi muro porta` | tutti gli argomenti dei comandi chiesti; `tutti` li dà tutti |
| `libreria letto` | cerca fra le voci, con gli stessi filtri del comando LIBRERIA |
| `regole cucina` | cerca fra misure e regole, con la fonte |
| `disegna elenco.json` | prova l'elenco e scrive `.lucido`, DWG e PNG; `--formati` aggiunge DXF e SVG, `--su` parte da un file |
| `leggi pianta.dwg` | dice che cosa c'è in un file `.lucido`, DWG o DXF, e lo converte |

## C. Come si installa e come si prova

1. In lucido: Impostazioni, Skill, Scarica la skill.
2. Nella chat: impostazioni, parte delle skill, carica `lucido-skill.zip`. Servono l'esecuzione di codice e l'accesso alla rete accesi.
3. In una chat nuova si chiede un disegno nominando lucido.

## D. Limiti

1. L'anteprima ha caratteri a tratti e non mostra i sottofondi: serve a controllare. Per consegnare un'immagine si esporta dall'app.
2. Nessuna tavola: il programma dà il modello, il foglio si compone nell'app.
3. Con `--su` si aggiunge a un disegno; gli oggetti che ci sono già non si possono indicare, quindi nemmeno cambiare.
4. Un DWG letto perde muri, porte e finestre come oggetti: restano le loro linee, come nell'app.
5. Il programma non avverte se due arredi si sovrappongono o stanno davanti a un'anta: arriva con le regole (blocco X).
6. Il blocco dell'unione con prove rosse si accende a mano nelle impostazioni della repo.
