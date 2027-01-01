# lucido - importazione di un elenco di comandi

Analisi e scelte per il blocco E di `piano.md`, poi fatto (`moduli/elenco.md`). Dal blocco T le istruzioni non si copiano più dall'app: le dà la skill (`moduli/skill.md`).

## A. Che cosa si vuole

1. Chiedere un disegno a un assistente esterno, dandogli le specifiche, e ottenere un elenco di comandi di lucido, con lucidi e dati, da importare in un colpo solo e inserire al cursore o nel punto 0;0.
2. Vedere meglio una proposta e poterne togliere dei pezzi prima di accettarla.

## B. Come funziona

1. **Istruzioni**: lucido esporta la descrizione dei suoi comandi, generata dal registro.
2. **Preparazione**: istruzioni e specifiche si danno all'assistente esterno, che restituisce un file di comandi.
3. **Importazione**: lucido legge il file, controlla ogni comando e ne mostra gli errori.
4. **Inserimento**: si sceglie il cursore o il punto 0;0, si vede la proposta e si accetta. È un solo passo di annulla.

## C. Che cosa c'è e che cosa manca

1. **C'è già**: registro dei comandi con lo schema dei parametri, esecuzione in un colpo dentro una proposta, accettazione in un passo.
2. **Manca**: formato del file, importazione, inserimento al cursore, esportazione delle istruzioni, nomi provvisori.
3. **Nomi provvisori**: una porta deve indicare il suo muro, ma l'id del muro nasce solo all'inserimento. Il file usa nomi propri, che lucido traduce negli id veri.
4. **Prova fatta sul motore, senza pagina**, prima di questo documento: in un disegno non vuoto un elenco di comandi con nomi provvisori ha creato 4 muri, porta, finestra, quota e letto; tutto è stato spostato in blocco, il letto tolto e il resto accettato in un solo passo, poi annullato.

Forma indicativa del file, da definire:

```json
[
  { "nome": "perimetro", "comando": "muro", "argomenti": { "punti": [[0, 0], [6, 0], [6, 4], [0, 4]], "chiudi": true, "spessore": 0.3 } },
  { "nome": "ingresso", "comando": "porta", "argomenti": { "muro": "$perimetro.0", "distanza": 1.5, "larghezza": 0.9, "lato": [2, 1] } },
  { "nome": "quota1", "comando": "quota", "argomenti": { "da": [0, 0], "a": [6, 0], "linea": [3, -1], "lucido": "QUOTE" } }
]
```

`$perimetro.0` è il primo muro creato dal comando chiamato "perimetro". Le misure sono in metri.

## D. Scelte prese

1. **Ordine**: prima l'importazione, poi l'elenco degli oggetti proposti.
2. **Assistente esterno**: una chat qualsiasi, con istruzioni da incollare.
3. **Lucidi con lo stesso nome**: gli oggetti vanno su quelli che ci sono già.
4. **Modifica a mano dentro la proposta**: no. Selezione, agganci e comandi guidati lavorano sul disegno vero. Al suo posto: elenco degli oggetti proposti, raggruppati per lucido, che si evidenziano sul disegno e si tolgono uno per uno, più un pulsante per spostare tutta la proposta.
5. **Errori**: raccolti in un testo da rimandare a chi ha fatto il file, per la correzione.

## E. Limiti

1. L'assistente esterno non vede il disegno e non controlla il risultato: va bene per parti nuove. Per modificare l'esistente resta meglio l'assistente interno.
2. **Alternativa già presente**: un DXF collegato come sottofondo e unito con `SFU`. I lucidi arrivano, ma muri e porte diventano linee e archi.

## F. Dove guardare

| Che cosa | Dove |
|---|---|
| proposta: `propostaApri`, `differenze`, `accetta`, `rifiuta` | `src/23-transazioni.js` |
| registro dei comandi, `comandoEsegui`, `comandiStrumenti` | `src/25-comandi.js` |
| striscia della proposta | `src/59-lavoro.js` |
| pannello dell'assistente e carta della proposta | `src/68-assistente.js` |
| disegni collegati e `SFU` | `src/69-riferimenti-comandi.js` |
| regole | contratti, D3, D4, E3 |
