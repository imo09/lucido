# lucido - modello dell'edificio

Dalle piante all'edificio: piani, solai, tetti, travi, vani, e una descrizione breve che li scrive tutti. Il contratto è `contratti.md`, sezione N; le idee e le scelte sono in `piattaforma.md`.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-modello-base.js` | piani e zone, a quale piano sta ogni oggetto, altezze e misure presunte |
| `src/37-modello-elementi.js` | tipi `solaio`, `tetto`, `trave`, `vano` |
| `src/37-modello-descrizione.js` | la descrizione dell'edificio: `MDL_FORMA`, `MDL_ESEMPIO`, `mdlTraduci` |
| `src/67-modello-comandi.js` | comandi, provati con node |
| `src/67-modello-pannello.js`, `src/17-modello.css` | pannello Edificio, zone sulla tela, icone, voci dei menu |
| `src/47-aiuto-modello.js` | voci della Guida, capitolo Modello dell'edificio |
| `prove/modello.test.mjs`, `prove/modello-schermo.test.mjs` | prove senza browser e a schermo |

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `piano` | PI | nuovo, copia, modifica, elimina. La copia rifà la pianta a destra, un livello più su |
| `edificio` | ED | sola lettura: piani con quota, altezza, superficie, elementi, e che cosa manca |
| `solaio` | SOL | dal contorno esterno dei muri o per punti; `azione: foro` apre un vuoto, anche da una scala |
| `tetto` | TET | piano, oppure a falde: padiglione, due falde, falda unica secondo i timpani |
| `trave` | TRA | fra due punti, a soffitto se non si dà la quota |
| `etichettavani` | EV | crea oggetti `vano` (prima scriveva testi) |

Dal terminale: `node motore/lucido.mjs edificio` spiega la forma; con un file disegna.

## C. Come funziona

1. **Zone**: le piante stanno affiancate. Un oggetto è del piano nella cui zona cade: niente da scrivere sugli oggetti, e ciò che si disegnava prima entra nel modello dando una zona alla sua pianta.
2. **Origine**: un punto che si ripete in ogni pianta mette i piani uno sopra l'altro.
3. **Contorno di un solaio o di un tetto**: è il giro esterno delle facce dei muri (`edilMaglie` con `fuori`), cioè di tutta la costruzione che contiene il punto.
4. **Tetto a falde**: tutte le falde hanno la stessa pendenza. Ogni punto appartiene alla falda più bassa fra quelle dei lati, e da qui nascono colmi e displuvi. Vale per contorni convessi.
5. **Foro di una scala**: il contorno in pianta della scala, pozzo compreso, portato dal suo piano a quello del solaio con le due origini.
6. **Vano**: un punto con un nome. Contorno e superficie si leggono dai muri a ogni disegno, quindi sono sempre quelli di adesso. Se il giro si apre, resta il nome.
7. **Altezze**: un muro senza altezza arriva al soffitto. Un'apertura senza altezza prende una misura comune (`MDL_TIPICHE`), e il pannello, ED e il terminale dicono quante sono. La porta, 2,10 m, viene da Neufert, pagina 113; finestra 1,40 m e davanzale 0,90 m non hanno una fonte, e vanno confermati.

## D. Descrizione

1. Un solo oggetto JSON, in metri, con le coordinate dell'edificio: le stesse per tutti i piani. Le chiavi sono in `MDL_FORMA`, e il terminale le stampa con un esempio provato.
2. **Muri**: il perimetro è sul filo esterno, gli interni sull'asse. Un muro interno si scrive fino al filo esterno: il capo si ferma da solo alla faccia interna, e la misura `a` delle sue aperture resta quella scritta.
3. **Aperture**: sul perimetro `a` si conta da ovest (lati sud e nord) o da sud (lati est e ovest), dallo spigolo esterno. Se due lati guardano dalla stessa parte si usa `"lato 3"`, contato da 1.
4. **`come`**: un piano prende da uno precedente ciò che non dice.
5. **Errori**: una chiave sconosciuta è un errore. Ogni errore dice il punto: `piani 1 (Piano terra), aperture 2, muro`. Con un errore il terminale non scrive nessun file.
6. La forma è diversa da quella della prova in `piattaforma.md`, C5: spessori raccolti in `muri`, `ingombro` diventa `pianta` e accetta un poligono, `scala` diventa l'elenco `scale` con gli argomenti di SCALAGRADINI, la sezione arriva con il blocco W.

## E. Che cosa devono sapere gli altri moduli

1. Si parte da `mdlQuadro(doc)`: piani, oggetti di ognuno, ciò che resta fuori. Le quote di un oggetto le dà `mdlAlzato`.
2. Una misura in `presunte` va detta a chi guarda, e non si conta.
3. Chi cerca il nome di un vano usa `edilVani`, non i testi.

## F. Limiti

1. Solai e tetti non seguono i muri: se la pianta cambia si rifanno o si spostano i loro punti.
2. Un tetto con contorno rientrante si fa con più tetti; la stessa pendenza vale per tutte le falde di un tetto.
3. Due solai o due tetti sovrapposti non danno un avviso.
4. Un cortile chiuso dentro la costruzione non si toglie da solo dal solaio: si apre un foro.
5. Un piano su due livelli sfalsati si fa con due piani e due zone.
6. I disegni di prima hanno i nomi dei vani come testi: valgono ancora, ed EV li cambia in oggetti.
7. Una versione precedente apre un disegno con questi oggetti senza disegnarli.
