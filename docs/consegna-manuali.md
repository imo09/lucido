# Consegna - che cosa cercare nei manuali

Serve ai blocchi X (regole come controlli) e Y (oggetti in 3D) di `piattaforma.md`. Chi ha i due manuali interi riempie le tabelle di `docs/misure/`; chi scrive il codice parte da quelle.

## A. I manuali

1. **Dove**: sul computer dell'autore, `G:\Il mio Drive\08_Biblioteca\Costruzioni\Architettura`.
2. **Quali**: "Neufert Architects' Data", quarta edizione inglese, 2012; Allen e Rand, "Architectural Detailing", terza edizione, 2016. Se l'edizione nella cartella è un'altra, dirlo prima di tutto: le pagine non corrispondono più.
3. **Pagine**: si cita il numero stampato sulla pagina, non quello del PDF. In Neufert il PDF è avanti di 13: la pagina stampata 21 è la 34 del PDF (controllato su due pagine). Per Allen lo scarto è da trovare.
4. **Il testo del PDF non basta**: le misure di Neufert stanno nelle figure e nel testo riconosciuto escono rotte. La pagina si guarda come immagine.

## B. Regole

1. **Solo misure e criteri**, con parole proprie e la pagina. Niente frasi copiate, niente figure, niente pagine: la repo è pubblica. I manuali non si caricano.
2. **Niente dati inventati**. Ciò che non si trova resta vuoto, oppure è una misura tipica e si scrive `tipica`.
3. **Solo buone prassi**: niente norme, leggi o regolamenti. Se la pagina riporta una norma tedesca o americana, scriverlo nella nota.
4. Una misura dubbia o illeggibile non si arrotonda e non si indovina: nota "illeggibile" e la pagina.

## C. Altezze: `misure/altezze.csv`

116 voci: 23 sanitari, 27 cucina, 66 arredi. Separatore `;`, misure in metri con virgola e due decimali.

1. **altezza**: da terra al punto più alto. Per ciò che è appeso, altezza del pezzo, e **quota da terra** del suo filo inferiore.
2. **altre misure**: quelle che danno la forma, per esempio "seduta 0,45; schienale 0,85" o "piano 0,75; spessore 0,03". Per le voci composte (tavolo con sedie, bancone con sgabelli) una misura per parte.
3. **provenienza**: `libreria`, `regola`, `neufert`, `allen` o `tipica`. Si cerca in quest'ordine.
4. **pagina**: obbligatoria per `neufert` e `allen`. Per `regola` si scrive il suo codice.
5. Le cinque voci già disegnate di fronte sono compilate. Danno anche base da cucina 0,85 e colonna con forno 2,10.
6. Regole di oggi già utili: ACCESSIBILITA-18 (sedile del WC accessibile), CUCINA-03 (piano di lavoro), UFFICIO-06 (scrivania), INGRESSO-04 (attaccapanni).
7. Pagine di Neufert già citate da queste voci: 11, 151, 158, 159, 174. Si comincia da lì.

## D. Regole: `misure/regole.csv`

Le 234 regole segnate da verificare, su 448. Stanno su 56 pagine: conviene andare per pagina.

1. **esito**: `confermata`, `corretta` o `non trovata`.
2. **misura letta** e **pagina letta**: solo se diverse da quelle di oggi.
3. **genere**: `controllo` (si misura sul modello: un passaggio, una distanza, una superficie), `predefinita` (misura da proporre quando si disegna) o `consiglio` (si legge soltanto).
4. Una regola confermata sul libro perde il dubbio di lettura, non quello sulla norma: se la nota di oggi dice di confrontarla con una norma italiana, la nota resta.
5. Regole nuove utili agli ambienti tipo (bagni, cucine, camere, soggiorni) si aggiungono in fondo, con codice vuoto.

## E. Dopo le tabelle

1. **Blocco X**: le regole di genere `controllo` diventano controlli sulla descrizione dell'edificio, con esito errore, avviso o consiglio, quale regola, dove e quanto manca. Banco di prova: i 195 ambienti tipo.
2. **Blocco Y**: una forma 3D per famiglia, regolabile; pianta con lo stesso ingombro di oggi. Un tipo entra in viste, 3D e IFC con `vstForma` (`moduli/viste.md`).
3. Si mostrano all'autore sanitari, cucina e arredi in pianta, prospetto, sezione e 3D. Le altre categorie dopo il suo ok.
4. **Prima di X**: gli strumenti dell'assistente caricati a richiesta (`piattaforma.md`, L). Senza, non c'è posto per comandi nuovi.
