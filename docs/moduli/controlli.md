# lucido - controlli

Le regole di progetto messe alla prova sulla pianta. Contratto: `contratti.md`, sezione P. Scelte: `piattaforma.md`, F. Da dove vengono le misure: `consegna-manuali.md`.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-controlli-base.js` | stanze, pezzi, porte e spazi liberi; registro dei controlli, `ctlValori`, `ctlProva` |
| `src/37-controlli-regole.js` | i controlli, uno per uno |
| `src/67-controlli-comandi.js` | il comando `controlli` (CT), provato con node |
| `src/67-controlli-pannello.js`, `src/17-controlli.css` | il pannello Controlli |
| `src/47-aiuto-controlli.js` | la voce della Guida, capitolo Modello dell'edificio |
| `prove/controlli.test.mjs`, `prove/controlli-schermo.test.mjs` | prove senza browser e a schermo |

## B. Come funziona

1. **Stanza**: locale chiuso dai muri, pezzi della libreria che ci stanno dentro, porte con il verso di apertura, finestre. Gli ambienti tipo della libreria si leggono nella stessa forma.
2. **Uso**: dal nome del vano ("Camera dei ragazzi") e dai pezzi che contiene (un vaso vuol dire bagno). Senza nome e senza pezzi valgono solo i controlli comuni, e il rapporto lo dice.
3. **Misure**: si leggono dal testo della regola. Una regola corretta in libreria corregge anche il controllo.
4. **Spazio davanti a un pezzo**: la striscia larga quanto il pezzo, fino al primo ostacolo. I pezzi appesi in alto e le sedie non contano.
5. **Porta**: si cerca l'angolo massimo dell'anta prima che tocchi qualcosa, e da lì la larghezza che resta per passare. Sotto `PORTE-17` è bloccata.
6. **Altezze**: un'altezza presunta non si controlla.
7. **Pannello**: CT lo apre, un clic su un esito sceglie i pezzi e li inquadra; finché è aperto segue il disegno. Chiamato dall'assistente il comando non apre nulla.
8. **Terminale**: la descrizione di un disegno finisce con i controlli, così chi lo prepara li legge senza chiederli.

## C. Regole di genere controllo che non si provano

| Regola | Perché |
|---|---|
| `SCALE-07` | è il valore da preferire: il minimo e il massimo sono in SCALE-30 |
| `SCALE-08` | serve il solaio sopra ogni gradino |
| `SCALE-20` | il modello non dice quale porta è quella in cima |
| `PORTE-04` | vale per il portone di un palazzo: la porta di una casa è in PORTE-03 |
| `GARAGE-05` | una tettoia non è chiusa da muri |
| `UFFICIO-11` | l'area libera di ogni postazione dipende da come si divide la sala |
| `SERVIZICOMUNI-01`, `SERVIZICOMUNI-02`, `SERVIZICOMUNI-03` | una cabina non si riconosce ancora da un bagno di casa |
| `INFANZIA-01`, `PLATEA-03` | serve il numero di persone |
| `ARIA-03` | serve la parte di finestra che si apre |
| `ACCESSIBILITA-09` | riguarda un corridoio lungo, con gli slarghi da riconoscere |

## D. Banco di prova

Gli ambienti tipo con muri e pezzi, 178, non danno errori. Otto avvisi restano, e una prova li tiene fermi:

1. **CUCINA-ISOLA**: 1,15 m fra cucina e isola, la regola chiede 1,20 m. L'ambiente è della libreria, senza pagina del manuale.
2. **CUCINA-L-TAVOLO, SOGGIORNO-COMPATTO**: 0,55 m fra tavolo e parete, dove la regola ne chiede 0,75 m: sono esempi stretti.
3. **UFFICIO-AFFIANCATE**: la sala finisce a 0,50 m dalle scrivanie perché il pezzo è una sola isola di una sala più grande.
4. **BAGNO-ACCESSIBILE-DOCCIA, BAGNO-ACCESSIBILE-VASCA, CAMERA-SINGOLA-ACCESSIBILE**: accanto alla porta non ci sono i 0,50 m dalla parte della maniglia; nel secondo mancano anche 1,20 m davanti.

Correzioni nate dal banco: le misure della camera grande valgono per il letto matrimoniale, e per due letti singoli c'è la regola nuova STANZE-07; le regole del garage non valgono per uno stallo di autorimessa.

## E. Aggiungere un controllo

`ctlControllo({ id, regole, usi, prova(stanza, di) { ... } })` dal file del proprio modulo. Per una misura minima basta `ctlMinimo(di, 'BAGNO-13', misura, 'Davanti alla vasca', { ids, punto })`. Se la regola non c'è, prima si aggiunge in `37-libreria-regole.js` e in `misure/regole.csv`.

## F. Punti aperti

1. **Accessibilità**: le misure sono di Neufert e andranno cambiate con quelle della norma italiana.
2. **Cabine dei servizi comuni** e altezza libera sopra la scala (C).
3. **Correzione proposta**: oggi il controllo dice che cosa non va, non sposta nulla.
