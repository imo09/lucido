# lucido - bozze dei prossimi blocchi

Bozze per i blocchi che restano dopo Y: Z, N, N2, Z2 di `piattaforma.md`, la verifica termica del blocco R e alcune voci piccole. **Nessun codice dell'app è cambiato**: servono a decidere che cosa fare e come, prima di scriverlo. Tutto qui è [proposto], tranne ciò che è segnato [dal motore], che esce dal modello di oggi.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `bozze.html` | la pagina da guardare: una scheda per blocco, con una finta finestra dell'app, comandi e dati proposti, scelte da prendere. Un file solo, senza rete, in chiaro e in scuro |
| `casa.json` | la casa di prova: la descrizione dell'edificio del motore, con strati presi dalla libreria, pilastri, travi, sanitari e simboli degli impianti |
| `genera.mjs` | passa `casa.json` al motore e monta `bozze.html` da `pagina.html`: computo, piante per tema, assonometrie per fase |
| `schermate.mjs` | apre l'app vera con Playwright e ricava dalla vista 3D le quattro immagini di `img/` |
| `foglio.py` | scrive `computo-casa-di-prova.xlsx`, con le formule |
| `pagina.html` | il modello della pagina: testi, stile, scelte |

Per rifare tutto: `node docs/bozze/schermate.mjs`, poi `node docs/bozze/genera.mjs`.

## B. Che cosa è vero e che cosa no

1. **[dal motore]** Le quantità del computo: 52 righe in 14 gruppi, dagli strati delle tipologie M01, T01, S01 e dai pezzi contati. Le superfici dei vani: 131,52 m² netti.
2. **[dal motore]** Le piante per tema: muri, pilastri, travi, sanitari e simboli sono oggetti del disegno, messi con i comandi di oggi e filtrati per genere.
3. **[dal motore]** Le assonometrie per fase: la stessa vista, con i soli elementi costruiti a quella fase.
4. **[dal motore]** Vista 3D, render semplice, mappa delle distanze e mappa degli oggetti: dalla scena di three.js dell'app, con poche righe fuori dall'app.
5. **[dal motore]** La verifica termica del muro M01: è la stratigrafia del caso di prova di `piano.md`, sezione R, e dà 3,427 m²K/W e 0,29 W/m²K come la fonte.
6. **Bozza**: assi, luci e orditura; percorsi degli impianti; diagramma dei tempi; pianta del cantiere; pannelli, comandi e nomi dei file.
7. **Segnaposto**: le rese (10,00 all'ora per le superfici, 1,00 per volumi e numeri), la data di inizio, le temperature. I prezzi sono vuoti.

## C. Che cosa ha mostrato la prova

1. **Il computo si legge già dal modello** senza toccare l'app: tipologie con strati, altezze dei piani, aperture legate al muro, fori dei solai, falde del tetto.
2. **Che cosa non torna ancora**: agli angoli i muri si contano due volte; la fascia del solaio non è nei muri; il tetto non ha strati; mancano scavi, fondazioni, ponteggi, tinteggiature, percorsi.
3. **Una fase è un filtro sugli oggetti**: tolti gli oggetti delle fasi dopo, le viste di oggi disegnano l'edificio a metà senza modifiche.
4. **Un tema è un filtro sui generi**, non solo sui lucidi: pilastri e muri stanno sullo stesso lucido, simboli elettrici e idrici anche.
5. **La scena 3D basta per il render semplice**: ombre, tinte e mappe si ottengono senza librerie nuove.
6. **La descrizione dell'edificio regge**: strati, struttura, arredi e simboli sono entrati con le chiavi che ci sono già.

## D. Scelte da prendere

Le stesse della pagina, con lo stesso codice. La proposta di chi ha steso le bozze è segnata.

### Z - strutture e impianti

- **Z.1 Quanti punti in un vano, e dove**: (a) solo ciò che dicono Neufert e Allen, già citati in libreria: poche regole, tutte con la pagina [consigliata]; (b) anche i livelli della norma italiana sugli impianti elettrici, come seconda eccezione dopo l'accessibilità; (c) nessuna regola: li propone l'assistente e i controlli non giudicano.
- **Z.2 Griglia strutturale**: (a) proposta dalla pianta con una luce massima scritta da chi disegna, da accettare come ogni proposta [consigliata]; (b) solo disegnata a mano, con assi e sigle nuovi ma senza proposta.
- **Z.3 Percorsi degli impianti**: (a) oggetto nuovo che si lega ai punti e li segue quando si spostano [consigliata]; (b) polilinee semplici su lucidi dedicati: meno lavoro, nessuna lunghezza affidabile per il computo.
- **Z.4 Che cos'è un tema**: (a) un insieme di lucidi con un nome, in vista o in grigio, valido nel modello e nelle finestre delle tavole [consigliata]; (b) un disegno derivato per tema, come sezioni e prospetti: più pesante, ma con scala e testi propri.
- **Z.5 Muratura portante o telaio**: (a) si sceglie nella descrizione: la griglia di pilastri nasce solo con il telaio [consigliata]; (b) sempre telaio di massima, come nella bozza.

### N - computo e costi

- **N.1 Criterio di misura**: (a) geometrico netto: ciò che c'è, senza angoli doppi, con le aperture tolte; (b) vuoto per pieno sotto una soglia da scegliere, come nei capitolati; (c) tutti e due, a scelta per voce [consigliata].
- **N.2 Dove stanno voci e prezzi**: (a) nel disegno, più una raccolta personale valida in tutti i disegni [consigliata]; (b) solo nel disegno; (c) fuori: un file di prezzi collegato, come un sottofondo.
- **N.3 Da quale elenco di prezzi si parte**: (a) voci proprie scritte a mano o importate da CSV, come già scelto in piano.md [consigliata]; (b) un prezzario regionale da importare: serve sapere quale e in che formato.
- **N.4 A che cosa si lega una voce**: (a) al materiale con il suo spessore: una voce vale per tutti gli strati uguali [consigliata]; (b) allo strato di una tipologia: più preciso, più righe da legare.
- **N.5 Foglio di calcolo**: (a) file xlsx con le formule, scritto dall'app senza librerie [consigliata]; (b) CSV come per l'abaco: niente formule; (c) tutti e due.
- **N.6 Pavimenti e finiture**: (a) sul netto dei vani, con il nome del vano nella riga [consigliata]; (b) sul contorno del solaio, come gli altri strati.

### N2 - tempi, fasi e cantiere

- **N2.1 Sequenza tipo**: (a) una sola, modificabile nel disegno [consigliata]; (b) più sequenze pronte, una per sistema costruttivo; (c) la scrive l'assistente dalla descrizione, e un controllo dice se una fase parte prima del dovuto.
- **N2.2 Che cosa entra in una fase**: (a) lo strato: lo stesso muro è in più fasi, blocchi, cappotto, intonaco [consigliata]; (b) l'oggetto intero: più semplice, meno vero.
- **N2.3 Rese**: (a) sulla voce del computo, con la fonte, come il prezzo [consigliata]; (b) sulla fase, uguali per tutte le voci che contiene.
- **N2.4 Oggetti di cantiere**: (a) blocchi con forma 3D in libreria, e il ponteggio come oggetto che segue i muri [consigliata]; (b) all'inizio solo sagome in pianta.
- **N2.5 Calendario**: (a) da lunedì a venerdì, ore al giorno a scelta [consigliata]; (b) con festività e fermi da scrivere.
- **N2.6 Dove sta il diagramma**: (a) pannello e oggetto da mettere in tavola [consigliata]; (b) solo nel foglio di calcolo.

### Z2 - render

- **Z2.1 Render dal modello**: (a) three.js con sole, ombre e materiali a tinta: si fa subito, con ciò che c'è [consigliata]; (b) un metodo che segue i raggi, nel browser: più vero, più lento, da studiare; (c) nessun render: si esporta il modello per un altro programma.
- **Z2.2 Materiali**: (a) colore e finitura per ogni materiale della libreria, scelti una volta [consigliata]; (b) anche immagini vere: peso e licenze da valutare.
- **Z2.3 Servizio che genera immagini**: (a) solo il pacchetto da scaricare: lo si usa dove si vuole, nessuna rete in più [consigliata]; (b) collegato dall'app, facoltativo, con la chiave di chi la usa.
- **Z2.4 Sole**: (a) giorno, ora e nord del disegno, con una latitudine da scrivere [consigliata]; (b) direzione scelta a mano.

### R - verifica termica

- **R.1 Da dove vengono i dati dei materiali**: (a) dal testo europeo che darà l'autore, come scritto in piano.md [consigliata]; (b) dai valori dei due manuali solo per gli strati dei loro esempi, segnati da verificare.
- **R.2 Condizioni dentro e fuori**: (a) scritte a mano per ogni verifica [consigliata]; (b) da una tabella per località: è una norma, quindi un'eccezione da decidere.
- **R.3 Quando farla**: (a) appena ci sono i dati, in una sessione breve: strati e casi di prova ci sono già [consigliata]; (b) insieme a N, perché usa gli stessi materiali.

### Voci piccole

- **A.1 Lato da muro**: (a) sì: un pezzo da parete sta sempre contro il muro e ci torna quando si sposta [consigliata]; (b) no: resta com'è oggi.
- **A.2 Attributi dei blocchi**: (a) bastano tipologie e dati liberi: gli attributi restano fuori [consigliata]; (b) servono: campi di testo compilati all'inserimento.
- **A.3 Ordine dei blocchi**: (a) com'è deciso: Z, N, N2, Z2 [consigliata]; (b) prima N, che è il più chiesto, poi Z.

## E. Che cosa resta fuori dalle bozze

1. Nessuna prova di uso: le finte finestre non si usano, si guardano.
2. Prezzi, rese vere, dati termici degli altri materiali: non si inventano.
3. Scavi, fondazioni e oggetti di cantiere in tre dimensioni: nella bozza sono solo sagome in pianta.
4. Il foglio di calcolo è scritto con uno strumento esterno: come lo scriverà l'app è la scelta N.5.
