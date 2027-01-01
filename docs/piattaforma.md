# lucido - dal disegno al modello

Le idee e le decisioni per portare lucido da programma di disegno in due dimensioni a piattaforma di progetto: modello dell'edificio, viste che ne derivano, oggetti in tre dimensioni, quantità, costi, tempi. Chi apre una sessione su questi temi parte da qui.

Le voci **[deciso]** sono scelte dell'autore. Le voci [proposto] sono raccomandazioni: si possono cambiare, scrivendolo nell'handoff. Le voci [provato] sono state eseguite. Ciò che è già nell'app è segnato [fatto]: per ora i blocchi T, U, V e W.

## A. L'idea

1. **[deciso] Dal testo al progetto**: da una richiesta a parole, in prospettiva anche da uno schizzo, si ottengono modello, 3D e viste associate (piante, sezioni, prospetti), poi tavole, quantità, costi e tempi.
2. **[deciso] L'assistente non disegna**: scrive una descrizione breve dell'edificio. Un motore a regole fisse ne ricava tutto il resto: la stessa descrizione dà sempre lo stesso risultato.
3. **[deciso] Due livelli distinti**:
   - il *motore geometrico* trasforma la descrizione in disegni e modello, e tiene insieme le viste;
   - le *regole di progetto* (distanze, dimensioni, passaggi, criteri) controllano la descrizione e dicono che cosa correggere.
4. **[deciso] Un solo modello**: ogni pianta, sezione, prospetto, 3D, quantità e tavola specialistica è una vista dello stesso modello.
5. **[deciso] Si cresce dentro lucido** fino agli oggetti in 3D compresi. Poi si rivaluta se una parte diventa un'altra app.
6. **Ciclo**: richiesta, descrizione, controlli, correzioni, disegni e modello, ritocchi a mano in lucido.

## B. Accesso da una chat

1. **[deciso] Condizione**: un servizio in rete solo se è gratuito. Altrimenti una skill, o istruzioni da mettere nel contesto.
2. **[deciso] Si toglie dall'app la copia delle istruzioni** per un assistente esterno: comando `istruzioni` (IS), voce del menu File, pulsante nella finestra di `elenco`. Resta l'importazione di un elenco di comandi (EC) [proposto], che serve a inserire una parte in un disegno aperto.
3. **Strada scelta [provato]: una skill leggera che scarica il motore**. Contiene solo le istruzioni per prendere la versione pubblicata di lucido da GitHub e usarla. Motore, libreria, regole e istruzioni d'uso restano nella repo.
4. **[deciso] Allineamento obbligatorio**: ogni modifica di lucido deve valere anche nella skill. Con il punto 3 è automatico: la skill usa sempre il ramo main. Non si ricarica, se non cambia il suo unico file.
5. **[deciso] Scaricabile da lucido**: la build prepara il pacchetto della skill e l'app lo offre dalle Impostazioni.
6. **Che cosa restituisce**: DWG, file `.lucido` da aprire nell'app, anteprima; IFC [fatto]; il 3D è nell'app.
7. **Istruzioni a pezzi [proposto]**: l'elenco intero dei comandi è di 88.552 caratteri. La skill legge un indice breve e poi solo i comandi e le voci di libreria che servono.
8. **Nomi**: una prova vieta di nominare il servizio della chat fuori dal modulo dell'assistente. I testi della skill lo evitano, o la prova ammette il loro file, dicendolo.
9. **Controllo automatico [proposto]**: le prove girano su GitHub a ogni richiesta di unione, e con gli errori non si unisce. [fatto]: `.github/workflows/prove.yml`. Il blocco dell'unione lo attiva l'autore nelle impostazioni della repo.

### Che cosa è provato e che cosa no

| Punto | Esito |
|---|---|
| il motore gira senza browser e scrive un DWG | [provato] con node, caricando i file come fa `prove/carica.mjs` e il convertitore come in `prove/formati.test.mjs` |
| scaricare la repo e generare un DWG | [provato]: 1,42 secondi per scaricare (30 MB), 1,06 per generare; il file è identico a quello fatto dalla cartella di lavoro |
| la rete dell'ambiente della chat ammette GitHub | scritto nella documentazione del servizio: `github.com` è fra i domini approvati, la rete è accesa in partenza nei piani personali, su web, computer e telefono |
| node e git presenti nell'ambiente della chat, con quella rete | [provato] dall'autore il 01/01/2027: node 22.24.0, repo scaricata, `prove/formati.test.mjs` con 16 prove passate, 0 fallite, 1 saltata (i DWG veri di altri programmi), DWG compreso |

### Strade scartate o di riserva

1. **Servizio su Cloudflare**: le misure ci stanno (14 MB su 64), ma il piano gratuito concede 10 ms di calcolo per richiesta e il solo DWG di prova ne chiede circa 120. Il piano a pagamento parte da 5,00 $ al mese. I Durable Objects sono anche nel piano gratuito e la loro pagina indica 30 secondi, ma rimanda ai limiti del piano: non è chiaro se valga gratis, e non è stato provato.
2. **Skill con il motore dentro**: riserva se la rete della chat non basta. Va ricaricata a ogni versione; dichiara la sua versione.
3. **Istruzioni nel contesto**: ultima riserva. Pesanti, e senza DWG: si torna a importare l'elenco nell'app.

## C. Il modello dell'edificio

1. **Che cosa c'è già**: altezza su muri, porte e finestre, davanzale, tipologie con strati, scale e rampe. I piani sono decisi (`piano.md`, sezione Q) ma non fatti.
2. **Che cosa mancava** [fatto, `moduli/modello.md`]: piani come raccolta del disegno, solai con fori, tetti piani e a falde, vano come oggetto, pilastri e travi con altezza.
3. **[deciso] Sezione, prospetto, IFC e 3D diventano motore di lucido**, in JavaScript, usati allo stesso modo dall'app e dalla skill.
4. **Identità**: ogni elemento nasce con un codice stabile e una tipologia. Computo, costi, tempi e fasi usano quel legame. Un solo identificativo per lo scambio, calcolato (`modello-dati.md`, C3).
5. **Descrizione dell'edificio**: un JSON breve, in metri, che l'assistente scrive e chiunque può leggere. Forma usata nella prova, da rivedere nei contratti prima del codice:

```json
{
  "nome": "Casa di prova", "esterno": 0.35, "interno": 0.10, "solaio": 0.30, "parapetto": 0.50, "ingombro": [10, 8],
  "piani": [
    { "nome": "Piano terra", "quota": 0, "altezza": 2.70,
      "interni": [[[6, 0], [6, 8]], [[6, 3], [10, 3]]],
      "aperture": [
        { "muro": "sud", "a": 2.9, "larghezza": 2.4, "altezza": 2.2, "tipo": "portafinestra" },
        { "muro": 0, "a": 1.0, "larghezza": 0.8, "altezza": 2.1, "tipo": "porta", "lato": [7, 1.4] } ],
      "vani": { "Soggiorno": [3, 4], "Studio": [8, 1.5] } } ],
  "scala": { "x": 6.45, "y": 3.05, "rampa": 1.10, "pedata": 0.27, "alzate": 18, "pianerottolo": 1.10, "pozzo": 0.10 },
  "sezione": { "y": 3.7 }
}
```

### La prova fatta

1. [provato] Da una descrizione di 3,07 KB: due piante arredate e quotate, una sezione, un prospetto, DWG, IFC4 e vista 3D di una casa a due piani.
2. [provato] Le superfici degli 11 vani coincidono fra lucido e IFC (143,28 m² utili). Spostato un muro e allargata una finestra, DWG e IFC si rifanno in 1,55 secondi. L'IFC passa il controllo di schema.
3. **Chi ha fatto che cosa**: lucido ha fatto muri, porte, finestre, scala, arredi, quote, vani e DWG, tutto da un elenco di comandi. Sezione, prospetto, IFC e 3D venivano da script esterni, da riscrivere.
4. **Metodo delle viste**: l'edificio scomposto in solidi; ciò che il piano di taglio attraversa si unisce e si campisce; il resto si ordina per distanza, e di ognuno si tiene la parte non coperta da ciò che sta davanti. Con solidi inclinati serve il metodo generale.
5. **Limiti visti**: solo muri ortogonali e tetto piano; gli IFC e i DWG non sono stati aperti in programmi di altri; nessuna prova da uno schizzo; un divano copriva in parte una porta, perché le regole di progetto non c'erano.

## D. Vista 3D nell'app

Fatta come scritto qui [fatto]: `moduli/viste.md`.

1. **[deciso] three.js**, come eccezione a "nessuna libreria": sta in `lib/` con licenza e provenienza, non arriva dalla rete di altri, si carica al primo uso, come LibreDWG e il lettore di PDF. Da scrivere nei contratti, H7.
2. **[deciso] Lo spazio modello è anche in 3D**, con un **cubo di navigazione** che dice da che parte si guarda. Un clic su una faccia porta a quella vista, trascinandolo si ruota [proposto]; facce in italiano (Alto, Basso, Fronte, Retro, Sinistra, Destra) e nord del disegno.
3. **La pianta resta la vista dall'alto di oggi** [proposto], sulla tela che c'è già: veloce e precisa. Uscendo dall'alto si passa alla vista 3D dello stesso disegno.
4. **Primo passo [proposto]**: in 3D si guarda, si sceglie un oggetto e se ne cambiano le proprietà; si disegna in pianta. Disegnare in 3D viene dopo.
5. Su tablet e telefono, dove oggi si guarda e si annota, per ora si guarda, si gira e si sceglie.

## E. Libreria in tre dimensioni

1. **[deciso] Una sola forma 3D per oggetto**, da cui si ricavano prospetto, fianco e sezione. Niente viste disegnate a mano una per una.
2. **[deciso] Tutti gli oggetti fisici**: 484 voci su 1407, in 145 famiglie. Le altre sono soprattutto simboli, nodi, stratigrafie e ambienti composti. Conviene una forma regolabile per famiglia.
3. **[deciso] Poche linee, a ogni livello di dettaglio**: contorno e poche linee caratteristiche. Il dettaglio rende più precisa la forma, non più fitto il disegno. Una prova controlla il massimo di linee per oggetto e la distanza minima sulla carta [proposto].
4. **Pianta**: resta il simbolo convenzionale di oggi. Una prova controlla che il suo ingombro coincida con quello della forma 3D.
5. **Tre livelli [proposto]**: volume, forma riconoscibile, dettaglio, legati alle scale già in uso.
6. **Altezze**: oggi ogni voce ha due misure. Si aggiungono altezza e, per ciò che è appeso, quota da terra. **[deciso]** Si cercano in autonomia, nell'ordine: le 64 voci già viste di fronte, di fianco o in sezione; le 30 regole che danno altezze; i due manuali; misure tipiche. Ogni altezza dice la sua provenienza, e se è tipica lo dichiara.
7. **Casi particolari**: stalli, campi sportivi e spazi di manovra restano piani; l'altezza di un albero è regolabile.
8. **[deciso] Materiali predefiniti** su tutta la libreria. Le 147 texture di oggi sono tratteggi da disegno tecnico: per il 3D servono anche colore e finitura. Le immagini di materiali veri vengono con il render.

| Categoria | Voci | Categoria | Voci |
|---|---|---|---|
| sanitari | 23 | sport | 47 |
| cucina | 27 | pubblici | 45 |
| arredi | 66 | urbano | 33 |
| verde | 22 | esterni | 33 |
| mezzi | 68 | scale | 32 |
| persone | 18 | accessibilità | 23 |
| serramenti | 47 | **totale** | **484** |

Si comincia da sanitari, cucina e arredi (116 voci): servono anche al design di interni, che è un uso previsto **[deciso]**.

## F. Regole di progetto

1. **[deciso] Solo buone prassi**, dai testi già citati in libreria: Neufert e Allen. Niente regolamenti, leggi o preferenze personali.
2. **Da testi a controlli**: le 448 regole di oggi si leggono soltanto. Vanno divise in controlli automatici, misure predefinite e consigli da leggere. Circa 311 hanno una misura semplice da interpretare, 234 sono segnate da verificare.
3. **Tre esiti [proposto]**: errore (porta bloccata), avviso (passaggio stretto), consiglio (disposizione migliorabile). Un esito dice quale regola, dove e quanto manca.
4. **Banco di prova [proposto]**: i 195 ambienti tipo, 192 dei quali citano Neufert. Se una regola boccia un buon esempio, prima si sospetta della regola.
5. **I manuali** sono nell'archivio in rete dell'autore e si trovano per titolo ("Neufert Architects Data", "Architectural Detailing"). **Non entrano nella repo**, che è pubblica: se ne prendono misure e criteri, con parole e disegni propri, citando la pagina, come già si fa.
6. Le regole evitano gli errori che conoscono; non garantiscono un buon progetto. Chi firma decide.

## G. Quantità, costi, tempi, cantiere

1. **[deciso] Ogni elemento inserito porta**: quantità (computo), costo di fornitura e di posa (stima), durata indicativa dell'approvvigionamento, durata della posa da una resa.
2. **Esempio**: 120,00 m² a 10,00 m²/h sono 12,00 ore, cioè 1,50 giornate da 8,00 ore.
3. **Dove stanno [proposto]**: sulla tipologia o sul materiale, non sul pezzo. Un muro dà più lavorazioni (blocchi, intonaco, pittura), ricavate dai suoi strati.
4. **[deciso] Le fasi vengono dal Gantt**. Oltre alle durate servono l'ordine fra le lavorazioni e il numero di squadre: una sequenza tipo, modificabile [proposto].
5. **Prezzi e rese non si inventano**: voci proprie dell'autore, poi prezzari (`piano.md`, sezione Q). Le rese tipiche si segnano come indicative.
6. **[deciso] Simulazione del cantiere in 3D** nelle sue fasi: il modello alla data scelta. Servono scavi, ponteggi, gru, recinzioni, aree di stoccaggio. All'inizio è una simulazione visiva; le verifiche di sicurezza e portata si studiano dopo **[deciso]**.
7. `piano.md`, sezione Q, lascia prezzari e commesse fuori da lucido: la scelta si rivede con il punto A5.

## H. Render

1. **[deciso] Non adesso**: prima forme, viste e materiali predefiniti. Materiali veri e luci vengono dopo.
2. **Render dal modello**: fedele e ripetibile, è il riferimento.
3. **[deciso] Da valutare un servizio che genera immagini**, a cui dare tutte le informazioni perché non inventi: render semplice, distanze, mappa degli oggetti, elenco dei materiali. Riduce le invenzioni, non le esclude: i contorni si confrontano con il modello [proposto]. Va bene per l'atmosfera, non per le misure. È a pagamento e manda dati fuori: facoltativo, come l'assistente.

## I. Strutture e impianti

1. **[deciso] Piante specialistiche** ricavate dallo stesso modello, dopo l'edificio completo.
2. **Di massima**: griglia di pilastri e travi; punti luce, prese, sanitari, percorsi indicativi.
3. **Fuori**: calcolo strutturale, dimensionamento degli impianti, conformità. Restano al progettista.

## L. Interfaccia

1. **[deciso] Più icone**, anche nei menu. [fatto]: ogni comando, ogni voce di menu e ogni voce del clic destro ne ha una, disegnata come le altre (`src/52-icone.js`), e `prove/icone-schermo.test.mjs` impedisce di aggiungerne senza, o di metterne due uguali nello stesso menu.
2. **Difetto trovato** [fatto]: con un menu aperto, la scheda del suggerimento di una voce della barra dei menu si apre sotto il pulsante e copre le prime voci. Riprodotto a 1440 x 900: clic su Strumenti, piccolo movimento del mouse sulla barra, attesa. Con un menu aperto ora hanno la scheda solo le sue voci, di lato (`suggLibero`, `src/66-suggerimenti.js`).

3. **Strumenti dell'assistente a richiesta [proposto]**: oggi ogni richiesta porta tutti i 127 comandi, 127.705 caratteri, e ogni comando nuovo allunga l'elenco. Accorciare i testi non basta più.
   - **Come**: il servizio ammette strumenti dichiarati ma non caricati (`defer_loading: true`): il modello li riceve solo quando una ricerca li nomina. Restano sempre presenti lettura e comandi di base: 31 strumenti, 30.572 caratteri, il 23,94% di oggi. L'insieme esatto si sceglie scrivendo il codice.
   - **Ricerca nostra, non del servizio**: uno strumento `cerca_strumenti` che usa nomi, sigle, alias e guida del registro, in italiano, e risponde con blocchi `tool_reference`. Si prova senza rete. Le istruzioni elencano i gruppi, così il modello sa che cosa può cercare.
   - **Attenzione**: le descrizioni accorciate con "Come in ..." (`assLeggeri`) rimandano a strumenti che potrebbero non essere caricati. Per quelli a richiesta i testi tornano interi: non pesano finché non servono. Uno strumento a richiesta non può avere `cache_control`.
   - **Il limite cambia**: la prova non misura più l'elenco intero ma la parte sempre caricata, sotto 32.000 caratteri. I comandi possono crescere senza toccarla.
   - **Da provare con la chiave vera**: che il modello cerchi quando serve, e quanto costa una conversazione prima e dopo. Fonte: documentazione del servizio, "Tool search tool".

## M. Blocchi di lavoro

**[deciso] La prossima sessione fa i blocchi da T a Y**, oggetti in 3D compresi. Dal settimo in poi (Z, N, N2, Z2) è tutto da studiare: nessun codice finché l'autore non lo chiede.

Un blocco è una sessione, come in `piano.md`. L'ordine è **[deciso]**, tranne il blocco U, aggiunto dopo [proposto].

| Ordine | Blocco | Contenuto | Dipende da |
|---|---|---|---|
| 1 | T [fatto] | skill che scarica il motore, pacchetto dalle Impostazioni, via IS, prove automatiche su GitHub | prova nella chat vera |
| 2 | U [fatto] | icone per tutte le voci, difetto della scheda sui menu | - |
| 3 | V [fatto] | modello dell'edificio: piani, solai, tetti, vani; descrizione nei contratti | - |
| 4 | W [fatto] | sezioni, prospetti, IFC; vista 3D con three.js e cubo di navigazione | V |
| 5 | X | prima gli strumenti dell'assistente a richiesta (L3), poi regole come controlli, provate sugli ambienti tipo | V, `consegna-manuali.md` |
| 6 | Y | oggetti in 3D: prima sanitari, cucina e arredi, poi tutte le altre categorie | W |
| 7 | Z | strutture e impianti di massima | W, X |
| 8 | N | computo e costi | V, Y |
| 9 | N2 | Gantt, fasi, cantiere in 3D | N |
| 10 | Z2 | render | Y |

Prima del codice di T, V e W si aggiornano i contratti (B, H6, H7, M) e le scelte di `progetto.md`.

## N. Punti aperti

1. **Skill vera in una chat nuova**: la skill c'è (`moduli/skill.md`); la prova in una chat la fa l'autore.
2. **Verifica fuori da lucido**: aprire in AutoCAD un DWG e in un programma BIM un IFC. I DWG veri di altri programmi si provano con `DWG_ESEMPI`. Quali programmi usa l'autore è da sapere.
3. **3D su tablet e telefono**: per ora si guarda, si gira e si sceglie (D5). Altro è da decidere.
4. **Prezzi e rese**: da quale elenco dell'autore si parte (G5).
