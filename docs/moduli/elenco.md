# lucido - importazione di un elenco di comandi e oggetti di una proposta

Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti. Le scelte di partenza sono in `docs/importazione-comandi.md`, la forma del file nei contratti, H6.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/34-elenco.js` | motore senza pagina: lettura, prova su una copia, errori, proposta; togliere e spostare in una proposta |
| `src/64-elenco-comandi.js` | comandi, provati con node |
| `src/64-elenco-schermo.js` | finestra di importazione, pannello Proposta, evidenza sul disegno, voci del menu File |
| `src/16-elenco.css`, `src/46-aiuto-elenco.js` | stile; voci di aiuto `assistente-esterno` e `proposta-oggetti` |
| `prove/elenco.test.mjs`, `prove/elenco-schermo.test.mjs` | prove senza browser e a schermo |

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `elenco` | EC | apre la finestra; con `testo` importa in un colpo, con `punto` e `conErrori` |
| `proposta-togli` | PTG | leva oggetti dalla proposta in attesa, per id o per lucido |
| `proposta-sposta` | PSP | sposta tutto ciò che la proposta aggiunge |

Sono di sola lettura, perché il disegno cambia solo con Accetta, e l'assistente interno non li vede (`assistente: false`).

## C. Come funziona

1. **Istruzioni**: non stanno più nell'app. Le dà a pezzi il motore da terminale (`moduli/skill.md`), dal registro dei comandi; l'esempio, `ELC_ESEMPIO`, è provato.
2. **Lettura**: `elcLeggi` accetta anche una risposta con parole intorno, una recinzione di codice, una virgola di troppo.
3. **Descrizione di un edificio**: un oggetto con `piani` al posto dell'elenco passa da `mdlTraduci` (`moduli/modello.md`); i suoi errori portano `dove` invece del numero del comando.
4. **Prova**: `elcProva` esegue ogni comando su una copia. Un errore non ferma gli altri; chi indicava un oggetto mancato lo dice. `elcErrori` ne fa il testo da rimandare.
5. **Punto**: si somma ai punti prima di eseguire, non dopo. Così una porta messa per punto cerca il muro nel posto giusto e non si attacca a ciò che sta in 0;0.
6. **Proposta**: `elcProponi` porta le operazioni riuscite in una proposta con un passo solo. Accettata, è un solo Annulla.

## D. Che cosa devono sapere gli altri moduli

1. Il pannello Proposta vale per ogni proposta, anche dell'assistente: ascolta la notizia `proposta`. La striscia e il pannello dell'assistente non sono stati toccati.
2. Un parametro di tipo `punto` o `punti` viene spostato con il punto di inserimento: una direzione o uno spostamento va dichiarato con un altro tipo.
3. Un comando che non ha senso in un elenco si esclude con `assistente: false`.
4. Un comando che crea oggetti restituisce `creati`: senza, nessuno può indicarli con `$nome.0`.

## E. Limiti

1. Se il disegno cambia fra la finestra e il punto, l'elenco si prova di nuovo sul disegno di adesso.
2. Gli agganci di PSP prendono i punti del disegno, non quelli della proposta.
3. Togliendo tutti gli oggetti di un lucido o di un blocco nuovo, il lucido e il blocco nascono lo stesso con Accetta.
4. Il pannello mostra i primi 200 oggetti e dice quanti altri ce ne sono.
5. Un comando che lavora su tutto il disegno, come `etichettavani` senza `vano`, tocca anche ciò che c'era: si vede nella proposta e si può togliere.
6. Su tablet e telefono il pannello Proposta non compare, come gli altri della colonna.
7. Al massimo 2000 comandi per elenco.
