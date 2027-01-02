# lucido - modulo 6: oggetti edili e libreria edilizia

Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti e punti aperti.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/17-libreria.css` | stile del pannello Libreria |
| `src/37-edilizia-curve.js` | muri curvi: misure lungo l'arco, incontri, vani, maniglie (anche di aperture in un muro curvo e pilastri) |
| `src/37-edilizia-ante.js` | come si disegnano ante, portefinestre e pilastri a ogni scala; tipo `pilastro`; `edilNome` |
| `src/67-edilizia-pilastri.js` | comandi `portafinestra` e `pilastro` |
| `src/37-edilizia.js` | tipi `muro`, `porta`, `finestra`, con il loro disegno a ogni scala; geometria dei muri (angoli, incontri a T, vani); vani chiusi (`edilVani`); aperture che seguono il muro (`edilSegui`) |
| `src/37-libreria-segni.js` | **la tabella dei segni**, sole definizioni: segni puntuali, tipi di linea, motivi, linee, superfici, lucidi. Sono segni propri dell'app: per usare quelli di una legenda ufficiale si cambiano queste righe |
| `src/37-libreria-interni.js`, `src/37-libreria-urbana.js` | il catalogo di partenza: 182 blocchi, in 40 famiglie circa. Gli altri sono nella sezione G |
| `src/37-libreria.js` | forma delle voci, livelli di scala, `libBlocco`, `libOggettiPerScala`, ricerca; il tipo `inserimento` registrato di nuovo |
| `src/37-libreria-tracciati.js` | tipi `tracciato` e `puntoquotato`; `tratteggio` registrato di nuovo con i motivi e le superfici |
| `src/37-libreria-unione.js`, `src/67-libreria-voce.js` | libreria personale su più dispositivi: storia dei blocchi, unione, copia di sicurezza; la voce per Dropbox |
| `src/37-libreria-personale.js` | libreria personale (dispositivo e file), varianti, lucidi creati quando servono, blocchi da aggiornare |
| `src/47-aiuto-libreria.js` | voci di aiuto `libreria` ed `edilizia` |
| `src/67-edilizia-comandi.js`, `src/67-libreria-comandi.js` | comandi, provati con node |
| `src/67-libreria-pannello.js`, `src/67-libreria-scheda.js` | pannello Libreria, menu, icone; miniature, riquadri, scheda della voce scelta, preferiti e recenti |
| `prove/libreria*.test.mjs` | `libreria`, `-dati`, `-comandi`, `-formati`, `-finestre`, `-aperture`, `-voce` senza browser; `-schermo`, `-aperture-schermo`, `-voce-schermo` nel browser |

## B. Comandi

| Comando | Sigla | Gruppo | Che cosa fa |
|---|---|---|---|
| `muro` | MU | edilizia | muri in fila, con spessore e filo; opzioni Arco (tratto curvo; in un colpo `passa`), Spessore, Filo, Perimetrale, Tramezzo, Chiudi, Indietro |
| `porta` | PO | edilizia | porta in un muro: un clic per il cardine, un clic dalla parte in cui apre; `anta`: battente, doppia, scorrevole, scomparsa |
| `portafinestra` | PF | edilizia | portafinestra: a due ante, a un'anta o scorrevole |
| `pilastro` | PIL | edilizia | pilastro rettangolare o circolare |
| `finestra` | FIN | edilizia | finestra in un muro, centrata sul punto |
| `aprimuro` | AM | edilizia | vano senza serramento |
| `etichettavani` | EV | edilizia | mette un oggetto `vano` in ogni locale, con nome (2 mm sulla carta) e superficie viva (1,60 mm); rinomina un vano |
| `vani` | VA | interroga | sola lettura: vani chiusi dai muri, con nome, superficie netta, perimetro, dimensioni, contorno, centro, pareti con il lato |
| `inserisci` | I | blocchi | inserisce un blocco, della libreria o del disegno; anche in un vano, contro una parete |
| `libreria` | LIB | blocchi | sola lettura: l'elenco dei blocchi, leggibile da una macchina |
| `blocco` | B | blocchi | salva la selezione come blocco del disegno |
| `scaladisegno` | SD | blocchi | cambia la scala del disegno (1:50, 50) |
| `sostituisciblocco` | SB | blocchi | un altro blocco, o la variante accanto, al posto di quelli inseriti; restano punto, angolo, fattore, specchio |
| `aggiornablocchi` | AB | blocchi | rifà i blocchi del disegno di cui la libreria ha un'edizione più nuova |
| `libreriapersonale` | LP | blocchi | elenco, salva, togli, esporta, importa; sola lettura per il disegno. L'assistente può solo elencare ed esportare |
| `tracciato` | TT | esterni | siepe, recinzione, muro di cinta, strada, marciapiede, pista ciclabile, strisce, sentiero, ferrovia, corso d'acqua, curva di livello, scarpata, confini, linea elettrica |
| `superficie` | SUP | esterni | prato, aiuola, bosco, coltivo, acqua, ghiaia, sabbia, autobloccanti, lastre, edificio, isolato |
| `puntoquotato` | PQ | esterni | crocetta con la quota |

1. La sigla della finestra è FIN e non FI, per lasciare FI a un eventuale filtro di selezione.
2. Alias: `WALL`, `DOOR`, `WINDOW`, `VANO`, `STANZE`, `ROOMS`, `INSERT`, `LIBRARY`, `BLOCK`. Se all'unione dei rami una parola è già di un altro comando la registrazione fallisce dicendolo: basta togliere l'alias.
3. Per l'assistente: `interroga_vani` dà ciò che serve per richieste come "dividi la camera 2 con un tramezzo a 2,80 m dalla parete est" (la parete est ha `da`, `a` e `muro`; poi `edilizia_muro`). `blocchi_inserisci` con `vano` e, se serve, `parete` mette un blocco in un vano senza calcolare coordinate. `blocchi_libreria` elenca i nomi.

## C. Che cosa devono sapere gli altri moduli

1. **Primitive piene senza contorno**. Il muro si scompone in quadrilateri con `riempi: 'campitura'` e `tipoLinea: 'nessuna'`, più i bordi come linee a parte. `'nessuna'` vuol dire: solo campitura, niente tratto. Sulla tela lo fa una voce aggiunta a `TRATTI` da `67-libreria-pannello.js`. Chi rende le primitive per conto suo (stampa, DXF) deve saltare il tratto di queste primitive, altrimenti agli angoli e nei muri con aperture compaiono linee in più.
2. **Inserimento registrato di nuovo**. `37-libreria.js` registra di nuovo il tipo `inserimento` del nucleo per il livello di scala e per `specchio` (facoltativo; `true`: ribaltato da destra a sinistra prima della rotazione). In DXF e DWG lo specchio è una scala X negativa, in scrittura e in lettura.
3. **Blocchi nel documento** (contratti, C1.6): `oggetti` è il livello 1:100, `dettagli` ha le altre scale (20, 50, 200, 500, 1000, 2000, 5000), solo dove il disegno cambia. `finoA: { misura, segno }`: fino a 1:misura il blocco ha la sua misura vera, fino a 1:segno è un segno con misura fissa sulla carta, oltre non si disegna. Un blocco senza `finoA` si disegna sempre. `famiglia` e `variante` legano le misure di uno stesso oggetto. `descrizione` e `categoria` ci sono sempre, in parole leggibili.
4. **Scala**. Chi disegna un blocco usa `libOggettiPerScala(blocco, scala)`, mai `blocco.oggetti`. Porte, finestre, muri, tracciati, superfici e punti quotati leggono `doc.scala` dal documento che ricevono: una finestra di tavola passa un documento con la sua scala. Le funzioni sotto hanno la scala come argomento: `edilPortaPrimitive(o, doc, scala)`, `libTracciatoPrimitive(o, scala)`, `libTratteggioPerScala(o, scala)`. Una cache delle primitive deve dipendere anche dalla scala.
5. **Porta**. Oltre ai campi del contratto ha `anta` (`battente`, `doppia`, `scorrevole`, `scomparsa`, `nessuna`): con `nessuna` è il vano di APRIMURO. Per `scorrevole` e `scomparsa` l'anta aperta sta oltre `pos`; `scomparsa` chiede muro pieno in quel tratto quando la porta nasce. `vetrata: true` è una portafinestra. Il nome giusto lo dà `edilNome(o)`. `mano: 'sx'` vuol dire che dal cardine il vano prosegue nella direzione `angolo`, `'dx'` nella direzione opposta. `pos` sta sulla mezzeria del muro.
6. **Aperture che seguono il muro**. `edilSegui(registro, di)` ascolta i passi: se un passo cambia `da`, `a` o `spessore` di un muro e non tocca le sue aperture, aggiunge allo stesso passo le operazioni che le spostano (un solo Annulla). Un comando che sposta insieme muro e aperture non viene corretto una seconda volta. La pagina lo collega a ogni disegno aperto; le proposte aperte su quel registro sono seguite da sole. Chi crea un registro fuori dalla pagina lo chiama a mano.
7. **Aiuti di geometria riusabili**: `edilQuadro(doc)` (muri con facce, capi e vani), `edilMuroVicino`, `edilAggancioMuro` (faccia di muro più vicina, con l'angolo per appoggiarci un blocco), `edilAttacco` (a quale parete è appoggiato un pezzo), `edilLungoParete` (la matrice che sposta uno o più pezzi restando contro un muro), `edilVani`, `edilVanoDi`.

8. **Legende**: un `tratteggio` con `superficie` e un `tracciato` hanno il loro nome in `LIB_SUPERFICI[id].titolo` e `LIB_LINEE[id].titolo`, con la categoria accanto.
9. **Porte, finestre e muri per scala**: 1:20 telaio, coprifili, cerniera, maniglia, vetro doppio; 1:50 e 1:100 come prima; 1:200 l'anta aperta a 45 gradi senza arco e una linea per la finestra; da 1:500 il muro è una fascia piena senza vani e le aperture non si disegnano. Due ante: due battenti da mezza luce. Scorrevole: anta lungo la faccia del muro, posizione chiusa tratteggiata. Scomparsa: anta nel vano, tasca tratteggiata nel muro fino a 1:100. Vetrata: le due facce del muro e il vetro nelle ante. Pilastro: campitura e contorno, pieno da 1:200.
10. **Lucidi**: `libSulLucido(ctx, scelto, consigliato)` crea il lucido consigliato se è uno di `LIB_LUCIDI` e manca, nello stesso passo.
11. **Libreria personale su più dispositivi**. Il valore è uno solo, nel deposito, nella copia di sicurezza (campo facoltativo `libreria`) e su Dropbox (`voci/libreria.json`): `{ versione, blocchi, storia }`. La storia ricorda per ogni blocco le versioni superate o tolte (le ultime 40; un'eliminazione per 90 giorni), quindi l'unione non guarda gli orologi: chi ha una versione superata prende la nuova, chi l'ha tolta la toglie anche altrove, e se un blocco è cambiato da due parti restano tutti e due, il secondo con la data nel nome (`BAGNO (copia del 31-12-2026 10.42)`); i blocchi di chi l'ha cambiato puntano alla sua copia. Un blocco tolto ma usato da uno che resta, resta. Un blocco che questa versione non sa leggere si conserva e viaggia com'è. Chi cambia la libreria passa da `libPersonaliScrivi`, che tiene la storia e avvisa la sincronizzazione; quando cambia arriva `notizia('libreria-cambiata')`.
12. **Coordinate grandi**: le aree, il centro dei vani e gli archi per tre punti si contano da un punto vicino, non dall'origine. Provato a 1,5 e 4,9 milioni di metri.
13. **Muri curvi**. Chi misura un muro usa `edilPunto(m, lungo, fuori)`, `edilLungo(m, p)`, `edilDir(m, lungo)`, `edilAngoloIn`, mai `m.dir` e `m.n`, che in un muro curvo sono quelle della corda. `m.L` è la lunghezza dell'arco; `m.poligono` può avere molti punti. In un'apertura `larghezza` è quella vera, dritta, fra i due stipiti. `edilVani` dà una parete sola per ogni tratto curvo, con `curva: true`, `medio` e `angolo`; gli altri lati del `contorno` sono spezzati ogni 3 gradi, con l'area esatta.
14. **Altezza e davanzale** sono dati di tipo `verticale`: si leggono e si scrivono in Proprietà, nei comandi MU, PO, PF e FIN, e SCALA non li moltiplica. Se mancano non si presume nulla.
15. **Legende**: i pilastri stanno nella fonte `muri`; porte e finestre nella fonte `aperture`, a richiesta. Dove la scala non disegna le aperture la legenda non le elenca.

## D. Modifiche a file comuni

`30-archivio` e `70-impostazioni` (i blocchi personali nella copia di sicurezza), `22-documento` (versione 2, controllo dei blocchi, area della polilinea, `riga` dei testi), `23-transazioni` (`t.blocco.cambia`), `32-disegno` (archi e aree lontano dall'origine), `33-modifica` (ESPLODI alla scala che si vede), `35-dxf` (specchio, tipi di linea, motivi), `36-riferimenti` (porte unite), `45-aiuto-guida`, `60-comandi-base` (`descrizione` in LUCIDO), `62-disegno` (valori del motivo), `37-legende` e `67-legende-*` (voci della libreria, finestre).

In `prove/nucleo.test.mjs`: la prova delle descrizioni elencava per esteso i comandi di sola lettura e ammetteva solo lo zoom. Ora controlla che lo zoom ci sia. Senza questa modifica nessun modulo può aggiungere un comando di sola lettura.

## E. Limiti

1. Un muro curvo è un arco solo, senza ellissi o curve libere. Si unisce con angolo pulito a muri dritti e curvi; se continua un muro dritto di altro spessore fa uno scalino. In DXF e DWG escono archi e linee, come per gli altri muri, e non si rileggono come muri. Dove un muro curvo si stacca di fianco (tangente) da uno dritto la superficie del vano può sbagliare di uno o due decimetri quadrati; se un muro curvo sfiora un altro muro a metà del suo arco, anche di più: lì va controllata. Offset, raccordo e taglio non lavorano sui muri, né dritti né curvi. Angolo a quartabuono quando in un punto arrivano due muri; con tre o più muri nello stesso punto i corpi si sovrappongono e i bordi interni spariscono, senza quartabuono.
2. Un incontro a T si pulisce se il muro che arriva finisce sull'asse o sulla faccia dell'altro, o comunque dentro il suo spessore.
3. I muri dei lucidi nascosti contano ancora per angoli e incontri di quelli visibili.
4. Cancellato un muro, le sue aperture restano tratteggiate e la riga di comando lo dice: non vengono cancellate da sole.
5. Vani: un tramezzo che non chiude e un'isola di muri in mezzo al vano non vengono tolti dalla superficie netta; i pilastri sì. L'etichetta sta al centro del vano anche se lì c'è un pilastro: si sposta a mano. Due pilastri sovrapposti si tolgono due volte. Il nome è il primo testo trovato dentro il vano, esclusi quelli che finiscono con "m²". La superficie scritta da EV è un testo e non si aggiorna da sola.
6. Con SD i testi e le quote in millimetri di carta cambiano grandezza con la scala; quelli in metri restano come sono.
7. I segni di alberi, confini, strade e simili sono convenzioni di questa app, non di una norma o di una carta tecnica. Le misure di stalli, corsie, campi e arredi sono indicative e vanno verificate. I simboli elettrici seguono l'uso corrente dei disegni italiani, non sono una copia delle tavole di una norma.
8. I blocchi non hanno attributi: il segno di sezione e la quota altimetrica non portano lettera e numero, che si scrivono a parte.
9. **Lato da muro**: un blocco con `muro: true` sta contro il muro più vicino, a qualsiasi distanza, quando si inserisce, si sposta (`M`) o si trascina dal quadratino. Libero lo stacca, e da allora resta libero. Letti, divani, scrivanie (`EDIL_ANCHE_LIBERI`) e le categorie `urbano` ed `esterni` si appoggiano solo entro 0,50 m; più lontano sono liberi. Negli angoli, contro un tramezzo o un pilastro il pezzo, o la fila, si ferma a filo (`edilAFilo`); se non ci sta resta dov'è il cursore. Un punto scritto durante l'inserimento si appoggia entro 0,50 m; in Sposta e Maniglia vale com'è. Dagli argomenti serve `aggancia: true` (`inserisci`, `sposta`) o `modo: 'parete'` (`maniglia`).
9b. Il lato da muro non evita le porte, le finestre e gli altri pezzi, e su un muro curvo non si ferma agli angoli. I simboli degli impianti contano come un punto. Copia, incolla, serie e stira spostano come sempre.
10. `vani` e `libreria` non hanno `tocco: true`: da tablet e telefono si usano lo stesso, perché sono di sola lettura, ma non compariranno in una barra fatta dei soli comandi "tocco".

11. Un tracciato esce in DXF e DWG come linee e testi: riletto, non è più una siepe o una strada. Una superficie esce con il motivo e il passo della scala del disegno e si rilegge come tratteggio, senza `superficie`.
12. Se la scala è quella in cui una linea o una superficie non si disegna, l'oggetto c'è ma non si vede né si seleziona con un clic: lo dice il comando che lo crea.
13. Con contorni enormi e passi piccoli il motivo si allarga da solo, per non bloccare il disegno.
14. La libreria personale sta tutta in `localStorage` (`lucido-libreria`), che è piccolo: con molti blocchi grandi lo spazio finisce, e l'app lo dice. Preferiti e recenti non viaggiano.
15. Le strade non si raccordano fra loro: gli incroci si disegnano a mano.

## F. Punti aperti

1. Proprietà: `verso` della porta è un numero, 1 o -1.
2. Porte a due ante disuguali non ci sono; a libro, girevoli, a vento e a bilico ci sono come blocchi da posare, non come porte che aprono il muro.
3. Segni di una legenda ufficiale al posto di quelli propri: si cambia `37-libreria-segni.js`.
4. Pannello: colonna laterale larga 248 px, chiusa in partenza; se è aperta lo ricorda `D.imp.stati.libreria`, preferiti e recenti stanno in `D.imp.libreria`.

## G. Libreria arricchita (blocco R)

Il patto è in `contratti.md`, sezione M. Le voci del catalogo sono 1407, più 147 texture e 466 regole e misure.

| File | Contenuto |
|---|---|
| `src/37-libreria-fonti.js` | i testi citati, le viste, i generi, i filtri (`libFiltra`) |
| `src/37-libreria-materiali.js` | 56 materiali, con la loro campitura o la loro linea |
| `src/37-libreria-stratigrafie.js` | 124 stratigrafie pronte: muri, tramezzi, solai, coperture, contro terra, controsoffitti |
| `src/37-dettagli.js` | aiuti per disegnare in sezione: pezzi, teli, strati, pignatte, richiami, elenco degli strati |
| `src/37-libreria-nodi-terra.js`, `src/37-libreria-nodi-alti.js` | 69 nodi costruttivi, per 46 situazioni |
| `src/37-libreria-nodi-tetti.js` | 89 nodi: scavi e sostegni, umidità, recupero di solai, strutture di tetto, tetti verdi, serramenti, giardino, piscine, fuoco, interpiani |
| `src/37-libreria-nodi-unioni.js` | 65 nodi: scossaline, giunti e sigillature, tenuta all'aria, calore e suono, giunti di movimento, connessioni, finiture |
| `src/37-nodi.js`, `src/67-nodi-comandi.js` | nodi che seguono gli strati, comando NODO (NOD) |
| `src/37-libreria-tipo-ambienti.js` | 76 ambienti tipo, fatti di altri blocchi: con ESPLODI i pezzi restano sciolti |
| `src/37-libreria-tipo-edifici.js` | 132 voci: alloggi, case, piani con scala, alberghi, aule, ambulatori, spogliatoi, tetti e abbaini, sezioni stradali, incroci |
| `src/37-libreria-pubblica.js` | 203 blocchi: sport, scuola, cura, commercio, lavoro, mezzi, e voci che mancavano in serramenti, scale, arredi, cucina |
| `src/37-libreria-segni-impianti.js` | 201 segni: elettrico, scarichi, acqua, gas, aria, verde, riferimenti di disegno |
| `src/37-libreria-persone.js` | persone, accessibilità, serramenti, antincendio a misura vera, armadi, ristorante, biciclette, manovre, file di stalli, portoni |
| `src/37-libreria-simboli.js` | quote altimetriche, richiami, fori e nicchie, acqua e umidità, aperture di finestre e porte, luci, antincendio, travi di legno |
| `src/37-libreria-scale.js` | ascensori, montacarichi, scale mobili, fori e parapetti |
| `src/37-libreria-regole.js` | la tabella delle regole e misure |
| `src/37-texture-sezioni.js`, `src/37-texture-tessiture.js`, `src/37-texture-tessiture-oltre.js` | campiture dei materiali in sezione; tessiture di mattoni, pietra, pavimenti, manti e recinzioni, tratteggi per le pratiche |
| `src/37-tipologie.js`, `src/67-tipologie-comandi.js` | tipologie del disegno, strati dei muri, comando TIPOLOGIA (TP) |
| `src/37-scale.js`, `src/67-scale-comandi.js` | tipi `scala` e `rampa`, comandi SCALAGRADINI (GRA) e RAMPA (RAM) |
| `src/67-libreria-consulta.js` | comandi LIBRERIA (LIB), con i filtri, e REGOLE (REG) |

1. **Aggiungere una voce**: una riga nel file del suo genere, con `fonte`. Una stratigrafia nuova diventa da sola anche una sezione da inserire.
2. **Aggiungere un nodo**: `libNodo(nome, titolo, misure, ruoli, disegno, altro)`. Il disegno riceve gli strati già risolti: nessuno spessore di strato scritto a mano. In `altro`, `serve` dice che cosa deve avere la stratigrafia di ogni ruolo. Se il nome comincia con una parola nuova va messa in `LIB_PARTI_NODI`.
3. **Guardare ciò che si disegna**: le prove controllano misure, livelli e texture, non la bellezza. Ogni voce nuova va guardata a 1:5, 1:10, 1:20 e 1:50.
4. **`libDati` e `libBlocco`**: l'elenco, la ricerca e i filtri usano `libDati`, che non disegna. `libBlocco` disegna, la prima volta che serve.

### Limiti

1. **Nodi**: seguono le tipologie del disegno con il comando NODO o dalla scheda della voce; inseriti con INSERISCI restano com'erano. Accettano solo le stratigrafie che rispettano i loro criteri.
2. **Strati dei muri**: non nei muri curvi. Agli incontri a T gli strati si fermano alla faccia del muro che li riceve; negli angoli ogni strato gira con il suo, e fra due tipologie diverse le linee non si raccordano.
3. **Tipologie nel disegno**: muri, porte, finestre, pilastri (`abaco.md`). Solai e tetti ne hanno una quando un nodo le usa; come pezzi del disegno non ci sono.
4. **Spessori e misure**: molti sono indicativi e la nota lo dice. Accessibilità, scale, ascensori, antincendio, parcheggi, servizi nei luoghi di lavoro sono segnati da verificare: le fonti sono tedesche, inglesi e americane.
5. **Segni**: quelli antincendio e delle aperture sono propri, non di una norma.
6. **A 1:5** una parte dei nodi, con i richiami, non sta in un foglio A4; a 1:10 ci stanno tutti.
