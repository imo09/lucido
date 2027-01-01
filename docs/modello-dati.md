# lucido - modello dei dati

Studio per il blocco P di `piano.md`: come un disegno porta anche i dati per legende, computi, stima e modello informativo. Nessun codice. Ciò che è scritto come stato di oggi viene dai sorgenti e da prove in node; ciò che è proposta è segnato [proposto]; le scelte dell'autore sono nella sezione F.

> Nota alla versione 0.8: le tipologie dei muri sono fatte, con due differenze da questo studio. I materiali sono dell'app e si indicano con il loro id, non sono una raccolta del disegno; `tipologie` è un campo che c'è solo se serve. Vale `contratti.md`, sezione M.

## A. In breve

1. Il formato di oggi regge: campi e raccolte nuovi si salvano e si rileggono senza cambiare versione.
2. La forma proposta aggiunge tre cose: un dizionario `dati` su ogni pezzo; la **tipologia**, che vale per molti pezzi (muro M01, porta P02); raccolte del disegno per tipologie, materiali, piani e voci.
3. Per i blocchi la tipologia c'è già: è il blocco. Riceve gli stessi campi.
4. Quantità, legende e computo si calcolano dal disegno e non si salvano.
5. Prima di F e L vanno chiusi alcuni punti in cui oggi i dati si perdono (B3 e B4) e fissati pochi campi (D).

## B. Stato di oggi

### B1. Che cosa porta ogni cosa

| Che cosa | Campi | Che cosa manca per computo e modello |
|---|---|---|
| `muro` | `da`, `a`, `spessore`, `filo`; misure: lunghezza, angolo | altezza, strati, tipo, area, volume |
| `porta` | `pos`, `larghezza`, `angolo`, `mano`, `verso`, `anta` (`battente`, `nessuna`), `muro` | altezza, numero, tipo; nessuna misura |
| `finestra` | `pos`, `larghezza`, `angolo`, `spessore`, `muro` | altezza, davanzale, tipo; nessuna misura |
| vano | non è un oggetto: `edilVani` lo ricalcola; il nome è un testo scritto dentro, altrimenti "Vano 1" | un id, una destinazione, le finiture |
| `inserimento` | `blocco`, `pos`, `angolo`, `scala`; `specchio` fuori dai campi dichiarati | dati propri (numero, lettera, quota) |
| blocco della libreria | `nome`, `base`, `oggetti`, `dettagli`, `titolo`, `categoria`, `descrizione`, `misure`, `lucido`, `muro`, `simbolo`, `libreria` | provenienza ed edizione; il legame è il solo nome |
| blocco del disegno | `nome`, `base`, `oggetti`, `descrizione` (spesso vuota), `categoria: 'disegno'`, `misure` | un titolo e una categoria veri |
| `tratteggio` | `contorno`, `motivo`, `passo`, `angolo`; misure: area, perimetro | che cosa rappresenta |

### B2. Quali id sono stabili

1. `o`, `l`, `t`, `s` più un numero, da un contatore solo: un id non si ripete nemmeno dopo un annulla. È unico nel disegno, non fra disegni: l'indirizzo completo è `doc.id` più `id`.
2. L'id resta con sposta, ruota, scala, estendi, proprietà, annulla e proposta accettata. Taglia lo lascia al primo pezzo.
3. L'id cambia o si perde con copia, esplodi, crea blocco, unisci riferimento, passaggio da DXF o DWG.
4. Il legame fra apertura e muro è un id (`muro`). Il legame fra inserimento e blocco è il nome.

### B3. Prova: un campo che l'app non conosce

Fatta con `prove/carica.mjs`: `codice` e `dati` messi sugli oggetti, un campo in più su ogni altra voce.

| Passaggio | Esito |
|---|---|
| `docControlla`, su documento, lucidi, oggetti, blocchi, oggetti nei blocchi, tavole, sottofondi | resta; resta anche un tipo sconosciuto |
| salvataggio nel magazzino e rilettura | resta |
| sposta, estendi, proprietà, annulla, proposta accettata, porta che segue il muro | resta |
| copia, specchia con copia, crea blocco | resta: anche la copia porta lo stesso valore |
| offset | **si perde** sull'oggetto nuovo |
| taglia in due | resta sul primo pezzo, **si perde** sul secondo |
| esplodi | **si perde**; di un blocco restano i campi degli oggetti interni, non quelli dell'inserimento |
| unisci riferimento (`SFU`) | resta sugli oggetti; le raccolte nuove del documento (tipologie) **si perdono** |
| DXF e DWG, andata e ritorno | **si perde tutto**: 4 muri, 1 porta e 1 finestra tornano come 18 linee, 1 arco e 1 polilinea |

In DXF e DWG sopravvivono: lucidi con il loro stile, linee, polilinee, cerchi, archi, testi, quote lineari, tratteggi, inserimenti con nome del blocco, posizione, angolo e scala. Dei blocchi restano nome, base e disegno 1:100; titolo, categoria, descrizione, misure e dettagli per scala no. Gli attributi letti da un file (ATTRIB) diventano testi sciolti: valore sì, etichetta e legame no; le definizioni (ATTDEF) si saltano.

### B4. Difetti trovati, da chiudere prima di appoggiarci i dati

| N. | Difetto, riprodotto | Dove | Rimedio |
|---|---|---|---|
| 1 | una porta copiata insieme al suo muro resta legata al muro vecchio e si vede fuori posto | `modApplica`, `63-modifica.js` | dopo la copia, tradurre i campi `rif` con gli id nuovi |
| 2 | con `SFU` una porta tiene l'id del muro di là, che di qua può essere un altro oggetto (nella prova, una linea) | `rifUnisci`, `36-riferimenti.js` | la stessa traduzione; `null` se il muro non è entrato |
| 3 | specchia con "togli gli originali" perde `specchio` sugli inserimenti: il blocco si sposta ma non si ribalta | `modCampi`, `33-modifica.js` | dichiarare `specchio` fra i campi |
| 4 | esplodi ignora `specchio`: i pezzi escono dalla parte sbagliata | `modEsplodi`, `33-modifica.js` | usare la stessa matrice della resa |
| 5 | DXF e DWG scrivono un inserimento specchiato come non specchiato, senza avviso | `35-dxf.js`, INSERT | scala X negativa e prova di ritorno, oppure avviso |
| 6 | DXF e DWG scompongono muri, porte e finestre senza dirlo negli avvisi | `dxfScrivi` | un avviso con il conto |

### B5. Tre limiti del nucleo che decidono la forma

1. **Un campo dichiarato non può essere facoltativo**. Aggiungere `altezza` ai campi del muro, senza predefinito o con `null`, impedisce di aprire i disegni già fatti ("altezza manca o non è valido"). Serve `facoltativo: true` nella definizione del campo.
2. **Un valore nuovo in un elenco chiuso blocca chi ha la versione di prima**. `anta: 'scorrevole'`, un `motivo` o un `tipoLinea` nuovi su un oggetto danno "disegno illeggibile" invece di "aggiorna l'app". Un campo nuovo invece passa. Quindi: valori nuovi negli elenchi chiusi alzano `VERSIONE_DOC`, campi nuovi no.
3. **Un campo che manca prende il predefinito**: un muro senza `spessore` diventa da 0,30. Il pezzo non può quindi "ereditare" una misura lasciandola vuota.

Inoltre: una raccolta nuova passa dalle transazioni solo se è un elenco di voci con `id` e se esiste già nel documento; non c'è `t.blocco.cambia`; il conto delle differenze di una proposta non prevede raccolte nuove.

## C. Forma proposta

### C1. Regole

1. **Quattro campi uguali ovunque** su blocco, tipologia e materiale: `codice` (breve, scelto da chi disegna), `titolo` (due parole), `descrizione` (la frase per legenda e computo), `categoria`. Il `lucido` riceve `descrizione`.
2. **`dati`**: un dizionario di valori semplici (testo, numero, sì o no), con chiavi minuscole. Sta sul pezzo, sulla tipologia o sul blocco. Le misure sono in metri, le unità si dicono nella definizione dell'attributo.
3. **Misure copiate, dati letti**. Le misure che si disegnano (spessore, larghezza) restano scritte su ogni pezzo: resa, DXF e versioni di prima funzionano senza sapere nulla delle tipologie. I dati non si copiano: si legge il pezzo, poi la tipologia o il blocco, poi il predefinito.
4. **Raccolte come elenchi** con id dallo stesso contatore: `tipologie` (`k`), `materiali` (`m`), `piani` (`p`), `voci` (`v`). `docNuovo` e `docControlla` le creano vuote.
5. **Niente di calcolato nel documento**: superfici, conteggi e importi si rifanno a ogni lettura.
6. **Il nome `tipo` è occupato** (dice se un oggetto è un muro o una linea): il legame si chiama `tipologia`.

### C2. Esempio completo

Si apre già oggi: i campi nuovi si conservano, il vano non si disegna. Codici e valori sono inventati per l'esempio.

```json
{
  "formato": "lucido", "versione": 1, "id": "desempio", "nome": "Casa - Pianta piano terra", "unita": "m", "scala": 50,
  "lucidi": [
    { "id": "l1", "nome": "0", "colore": "nero" },
    { "id": "l2", "nome": "MURI", "colore": "nero", "penna": 0.5, "descrizione": "Muri e tramezzi" }
  ],
  "piani": [ { "id": "p10", "codice": "PT", "titolo": "Piano terra", "quota": 0, "altezza": 2.7, "interpiano": 3 } ],
  "piano": "p10",
  "materiali": [
    { "id": "m11", "codice": "INT", "titolo": "Intonaco", "categoria": "finiture" },
    { "id": "m12", "codice": "LAT", "titolo": "Laterizio forato", "categoria": "murature", "campitura": { "motivo": "linee", "passo": 0.05, "angolo": 45 } }
  ],
  "tipologie": [
    { "id": "k13", "di": "muro", "codice": "M02", "titolo": "Tramezzo 10", "descrizione": "Tramezzo in laterizio forato, intonacato sui due lati", "categoria": "tramezzi",
      "campi": { "spessore": 0.1 },
      "strati": [ { "materiale": "m11", "spessore": 0.01 }, { "materiale": "m12", "spessore": 0.08 }, { "materiale": "m11", "spessore": 0.01 } ],
      "voci": [ { "voce": "v15", "quantita": "areaNetta" } ] },
    { "id": "k14", "di": "porta", "codice": "P01", "titolo": "Porta interna 80 x 210", "categoria": "porte",
      "campi": { "larghezza": 0.8, "altezza": 2.1, "anta": "battente" }, "dati": { "finitura": "laccata" },
      "attributi": [ { "chiave": "numero", "titolo": "Numero", "tipo": "testo", "chiedi": true } ],
      "voci": [ { "voce": "v16", "quantita": "numero" } ] }
  ],
  "voci": [
    { "id": "v15", "codice": "ESEMPIO.01", "titolo": "Tramezzo in laterizio", "um": "m²", "prezzo": null, "fonte": { "nome": "elenco proprio", "edizione": "" } },
    { "id": "v16", "codice": "ESEMPIO.02", "titolo": "Porta interna", "um": "cad", "prezzo": null, "fonte": { "nome": "elenco proprio", "edizione": "" } }
  ],
  "oggetti": [
    { "id": "o17", "tipo": "muro", "lucido": "l2", "da": [0, 0], "a": [4, 0], "spessore": 0.1, "filo": "asse", "tipologia": "k13" },
    { "id": "o18", "tipo": "porta", "lucido": "l2", "pos": [1, 0], "larghezza": 0.8, "angolo": 0, "muro": "o17", "altezza": 2.1, "tipologia": "k14", "dati": { "numero": "PT.04" } },
    { "id": "o19", "tipo": "vano", "lucido": "l1", "pos": [2, 1.5], "nome": "Camera 1", "dati": { "numero": "PT.2", "uso": "notte" } }
  ],
  "blocchi": {}, "tavole": [], "sottofondi": [], "prossimo": 20
}
```

### C3. Risposte alle domande del blocco

| Domanda | Risposta [proposto] |
|---|---|
| **Tipo e singolo pezzo** | La tipologia impone i suoi `campi` ai pezzi che la indicano. Quando cambia, nello stesso passo cambiano i pezzi che avevano il valore vecchio; quelli diversi restano come sono e si contano nel messaggio. Non serve un elenco delle eccezioni: è eccezione ciò che differisce. Per i blocchi la tipologia è il blocco |
| **Proprietà e materiali** | `dati` per le proprietà; `materiali` per ciò che si ripete. Un materiale ha anche la sua `campitura`. Un tratteggio indica il materiale con `materiale: 'm12'` |
| **Stratigrafia** | `strati` sulla tipologia, nell'ordine dalla faccia sinistra alla destra, guardando da `da` ad `a`. La somma deve dare lo spessore. Sul pezzo `rovescio: true` gira l'ordine; specchiando il muro si inverte da solo |
| **Altezze e piani** | Restano numeri, non solidi. Il piano ha quota, altezza netta e interpiano. `altezza` su muro, porta e finestra e `davanzale` sulla finestra sono facoltativi; un muro senza altezza prende quella del piano. `piano` sull'oggetto si scrive solo se il disegno ne ha più di uno |
| **Codice stabile** | Tre livelli, da non confondere: `id` per lucido; `codice` per le persone (M02 nel disegno, in legenda e nel computo); un identificativo universale solo per lo scambio, calcolato da `doc.id` e `id`, mai salvato |
| **Computo** | Il legame sta sulla tipologia, sul blocco o sul materiale (`voci`), non su ogni pezzo: dice quale voce e quale quantità. Le righe sono calcolate e portano gli id dei pezzi, così da una riga si torna al disegno |
| **Prezzari** | Nel disegno solo le voci usate, con prezzo, fonte ed edizione: un disegno vecchio resta leggibile e il suo importo non cambia da solo. L'elenco intero sta fuori |
| **Scambio** | Tabelle in CSV subito; attributi dei blocchi in DXF e DWG poi; modello informativo in sola scrittura per ultimo (sezione G) |
| **Attributi dei blocchi** | `attributi` sul blocco dice quali campi si compilano; il valore sta in `dati` dell'inserimento; nel disegno del blocco un `testo` con `campo: 'numero'` mostra il valore. Numero di porta, lettera di sezione e quota altimetrica usano lo stesso meccanismo |
| **Vano** | Un oggetto `vano` con un punto interno e un nome. Il contorno resta calcolato da `edilVani`. Oggi un vano non ha dove tenere i dati. I testi già scritti continuano a dare il nome |

Attributi di un blocco, dentro `blocchi` e `oggetti`:

```json
{
  "blocchi": { "SEZIONE": { "nome": "SEZIONE", "base": [0, 0], "titolo": "Segno di sezione", "categoria": "simboli",
    "attributi": [ { "chiave": "lettera", "titolo": "Lettera", "tipo": "testo", "predefinito": "A", "chiedi": true } ],
    "oggetti": [ { "tipo": "testo", "lucido": "l1", "pos": [0, 0], "testo": "A", "altezza": 0.3, "campo": "lettera" } ] } },
  "oggetti": [ { "id": "o21", "tipo": "inserimento", "lucido": "l1", "blocco": "SEZIONE", "pos": [3, 3], "dati": { "lettera": "B" } } ]
}
```

### C4. Le quantità, e che cosa non dicono da sole

1. Nomi fissi, letti da legende, tabelle e computo: `numero`, `lunghezza`, `areaLorda`, `areaNetta` (senza le aperture), `volume`, `superficie` e `perimetro` di un vano o di una campitura.
2. Un tramezzo fra gli assi di due muri da 0,30 distanti 4,00 è lungo 4,00 sull'asse e 3,70 da faccia a faccia. La lunghezza fra gli assi conta due volte metà dello spessore a ogni incontro a T. Va dichiarato quale lunghezza si usa.
3. Se e quando si tolgono le aperture dipende dalle regole di misura del prezzario: lucido dà lordo, netto ed elenco dei vuoti, e la regola sta sulla voce.
4. Senza altezza del piano, aree e volumi dei muri restano vuoti e lo si dice: nessun valore presunto.

### C5. Che cosa sta dove

| Che cosa | Dove [proposto, vedi la prima scelta della sezione F] |
|---|---|
| geometria, tipologie, materiali, piani, vani, codici, quantità, legende | lucido, nel disegno |
| voci usate, con il totale del disegno | lucido, nel disegno |
| tipologie e materiali propri da riusare | libreria personale: un file solo con blocchi, tipologie e materiali |
| prezzari interi, analisi dei prezzi, più disegni di una stessa commessa, contabilità, ribassi | un'altra app |
| passaggio fra le due | un file: due app su due indirizzi diversi non vedono lo stesso archivio del browser |

### C6. Regole per chi scrive codice

1. Moduli nuovi [proposto]: `37-tipologie*`, `67-tipologie*`, prefisso `tpl`; quantità e voci in `37-quantita*`, `67-quantita*`, prefisso `qta`. Vanno aggiunti ai contratti, sezione B.
2. Gesti nuovi in `23-transazioni.js`: `t.tipologia`, `t.materiale`, `t.piano`, `t.voce`, ognuno con `aggiungi`, `cambia`, `togli`; e `t.blocco.cambia`. Ciò che è in uso non si toglie.
3. Una sola funzione che descrive un oggetto, usata da legende, tabelle e assistente: `datiVoce(doc, o)` dà `{ chiave, codice, titolo, descrizione, categoria }`. `chiave` è ciò che fa di due pezzi la stessa voce: `tipologia:k13`, `materiale:m12`, `blocco:LAVABO`; senza legami, l'aspetto.
4. Un pezzo nuovo che nasce da un altro (offset, secondo pezzo di taglia) tiene `tipologia` e `materiale`, non `dati`: due pezzi con lo stesso numero sono un errore.
5. Portando oggetti da un disegno all'altro (`SFU`, incolla) entrano anche tipologie e materiali: se il codice c'è già ed è uguale si usa quello, altrimenti ne nasce uno con un codice nuovo e lo si dice.

## D. Da introdurre adesso, per F, L e Q

| Campo o regola | Chi | Perché adesso |
|---|---|---|
| `facoltativo: true` nei campi di un tipo (nucleo) | L, prima di tutto | senza, ogni campo nuovo rende illeggibili i disegni di oggi |
| `specchio` dichiarato fra i campi; difetti 1, 2, 3 e 4 di B4 | F, L | "Sostituisci" (blocco F, punto 6) e le porte nuove usano gli stessi passaggi |
| `t.blocco.cambia` | F | aggiornare un blocco senza toglierlo |
| `VERSIONE_DOC` a 2, una volta sola, con i nuovi `tipoLinea`, `motivo` e valori di `anta` | chi arriva primo fra F e L | altrimenti chi non ha aggiornato legge "illeggibile" (B5) |
| `titolo`, `descrizione`, `categoria` pieni su ogni blocco, anche su quelli creati con `B` | F, Q | la legenda li mostra; oggi un blocco proprio ha descrizione vuota e categoria "disegno", che dice dove sta, non che cos'è |
| `origine: { libreria, nome, edizione }` sul blocco | F, Q | il nome cambia: dopo `SFU` LAVABO diventa PIANTA-TERRA$LAVABO e legenda e conteggi lo vedono come un altro |
| `famiglia` e `variante` sul blocco (`letto`, `{ "larghezza": 1.6 }`) | F | raggruppa il pannello e regge Sostituisci, senza ricavarli dal nome |
| `dettagli` con chiavi 20, 50, 200, 500, 1000, 2000, 5000; `oggetti` resta 1:100; se un livello manca vale il primo meno dettagliato, poi il primo più dettagliato | F | stessa forma di oggi: i blocchi già inseriti valgono. Oggi un livello che manca ricade su 1:100 |
| `finoA: { misura: 500, segno: 2000 }`: oltre la prima scala è un segno convenzionale, oltre la seconda non si disegna | F | lo chiede il blocco F, punto 10; serve anche alla legenda per non elencare ciò che non si vede |
| `tipologia` e `dati` sugli oggetti, `materiale` sui tratteggi: nomi riservati, anche se nessuno li scrive ancora | F, L, Q | chi copia o trasforma oggetti li conserva |
| `altezza` su muro, porta e finestra e `davanzale`, facoltativi, di un genere che il comando Scala non moltiplica | L | i blocchi F (punto 4) e L (punto 3) toccano gli stessi campi. Oggi un campo `lunghezza` raddoppia con una scala 2 |
| `descrizione` sul lucido | Q | la legenda dei lucidi; oggi si conserva già |
| correzioni della legenda legate a `chiave` (C6 punto 3), non alla posizione né al nome mostrato | Q | restano quando arrivano tipologie e materiali |

Peso: un blocco della libreria con tre livelli occupa in media 1,7 KB nel disegno, il più grande 10 KB. Con otto livelli, a parità di segni, circa 4,5 KB: accettabile, perché entra una volta sola.

## E. Passi

Ogni passo serve da solo e lascia validi i disegni già fatti.

| Passo | Che cosa | Che cosa si ottiene | Con quale blocco |
|---|---|---|---|
| 1 | sezione D e difetti di B4 | copie, specchi e unioni corretti; niente da rifare dopo | F, L |
| 2 | `datiVoce`, con titolo, descrizione e categoria letti da blocchi, lucidi e tratteggi | legende con testi veri | Q |
| 3 | tipologie e materiali di muri, porte e finestre; comando per assegnarle e cambiarle | cambio M02 e cambiano tutti; legenda delle murature | L |
| 4 | oggetto `vano`, piani e altezze, quantità; tabelle nel disegno e in CSV | elenco delle porte, superfici dei vani, metri e aree di muro | L, inizio di N |
| 5 | attributi dei blocchi, letti e scritti anche in DXF e DWG | numeri di porta, lettere di sezione, quote altimetriche | dopo F |
| 6 | voci, legame con le tipologie, totale del disegno | computo e stima | N |
| 7 | modello informativo in sola scrittura | consegna a chi lavora in tre dimensioni | dopo N, se serve |

## F. Scelte per l'autore

1. **Dove sta la stima**. (a) Tutto in lucido. (b) In lucido quantità, voci e totale del disegno; prezzari interi, commesse di più disegni e contabilità in un'altra app. (c) In lucido solo quantità in CSV, il resto altrove. **Raccomandata (b)**: cambiando un muro il totale si aggiorna, e lucido resta un programma di disegno. Con (a) serve un archivio delle commesse dentro lucido; con (c) cadono il passo 6 e i campi `voci`.
2. **Disegni e piani**. (a) Un disegno, un piano. (b) Più piani affiancati nello stesso disegno. (c) Un piano di norma, più piani ammessi. **Raccomandata (c)**: la forma è la stessa e chi lavora con (a) non se ne accorge. Con (b) ogni comando deve chiedere o ricordare il piano.
3. **Codici delle tipologie**. (a) Li propone lucido (M01, P01, F01) e si possono riscrivere. (b) Si scrivono sempre a mano. (c) L'autore dà un suo elenco di codici. **Raccomandata (a)**. Con (c) serve l'elenco prima del passo 3.
4. **Cambio di una tipologia e pezzi modificati a mano**. (a) Restano come sono e il messaggio li conta. (b) Si allineano tutti. (c) Lucido chiede ogni volta. **Raccomandata (a)**, con un comando a parte per allineare. Con (b) si perdono in silenzio le eccezioni volute.
5. **Stratigrafia nel disegno**. (a) Strati come elenco, disegnati come linee parallele fino a 1:50 circa. (b) Strati disegnati e raccordati uno per uno ad angoli e incontri. (c) Solo elenco, mai disegnati. **Raccomandata (a)**. Con (b) la geometria degli incontri va riscritta: è il lavoro più grosso fra questi.
6. **Prezzari**. (a) Voci proprie, a mano o da un foglio in CSV. (b) Il prezzario di una Regione, letto dal suo file. (c) Il formato del programma di computo già in uso. **Raccomandata (a) per cominciare**, poi (b) o (c). Per (b) e (c) serve un file vero dell'autore: il formato va visto, non supposto.
7. **Modello informativo**. (a) Nessuna esportazione, ma dati pronti. (b) Esportazione IFC con volumi semplici ricavati da altezze e piani. (c) Anche lettura. **Raccomandata (a) ora e (b) come ultimo passo**, quando c'è un destinatario con cui provarla. (c) porta in lucido le tre dimensioni, che oggi sono fuori perimetro.
8. **Dati in DXF e DWG**. (a) Escono solo gli attributi dei blocchi; muri e porte restano linee e l'avviso lo dice. (b) Anche i dati di muri e porte, nascosti nel file, per rileggerli in lucido. (c) Ogni porta e ogni finestra esce come blocco con attributi. **Raccomandata (a)**: l'originale con i dati è il file di lucido. Con (c) chi riceve il DWG vede blocchi al posto di linee sciolte.

## G. Formati di scambio e prezzari

| Argomento | Certo | Da verificare |
|---|---|---|
| IFC | è una norma ISO (16739), aperta; ha muro, porta, finestra, vano, piano; distingue tipo e singolo pezzo; ha strati di materiale, gruppi di proprietà, riferimenti a classificazioni; ogni elemento ha un identificativo universale di 22 caratteri. La forma della sezione C vi si può tradurre senza aggiungere dati, salvo i volumi | quale edizione chiedono i destinatari; quali proprietà minime; se i loro programmi accettano elementi senza volume |
| DXF e DWG | hanno attributi dei blocchi (ATTDEF, ATTRIB) e dati aggiuntivi per applicazione, attaccati agli oggetti | se LibreDWG li conserva nei due versi; come li mostra AutoCAD |
| Prezzari italiani | le Regioni pubblicano prezzari per le opere pubbliche, ognuna con i suoi codici e le sue regole di misura | in quali formati si scaricano, con quali condizioni d'uso, ogni quanto cambiano |
| SIX e altri formati di computo | nulla di certo | se è ancora usato, chi lo definisce, se il programma dell'autore lo legge |
| CSV | leggibile da ogni foglio di calcolo; con la virgola decimale il separatore è il punto e virgola | - |
| Norme UNI sul modello informativo | nulla di certo | quali valgono per gli incarichi dell'autore |

## H. Limiti dello studio

1. Le prove sono sul motore, senza pagina: non misurano l'uso. Cambiare 500 muri in un passo ha richiesto circa 23 ms, senza ridisegno.
2. Le regole di misura dei muri (C4) sono descritte, non provate su un computo vero: serve un caso dell'autore.
3. Solai, coperture, scale e strutture non sono oggetti di lucido: restano fuori da quantità e modello finché non lo diventano.
4. Se si accetta, vanno aggiornati contratti (B, C1, C2, C3, E1), `piano.md` (F, L, N, Q) e la deroga B24 di `progetto.md`, che oggi esclude il CSV.
