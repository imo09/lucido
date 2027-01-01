# lucido - istruzioni di lavoro

Programma di disegno tecnico in due dimensioni per l'edilizia, di **nautargo**. App web senza librerie, costruita dal guscio di fabbrica 0.5.

## Prima di ogni sessione

1. Leggi `docs/handoff.md` (ultima voce) e `docs/contratti.md` (sezioni A e B, poi quelle del tuo modulo: sezione J).
2. Se tocchi perimetro o scelte: `docs/progetto.md`.
3. Come è fatta la repo e come si prova: `LEGGIMI.md`.

## Comandi

| Che cosa | Comando |
|---|---|
| costruire | `node build.mjs` |
| tutte le prove | `node prove/tutte.mjs` |
| solo quelle senza browser | `node prove/tutte.mjs --veloci` |
| una prova | `node --test prove/nucleo.test.mjs` |
| un giro solo della dotazione | `SOLO=1280-scuro node --test prove/schermo.test.mjs` |
| il motore da terminale, come lo usa la skill | `node motore/lucido.mjs` |
| guardare l'app | `python3 -m http.server 8000`, poi `http://localhost:8000` |

## Vincoli

1. Lavora solo nei file del tuo modulo (contratti, sezione B). Agli altri pezzi si aggiunge con i registri, mai modificando i loro file. Se un contratto non basta, cambialo in `docs/contratti.md` prima del codice e scrivilo nell'handoff.
2. Il disegno si cambia solo con le transazioni; tutto ciò che lo cambia è un comando del registro.
3. Nessuna libreria nell'app, nessuna risorsa dalla rete. Fanno eccezione solo i convertitori di formato caricati a richiesta (contratti, H7).
4. Nessun colore scritto nel codice o nello stile: solo ruoli dei temi. Nessun attributo `style`.
5. Testi in italiano. Mai lineetta lunga né punto mediano. Il nome dello studio minuscolo e in grassetto. Nell'app chi aiuta si chiama "assistente". Nei file non si nomina chi o che cosa ha scritto il codice. Nessuna chiave nel codice.
6. Numeri a schermo con `misura`, `coppia`, `gradi`: virgola e due decimali.
7. La versione si scrive solo in `versione.json`.
8. Non inventare: ciò che non è finito si lascia fuori e si dichiara nei punti aperti di `docs/progetto.md`.

## Quando hai finito

1. `node prove/tutte.mjs` verde, con le prove del tuo modulo dentro.
2. I file costruiti (`index.html`, `sw.js`, `manifest.webmanifest`, `skill/lucido-skill.zip`) rifatti e nel commit: una prova controlla che siano quelli dei sorgenti di adesso.
3. Guarda l'app in un browser vero, in chiaro e in scuro.
4. Aggiorna `docs/handoff.md` e, se serve, contratti, progetto e `LEGGIMI.md`.
