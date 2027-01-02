# lucido - contratti di lavoro

Versione 0.1, aggiornato dopo l'unione dei sette moduli. Questo file è il patto fra i pezzi dell'app: chi scrive un modulo lo rispetta, chi ne usa un altro si fida di ciò che è scritto qui. Se un contratto non basta non lo si aggira: lo si cambia qui, prima del codice, e lo si dice nell'handoff.

Ogni cosa descritta qui esiste nel codice ed è coperta da una prova, salvo dove è scritto "previsto". I nomi fra accenti gravi sono nomi veri: si cercano nel sorgente.

## A. Regole per tutti

1. **Un solo script**. I file di `src/` sono script comuni che la build mette in fila per nome: tutto ciò che un file dichiara in testa è globale. Due file non dichiarano mai lo stesso nome (una prova lo controlla). Ogni modulo usa il suo prefisso (sezione B).
2. **File propri**. Ogni modulo lavora solo nei file del suo intervallo. Per aggiungere qualcosa a un pezzo altrui si usa un registro (sezioni C, D, G, H): si registra dal proprio file, non si modifica il file dell'altro. Se il registro che serve non c'è, si chiede qui.
3. **Nucleo senza pagina**. I file da 20 a 39 non toccano la pagina (`document`, `window`) mentre vengono letti, e le loro funzioni si provano con node. Lo stesso vale per i file di comandi (da 60 a 79) che dichiarano nelle prime righe "si provano con node": `prove/carica.mjs` li prende da soli.
4. **Il disegno si cambia solo con le transazioni** (sezione E). Mai scrivere dentro `doc.oggetti` a mano; mai modificare sul posto un oggetto del documento: un oggetto cambiato è un oggetto nuovo.
5. **Tutto ciò che cambia il disegno è un comando** (sezione D): anche il gesto di un pannello chiama `comandoEsegui`. Così tavolozza, riga di comando e assistente restano una cosa sola, con un solo registro di annulla e ripeti.
6. **Testi**: italiano, parole comuni, frasi brevi. Mai lineetta lunga né punto mediano: si usa " - ". Il nome dello studio sempre minuscolo e in grassetto. Nei testi dell'app chi aiuta si chiama solo "assistente"; nessun file nomina chi o che cosa ha scritto il codice. Nessuna chiave nel codice.
7. **Numeri**: a schermo virgola decimale e due decimali, senza punto delle migliaia: `misura(4.4)` dà `4,40`, `coppia(p)` dà `6,60; 2,60`, `gradi(45)`. In ingresso `leggiMisura` accetta virgola o punto e le unità `m`, `cm`, `mm`. Unità di disegno: metri. Angoli: gradi, antiorari dall'asse X.
8. **Colori**: nel codice e nello stile non si scrive mai un colore. Ogni colore è un ruolo dei due temi in `src/10-stile.css`; chi ne aggiunge uno lo aggiunge lì, in tutti e due i temi, e dichiara le sue coppie in `prove/contrasti.test.mjs`. Sulla tela i ruoli si leggono con `colore('--ruolo')` e gli inchiostri dei lucidi con `inchiostro(nome)`.
9. **Stile da pagina**: la regola di sicurezza della pagina non ammette l'attributo `style`. Con `el()` si usa `stile: { width: '200px' }`.
10. **Guidabile senza mouse**: ogni azione ha una via da tastiera o da riga di comando; i controlli sono `button`, `input`, `a` veri, con un nome accessibile; lo stato si legge a schermo (`#invito`, `#coordinate`, `#lavoro[data-comando][data-richiesta]`, `#disegno-esito`).
11. **Prove**: ogni modulo porta le sue, `prove/<modulo>.test.mjs` senza browser e `prove/<modulo>-schermo.test.mjs` con il browser. `node prove/tutte.mjs` deve restare verde. Aiuti: sezione L.
12. **Deroghe**: ogni scostamento da una regola di fabbrica si scrive in `docs/progetto.md`, con il motivo.

## B. Mappa dei file

La build ordina i file per nome. Il numero dice di chi è il file; un modulo può avere più file con lo stesso numero e un suffisso (`62-disegno-polilinea.js`, `62-disegno-arco.js`).

| Numeri | Di chi | Contenuto |
|---|---|---|
| 00, 10, 11 | fondazione | pagina, stile comune e temi, stile dell'area di lavoro |
| 12 - 19 (css) | un numero per modulo, vedi sotto | stile dei moduli |
| 20 - 31 | fondazione | nucleo: formati, geometria, documento, transazioni, selezione, comandi, coordinate, formati di file, vista, lavoro, archivio delle preferenze, magazzino dei disegni |
| 32 - 39 | motori dei moduli, vedi sotto | logica senza pagina |
| 40, 41 | fondazione | testi di aiuto comuni |
| 42 - 49 | testi di aiuto dei moduli, vedi sotto | `Object.assign(AIUTO, {...})` |
| 50 - 61 | fondazione | interfaccia comune, icone, registri, stato, area di disegno, riga di comando, pannelli, area di lavoro, comandi di base, elenco dei disegni |
| 62 - 69 | schermo e comandi dei moduli, vedi sotto | |
| 70, 71 | fondazione | Impostazioni, Guida di base, copia di sicurezza |
| 72, 73 | sincronizzazione, tablet e telefono | |
| 80, 90 | fondazione | aggiornamento, avvio |

Fuori da `src/`, cioè fuori dalla pagina, c'è il modulo **skill e motore da terminale** (blocco T, prefisso `mot`, prove `motore-terminale*`, documento `docs/moduli/skill.md`): `motore/` (il motore usato con node) e `skill/` (il file della skill e il pacchetto che la build ne fa). Il patto è in H8.

Gli intervalli dei moduli:

| Modulo | Stile | Motore | Aiuto | Schermo e comandi | Prefissi dei nomi | Prove |
|---|---|---|---|---|---|---|
| 1. disegno, modifica, agganci | 12 | 32, 33 | 42 | 62, 63 | `dis`, `mod`, `agg` | `disegno*` |
| 2. selezione a riquadri, filtro, proprietà modificabili | 13 | 34 | 43 | 64 | `filtro`, `prop`, `riq` | `selezione*` |
| 3. formati DXF e DWG, esportazioni, stampa | 14 | 35 | 44 | 65 | `dxf`, `dwg`, `esp`, `stampa` | `formati*` |
| 4. Guida, suggerimenti al passaggio, scorciatoie | 15 | - | 45 | 66 | `gd`, `sugg`, `scorc` | `guida*` |
| 5. assistente | 16 | 38 | 46 | 68 | `ass` | `assistente*` |
| 6. libreria edilizia | 17 | 37 | 47 | 67 | `edil`, `lib` | `libreria*` |
| 7. riferimenti e sottofondi (xref, immagini, PDF) | 18 | 36 | 48 | 69 | `rif`, `sotto` | `riferimenti*` |
| tablet e telefono (lettura e revisione, blocco I) | `19-revisione*` | - (tipo e comandi, `73-revisione-comandi.js`, si provano con node) | `49-aiuto-revisione*` | `73-revisione*` | `rev` | `revisione*` |
| sincronizzazione (Dropbox) | 19 | 39 | 49 | 72 | `sinc` | `sincronizza*` |

Dopo i primi sette moduli un numero può essere di più moduli: conta il nome che segue il numero. Un modulo nuovo usa solo i file con il suo nome.

| Modulo | Stile | Motore | Aiuto | Schermo e comandi | Prefissi dei nomi | Prove |
|---|---|---|---|---|---|---|
| disposizione dell'interfaccia e menu contestuale (piano, blocchi B e C) | `12-disposizione*` | - (il modello, `55-disposizione.js`, si prova con node) | `41-aiuto-disposizione*` | `55-disposizione*`, `55b` `55c` `55d-disposizione*`, `58-contesto*` | `disp`, `ctx` | `disposizione*` |
| tavole, finestre, cartigli (blocco D) | `14-tavole*` | `35-tavole*` | `44-aiuto-tavole*` | `65-tavole*` | `tav` | `tavole*` |
| elenco di comandi e oggetti della proposta (blocco E) | `16-elenco*` | `34-elenco*` | `46-aiuto-elenco*` | `64-elenco*` | `elc` | `elenco*` |
| legende (blocco Q) | `17-legende*` | `37-legende*` | `47-aiuto-legende*` | `67-legende*` | `leg` | `legende*` |
| tipologie, materiali, nodi, regole (blocco R) | `17-libreria` | `37-tipologie*`, `37-dettagli`, `37-libreria-*` (fonti, materiali, stratigrafie, nodi, ambienti, persone, simboli, scale, regole), `37-texture-sezioni` | `47-aiuto-libreria*` | `67-tipologie*`, `67-libreria-consulta` | `tpl`, `mtr`, `det`, `lib` | `tipologie*`, `libreria*` |
| scala e rampa come oggetti (blocco R) | - | `37-scale*` | - | `67-scale*` | `sca` | `scale*` |
| abaco (blocco Q) | `17-m-abaco` | `37-m-abaco` | `47-aiuto-abaco` | `67-m-abaco*` | `aba` | `abaco*` |
| nodi che seguono gli strati (blocco R) | - | `37-nodi` | `47-aiuto-nodi` | `67-nodi-comandi` | `nos` | `nodi` |
| modello dell'edificio: piani, solai, tetti, travi, vani, descrizione (blocco V) | `17-modello*` | `37-modello*` | `47-aiuto-modello*` | `67-modello*` | `mdl` | `modello*` |
| viste e tre dimensioni: solidi, sezioni, prospetti, assonometrie, IFC, vista 3D (blocco W) | `17-viste*` | `37-viste*` | `47-aiuto-viste*` | `67-viste*` | `vst` | `viste*` |
| oggetti in tre dimensioni (blocco Y) | - | `38-arredi*` (dopo le viste, prima dell'assistente) | - | - | `arr` | `arredi*` |
| regole come controlli sul modello (blocco X) | `17-controlli` | `37-controlli*` | `47-aiuto-controlli` | `67-controlli*` | `ctl` | `controlli*` |
| file corte di scelte (G9) | `13-file-corte` | - | - | `53-file-corte` | `fila` | `libreria-schermo`, `texture-schermo` |
| texture: menu, scala, editor (richiesta del 31/12/2026) | `17-texture*` | `37-texture*` | `47-aiuto-texture*` | `67-texture*` | `tex` | `texture*` |
| maniglie (blocco G) | `13-maniglie*` | `33-maniglie*` | `42-aiuto-maniglie*` | `63-maniglie*` | `man` | `maniglie*` |
| geometria e quote (blocco L, punti 1 e 2; stili di quota) | `17-quote` | `21-geometria-archi`, `32-disegno-*`, `33-modifica-archi`, `35-dxf-quote` | `42-aiuto-quote` | `63-disegno-quote*`, `63-disegno-stili*` | `dis`, `mod` | `disegno-*` |
| affidabilità e disegni grandi (blocco M) | `16-affidabilita*` | `22-indice*`, `22-caratteri*`, `31-attesa*`, `31-copia*` | `46-aiuto-affidabilita*` | `56-resa*`, `68-attesa*`, `69-sottofondi-clic*`, `70-copia*` | `ind`, `resa`, `car`, `attesa`, `cop`, `sclic` | `affidabilita*` |

Nomi già presi dal nucleo che cominciano come un prefisso: `guidaVoci`, `guidaDaParametri`, `guidaSubito`, `selezioneNuova`. Per questo i moduli 2 e 4 non usano `sel` e `guida`.

Documenti: `docs/moduli/<modulo>.md` è del modulo (`disegno`, `selezione`, `formati`, `guida`, `assistente`, `libreria`, `riferimenti`). `docs/contratti.md`, `docs/progetto.md`, `docs/handoff.md`, `LEGGIMI.md` e `CLAUDE.md` sono comuni: un modulo vi aggiunge righe nella sua parte, non riscrive quelle degli altri.

File comuni che un modulo può dover toccare, e come: `prove/contrasti.test.mjs` (solo aggiungere coppie), `src/00-pagina.html` (solo la riga della regola di sicurezza, per un indirizzo esterno: vedi H7), `versione.json` (solo chi chiude una versione).

`dropbox.json`, accanto a `versione.json`, è il solo punto in cui sta la chiave dell'app di Dropbox (`chiaveApp`, pubblica): la legge la build. Con la chiave vuota la sincronizzazione resta spenta (K4).

Le prove che attraversano più moduli stanno in `prove/insieme.test.mjs` e `prove/insieme-schermo.test.mjs`: sono comuni, come i documenti.

## C. Il documento

### C1. Forma

```js
doc = {
  formato: 'lucido', versione: 2,        // VERSIONE_DOC: sale quando cambia la forma o un elenco chiuso; un disegno di versione 1 è già valido
  id: 'dmy9g39akdwols',                  // non cambia mai
  nome: 'Palazzina B - Pianta piano primo',
  creato: 1798593430988, modificato: 1798593430990,   // millisecondi; modificato lo scrive il magazzino a ogni salvataggio
  unita: 'm', scala: 100,                // scala di riferimento del modello: 100 = 1:100 (penne e altezze dei testi sulla carta)
  lucidi: [ { id: 'l2', nome: 'MURI', colore: 'nero', tipoLinea: 'continua', penna: 0.5, visibile: true, bloccato: false } ],
  corrente: 'l2',                        // id del lucido su cui si disegna
  oggetti: [ { id: 'o17', tipo: 'linea', lucido: 'l2', da: [0, 0], a: [4.4, 0] } ],   // nell'ordine in cui si disegnano
  sottofondi: [],                        // C5
  blocchi: { 'PORTA-80': { nome: 'PORTA-80', base: [0, 0], oggetti: [...], descrizione: '', categoria: '' } },
  tavole: [ { id: 't31', nome: 'Tavola 1', formato: 'A3', orientamento: 'orizzontale', scala: 100, finestre: [...] } ],   // C6
  datiTavole: { committente: '...', logo: 'data:image/png;base64,...' },   // facoltativo: i dati comuni dei cartigli (C6)
  cartigli: [ { nome: 'Studio', posto: 'basso', alto: 36, colonne: [...] } ],   // facoltativo: i cartigli propri usati nel disegno (C6)
  texture: { 'PIASTRELLE-60X60': { nome, titolo, categoria, misura: 'vera', largo: 0.6, alto: 0.6, sfalso: 0, oggetti: [...] } },   // facoltativo: le texture usate (C1, 8)
  piani: [ { id: 'p50', codice: 'PT', titolo: 'Piano terra', quota: 0, altezza: 2.7, origine: [0, 0], zona: [-2, -2, 12, 10] } ],   // facoltativo: i piani dell'edificio (N)
  vista: { cx, cy, zoom },               // l'ultima vista: non è un passo di annulla, la scrive il salvataggio
  prossimo: 42                           // contatore degli id: va solo avanti, un id non si ripete mai nemmeno dopo un annulla
}
```

1. `docNuovo(nome)` crea un disegno con i lucidi di partenza (`LUCIDI_DI_PARTENZA`: 0, MURI, MURI-TRAMEZZI, APERTURE, QUOTE, ARREDI, IMPIANTI, TESTI, REVISIONE). `docControlla(dati)` completa e rifiuta; conserva i campi e i tipi che non conosce; lancia un errore con `piuNuovo: true` se il file è di una versione più nuova.
   Un lucido può avere anche `descrizione` (testo, facoltativo): il nome da mostrare per esteso, per esempio in una legenda. Lo scrive LUCIDO, con `descrizione`.
2. **Id**: oggetti `o<n>`, lucidi `l<n>`, tavole `t<n>`, sottofondi `s<n>`, tutti dallo stesso contatore `doc.prossimo`. Sono corti apposta: si scrivono nella riga di comando e l'assistente li usa nei suoi argomenti.
3. **Stile di un oggetto**: `colore`, `tipoLinea`, `penna` sono facoltativi sull'oggetto; se mancano o sono `null` vale il lucido. `oggettoStile(doc, o)` dà quelli che valgono.
4. **Inchiostri** (`INCHIOSTRI`): `nero grigio piombo rosso arancio giallo verde acqua azzurro blu magenta marrone`. Sono nomi, non valori: ogni tema ha il suo valore (`--ink-nome`). `nero` è l'inchiostro di base, chiaro sul tavolo scuro e scuro sul foglio chiaro. Un colore `#rrggbb` è ammesso solo come dato arrivato da un file: la tela lo usa com'è, salvo quando sul tavolo non si vedrebbe.
5. **Tipi di linea** (`TIPI_LINEA`): `continua tratteggiata puntinata tratto-punto`, più quelli di `LIB_TRATTI` (`37-libreria-segni.js`): `tratto-due-punti tratti-lunghi tratti-fitti`. **Penne** (`PENNE`): millimetri sulla carta.
6. **Blocchi**: gli oggetti dentro un blocco hanno la stessa forma degli altri, in coordinate proprie del blocco; `base` è il punto che finisce sulla posizione dell'inserimento. Campi facoltativi, del modulo 6 (`docs/moduli/libreria.md`, D):
   - `titolo`, `descrizione`, `categoria`: parole per chi legge; ogni blocco creato dall'app li ha. `categoria` è uno degli id di `LIB_CATEGORIE`, `disegno` per i blocchi di questo disegno.
   - `dettagli: { 20, 50, 200, 500, 1000, 2000, 5000 }`: gli oggetti agli altri livelli di scala; `oggetti` è il livello 1:100. Se un livello manca vale il primo meno dettagliato, poi il primo più dettagliato.
   - `finoA: { misura: 500, segno: 2000 }`: oltre 1:`misura` il blocco è un segno in millimetri di carta, oltre 1:`segno` non si disegna. Chi manca non ha soglie.
   - `famiglia: 'letto'`, `variante: { larghezza: 1.6 }`: per scegliere un'altra misura dello stesso oggetto. `origine: { libreria, nome, edizione }`: da dove viene.
   - Nomi riservati, da conservare se si incontrano: `tipologia`, `dati`, `materiale`, `altezza`, `davanzale`.
   Chi disegna o scrive un blocco prende gli oggetti con `libOggettiPerScala(blocco, scala)`, mai da `oggetti` da soli.
7. **Tavole**: la forma sta in C6, con finestre, cartiglio e dati. Le legge e le completa `tavControlla` (`35-tavole.js`), chiamata da `docControlla` e da `t.tavola`.
8. **Texture** (`37-texture.js`, `docs/moduli/texture.md`): `doc.texture`, un dizionario per nome, c'è solo se il disegno ne usa. Una definizione: `nome` (maiuscole, cifre, trattini), `titolo`, `descrizione`, `categoria` (id di `TEX_CATEGORIE`), `misura` (`vera`: il modulo è in metri; `carta`: in millimetri sulla carta), `largo`, `alto`, `sfalso` (di quanto ogni fila è spostata rispetto a quella sotto, nella stessa unità), `oggetti` (`linea`, `polilinea` anche con archi, `cerchio`, `arco`, `punto`, con la forma di C2 e senza `id` né `lucido`) oppure `righe` (famiglie come in `LIB_MOTIVI`, per ciò che arriva da un `.pat` o da un DXF), `modello` (facoltativo: `{ tipo, ...misure }`, da cui `oggetti` si rifà), `origine` come i blocchi. Si cambia con `texScrivi(ctx, dizionario)`, un'operazione su `doc`: si annulla come il resto. Una definizione che manca non è un errore: il tratteggio si vede a linee. `VERSIONE_DOC` resta 2: i campi sono tutti facoltativi, gli elenchi chiusi (`motivo`) non cambiano, e una versione 0.6 apre il disegno, conserva definizioni e campi e mostra al posto della texture il tratteggio a linee scritto in `motivo` e `passo`. Alzarla a 3 impedirebbe a una 0.6 di aprire anche i disegni senza texture, e ne cambierebbe il file. Limite: se una 0.6 sposta o specchia un tratteggio con una texture, il punto di partenza non lo segue.

### C2. Tipi di oggetto

Tutti hanno `id`, `tipo`, `lucido`. I primi sei sono registrati dal nucleo; gli altri hanno la forma fissata qui e li registra il modulo indicato, con `tipoOggetto` dal proprio file.

| Tipo | Campi | Chi lo registra |
|---|---|---|
| `linea` | `da`, `a` (punti) | nucleo |
| `polilinea` | `punti`, `chiusa` (falso), `archi` (facoltativo: i lati curvi, vedi sotto) | nucleo |
| `cerchio` | `centro`, `raggio` | nucleo |
| `arco` | `centro`, `raggio`, `da`, `a` (angoli; va da `da` ad `a` in senso antiorario) | nucleo |
| `testo` | `pos`, `testo`, `altezza` (0,20 m: altezza delle maiuscole nel disegno), `altezzaCarta` (facoltativa, vedi sotto), `riga` (facoltativa: di quante volte la sua altezza sta sotto `pos`, negativa sopra; il punto vero lo dà `testoPosto(o, doc)`), `angolo` (0), `all` (`sx`, `centro`, `dx`) | nucleo |
| `inserimento` | `blocco` (nome), `pos`, `angolo` (0), `scala` (1), `specchio` (facoltativo: `true` ribalta il blocco da destra a sinistra prima della rotazione) | nucleo; il modulo 6 lo registra di nuovo, con gli stessi campi, per lo specchio e per il livello di dettaglio dei blocchi della libreria |
| `quota` | `da`, `a` (i due punti misurati), `linea` (punto per cui passa la linea di quota), `modo` (`allineata`, `orizzontale`, `verticale`), `altezza` (del testo), `altezzaCarta` (facoltativa), `testo` (`''` = la misura calcolata), `stile` e `segue` (facoltativi, vedi sotto) | modulo 1 |
| `quota-angolare` | `vertice`, `da`, `a` (un punto su ognuno dei due lati), `linea` (un punto dell'arco: dice anche quale dei due angoli si misura), `altezza`, `altezzaCarta`, `testo`, `stile`, `segue` | modulo 1 |
| `quota-raggiale` | `centro`, `raggio`, `linea` (dove sta il testo), `diametro` (falso: raggio), `altezza`, `altezzaCarta`, `testo`, `stile`, `segue` | modulo 1 |
| `tratteggio` | `contorno` (punti, chiuso), `archi` (facoltativo), `isole` (facoltativo: `[{ punti, archi }]`, le zone vuote), `motivo` (`linee`, `incrociato`, `pieno`, più quelli di `LIB_MOTIVI`: `prato bosco acqua ghiaia sabbia mattoni solchi`), `passo`, `angolo`, `superficie` (facoltativo: id in `LIB_SUPERFICI`; allora motivo, passo e angolo li dà la scala, `libTratteggioPerScala(o, scala)`), `segue` (facoltativo, vedi sotto), `seme` (facoltativo: il punto del clic dentro l'area). Facoltativi, delle texture: `texture` (nome in `doc.texture`; allora motivo e passo valgono solo se la definizione manca), `fattore` (la scala della texture o della superficie), `carta` (`true` sulla carta, `false` misura vera; se manca, come la definizione), `partenza` (il punto da cui parte il disegno; se manca, l'origine), `specchiata`, `passoCarta` (millimetri: il passo di un motivo sulla carta, vince su `passo`), `fondo` (`tenue` o un inchiostro, sotto i tratti) | modulo 1; il modulo 6 e le texture lo registrano di nuovo |
| `tracciato` | `segno` (id in `LIB_LINEE`: siepe, strada, confine, ...), `punti`, `chiusa`, `larghezza` (facoltativo), `morbida`, `ribalta`, `quota` (facoltativo) | modulo 6 |
| `puntoquotato` | `pos`, `quota` | modulo 6 |
| `muro` | `da`, `a`, `spessore`, `filo` (`asse`, `sinistra`, `destra`); facoltativi `arco` (muro curvo: tangente di un quarto dell'angolo, positiva in senso antiorario da `da` ad `a`, come il "bulge" del DXF) e `altezza` | modulo 6 |
| `porta` | `pos` (il capo del vano da cui l'anta si muove: il cardine), `larghezza`, `angolo` (direzione del vano), `mano` (`sx`, `dx`), `verso` (1 o -1: da che parte apre), `anta` (`battente`, `doppia`, `scorrevole`, `scomparsa`, `nessuna`), `muro` (id o `null`); facoltativi `vetrata` (`true`: portafinestra) e `altezza` | modulo 6 |
| `finestra` | `pos`, `larghezza`, `angolo`, `spessore`, `muro` (id o `null`); facoltativi `altezza` e `davanzale` | modulo 6 |
| `pilastro` | `pos` (centro), `forma` (`rettangolare`, `circolare`), `larghezza` (il diametro, se circolare), `profondita`, `angolo`; facoltativo `altezza` | modulo 6 |
| `solaio` | `contorno` (punti, chiuso), `fori` (facoltativo, come le isole del tratteggio), `spessore` (0,30), `quota` (facoltativa: l'estradosso rispetto al suo piano, 0 se manca, anche negativa), `tipologia` (facoltativa) | modello |
| `tetto` | `contorno` (punti, chiuso, convesso: il filo esterno dei muri), `forma` (`piano`, `falde`), `spessore` (0,30), `sporto` (0: quanto esce dal contorno), `pendenza` (%, 30, solo a falde), `quota` (facoltativa: l'imposta rispetto al piano; se manca, l'altezza del piano), `parapetto` e `muretto` (facoltativi, solo piano: altezza e spessore del parapetto), `tipologia` (facoltativa). Fuori dai campi dichiarati: `timpani`, i numeri dei lati, da 0, dove la falda non c'è | modello |
| `trave` | `da`, `a` (l'asse), `larghezza` (0,30), `altezza` (0,30: della sezione), `quota` (facoltativa: la faccia di sopra rispetto al piano; se manca, l'altezza del piano) | modello |
| `vano` | `pos` (un punto dentro il vano), `nome`, `codice` e `uso` (facoltativi), `altezza` e `altezzaCarta` (del testo, come in `testo`). Contorno e superficie si leggono dai muri, e si aggiornano da soli | modello |
| `sezione` | `da`, `a` (la linea del piano di taglio), `verso` (`sinistra` o `destra` di da-a: da che parte si guarda), `nome` (A, B), `altezza` e `altezzaCarta` della lettera | viste |
| `vista` | `pos` (dove sta lo 0;0 dell'edificio a quota zero), `genere` (`prospetto`, `sezione`, `assonometria`), `direzione` (da che parte si guarda, in gradi: 90 verso nord, cioè il prospetto sud), `alzata` (assonometria: quanto si guarda dall'alto, in gradi), `sezione` (id della linea), `terra` (prospetto: la quota sotto cui non si vede nulla, 0 se manca), `titolo`, `quote` (vero o falso). Le linee si ricavano dal modello e si aggiornano da sole | viste |
| `paragrafo` | testo su più righe: `pos` (inizio della prima riga, sulla linea di base), `testo` (le righe separate da un a capo, `\n`), `altezza` (0,20), `altezzaCarta` (come nel testo), `interlinea` (1,60: quante altezze fra una riga e l'altra), `angolo` (0), `all` (`sx`, `centro`, `dx`) | maniglie |
| `direttrice` | nota con la freccia: `punti` (dalla punta verso la nota, almeno due), `testo` (una o più righe, sempre orizzontali), `altezza` (0,15), `altezzaCarta` (come nel testo), `punta` (`freccia`, `punto`, `nessuna`) | maniglie |
| `ellisse` | `centro`, `semiasse1`, `semiasse2`, `angolo` (direzione del primo semiasse, 0) | maniglie |
| `punto` | `pos`, `segno` (0,10: quanto è larga la croce con cui si vede) | maniglie |
| `retta` | retta di costruzione: `pos`, `angolo` (0). È senza fine: si disegna lunga quanto tutto il resto del disegno, più un margine | maniglie |
| `nuvola` | revisione, sul lucido REVISIONE: `punti` (il contorno, dal terzo in su; un punto solo è una nota su un punto), `nota` (testo, vuota), `numero` (testo, vuoto; i comandi danno il primo libero dopo il più alto), `stato` (`aperta`, `chiusa`), `data` (testo: il giorno, letto dall'orologio quando nasce), `autore` (testo, vuoto: solo se chi usa l'app lo scrive). Archi, bollo e testo sono in millimetri di carta | tablet e telefono |
| `legenda` | `pos` (angolo in alto a sinistra), `titolo`, `colonne` (1), `larghezza` (di una colonna), `testo` (altezza delle maiuscole), `campione` (larghezza della casella), tutte e tre in millimetri di carta; `conteggio`, `superficie`, `lunghezza`, `cornice` (booleani). Fuori dai campi dichiarati: `fonti` (nomi, nell'ordine dei gruppi), `simboli` (`blocco` o `categoria`), `da` (`{ lucidi, zona, tavola, finestra }`), `titoli`, `correzioni`, `ordine`, `aggiunte`. Le voci non si salvano: si leggono dal disegno (C7) | legende |
| `abaco` | `pos`, `titolo`, `ordina` (`codice`, `misura`), `totali`, `testo`, `figura`, `larghezza` (0: quanto serve), in millimetri di carta. Fuori dai campi dichiarati: `generi`, `colonne`, `da` (come la legenda), `correzioni`. Le righe non si salvano |

In DXF, DWG, SVG e stampa i tipi del modulo maniglie escono scomposti nelle loro primitive: ellisse in una polilinea chiusa, retta in una linea, punto in due linee, paragrafo in un testo per riga, direttrice in linee, punta piena e testi.

Un oggetto di un tipo non registrato resta nel documento, non si disegna e non si perde.

**Lati curvi** (polilinee e contorni): `archi`, un numero per ogni punto, quello del lato che va da quel punto al successivo (l'ultimo chiude la figura; se è aperta vale 0). 0 è un lato dritto; altrimenti è la tangente di un quarto dell'angolo dell'arco, positiva in senso antiorario, cioè il "bulge" del DXF: 1 mezzo giro, 0,4142 un quarto di giro, oltre 1 più di mezzo giro. Non cambia se la figura si sposta, si ruota o si scala; uno specchio ne inverte il segno. Se il campo manca i lati sono tutti dritti: i disegni di prima restano identici e `VERSIONE_DOC` non sale. Se non ha un numero per punto (l'ha cambiato chi non lo conosce) non vale, e i lati si vedono dritti. Non si legge mai da soli: `disGiro(o.punti, o.archi, o.chiusa)` dà il giro da percorrere, e con quello si lavora (C4).

**Chi segue** (tratteggi e quote): `segue`, un dizionario `{ nome del legame: [id] }`, dice da quali oggetti ne dipende un altro. A ogni passo che si chiude (`DOPO_PASSO`, E2) chi segue un oggetto toccato si rifà nello stesso passo, quindi un solo Annulla riporta tutto. Se manca, l'oggetto sta per conto suo, come tutti quelli dei disegni di prima. Gli id valgono solo nel disegno in cui sono nati: chi copia un oggetto altrove (blocchi, appunti, riferimenti) toglie i legami con `senzaLegami(o)`; `modAggiungiTutti` li porta sulle copie quando si copia tutto insieme. Un tipo che segue registra `SEGUE.nome = (cx, oggetto) => { campi, avviso }` (`SEGUE` sta in `23-transazioni.js`, chi la usa in `32-disegno-segue.js`): la funzione deve dare lo stesso risultato se chiamata due volte.

**Stili di quota**: `doc.stiliQuota`, facoltativo, è un elenco di `{ nome, altezzaCarta, segno, unita, decimali }`: `segno` `tratto`, `freccia`, `punto` o `nessuno`; `unita` `m`, `cm` o `mm`; `decimali` da 0 a 3. `doc.stileQuota` è il nome di quello per le quote nuove. Una quota porta il nome nel campo facoltativo `stile`: cambiare lo stile cambia tutte le sue quote. Campi facoltativi dello stile, misure in millimetri sulla carta; se mancano vale la proporzione con l'altezza del testo, e un valore che non va si ignora da solo:

| Campo | Che cosa | Se manca |
|---|---|---|
| `aperta` | con `segno: 'freccia'`, una punta aperta | punta piena |
| `segnoLungo`, `segnoPenna` | lunghezza e spessore del segno | 1 altezza il tratto, 1,1 la freccia, 0,4 il punto; la penna della linea di quota |
| `prosegue` | solo con i tratti, quanto la linea di quota va oltre | 0,5 altezze |
| `penna`, `colore` | linea di quota, fili e segni | quelli della quota |
| `pennaRif`, `coloreRif` | linee di riferimento | quelli della quota |
| `oltre`, `distacco` | quanto le linee di riferimento passano la linea di quota, e quanto stanno staccate dall'oggetto | 0,5 altezze |
| `lungoRif` | lunghezza fissa delle linee di riferimento, misurata dalla linea di quota | arrivano all'oggetto |
| `stacco` | dalla linea di quota alla base del testo | 0,35 altezze |
| `prefisso`, `suffisso` | attorno alla misura, non agli angoli né ai testi scritti a mano | niente |
| `coloreTesto` | il testo | quello della quota |

Due stili ci sono sempre anche se il disegno non li scrive, "Tratto obliquo" e "Frecce" (`DIS_PRONTI`): entrano in `doc.stiliQuota` quando si usano o si cambiano, e quelli scritti vincono. Una quota senza stile si presenta come "Tratto obliquo" e ha quell'aspetto: tratti a 45 gradi (frecce per angoli e raggi), metri, due decimali. La prima volta che "Tratto obliquo" si cambia, quelle con `altezzaCarta` lo prendono. L'`altezzaCarta` della quota, se c'è, vince su quella dello stile. Si legge con `disStile(doc, quota)` e le misure pronte con `disVeste(quota, doc)`, mai da soli; l'elenco da mostrare è `disStili(doc)`, il nome da mostrare `disNomeStile(doc, quota)`. Chi porta quote in un altro disegno porta i loro stili con `disStiliScelti` e `disStiliAccogli` (`32-disegno-quote-stili.js`).

**Posto del testo** (quote): `testoIn`, facoltativo, è il centro del testo messo a mano. Se manca il posto è automatico: a metà sopra la linea se ci sta, altrimenti dove dicono `lato` (-1, 0, 1; manca vale 0) e `riga` (0 di fianco, da 1 in su fuori; manca vale 1), solo per `quota`. Chi crea quote accanto ad altre chiama `disSistema(ctx, ids)` (`62-disegno.js`), che scrive i due campi per tutta la fila. Chi cambia i punti di una quota passa i campi da `disConTesto(o, campi)`, così il testo messo a mano la segue. Il centro del testo com'è disegnato lo dà `disTestoCentro(o, doc)`.

**Altezza sulla carta** (testi e quote): `altezzaCarta`, in millimetri. Se c'è vale lei, e l'altezza nel disegno si ricava dalla scala di chi guarda: `altezzaVera(o, doc)` = `altezzaCarta` x `doc.scala` / 1000. Nel Modello la scala è quella del disegno, in una finestra di una tavola quella della finestra. Se manca vale `altezza`, in metri: i disegni già fatti restano identici. Un tipo nuovo che scrive un testo dichiara `altezzaCarta: CAMPO_CARTA` e usa `altezzaVera(o, doc)` nelle sue primitive. I comandi TESTO e QUOTA creano altezze sulla carta, salvo quando si dà un'altezza in metri.

### C3. Registrare un tipo

```js
tipoOggetto({
  nome: 'muro', titolo: 'Muro',
  campi: {                                   // tipo: punto | punti | lunghezza | verticale (una misura in altezza: Scala non la moltiplica; `zero: true` ammette 0) | angolo | numero | testo | booleano | scelta | rif | blocco | archi | isole | legami
    da: { tipo: 'punto', titolo: 'Da' }, a: { tipo: 'punto', titolo: 'A' },
    spessore: { tipo: 'lunghezza', titolo: 'Spessore', predefinito: 0.3 },            // senza predefinito il campo è dovuto, salvo facoltativo: true
    // se: o => vero o falso        facoltativo: in Proprietà il campo si mostra solo quando risponde vero (i dati non cambiano)
    // mostra: (o, doc) => valore   facoltativo: ciò che Proprietà fa leggere al posto del dato; scelte: doc => [testi] per un campo di testo che si sceglie da un elenco
    filo: { tipo: 'scelta', titolo: 'Filo', valori: ['asse', 'sinistra', 'destra'], predefinito: 'asse' }
  },
  primitive: (o, doc) => [{ p: 'linea', chiusa: true, riempi: 'campitura', punti: edilContorno(o) }],
  misure: (o, doc) => [{ titolo: 'Lunghezza', valore: pDist(o.da, o.a), unita: 'm' }],                 // facoltativa
  agganci: (o, doc) => [{ tipo: 'estremo', p: o.da }, { tipo: 'estremo', p: o.a }],                    // facoltativa
  dopoSpecchio: o => ({ filo: { asse: 'asse', sinistra: 'destra', destra: 'sinistra' }[o.filo] }),     // facoltativa
  dipende: ['muri'],                         // da che cosa dipendono le primitive, oltre che dall'oggetto (vedi sotto)
  tocca: 'muri'                              // facoltativa: cambiare un oggetto di questo tipo rifà quelli che dipendono da 'muri'
});
```

Due campi facoltativi del tipo, per ciò che sta sopra il disegno senza farne parte: `senzaAgganci: true` (nessun aggancio lo prende) e `senzaLegenda: true` (le legende non lo contano).

**`dipende`** dice quando le primitive di un oggetto vanno rifatte anche se l'oggetto non è cambiato: elenco di `scala` (altezza sulla carta), `blocchi`, `lucidi`, `muri` (muri, porte, finestre e pilastri), `modello` (piani, solai, tetti, travi, scale, rampe), `sezioni` (le linee di sezione), `stili` (stili di quota), `texture` (`doc.texture`); oppure `(oggetto, doc) => elenco`. `[]` vuol dire: da nient'altro. Se manca, si rifanno a ogni cambiamento del disegno: è sempre giusto ma lento. Dichiarare meno di ciò che si legge è un errore: l'oggetto resterebbe vecchio. Lo controlla `prove/affidabilita.test.mjs`. Chi segue altri oggetti (`segue`, C2) non dichiara nulla per questo: il risultato è scritto nei suoi campi, e quando cambia ciò che segue gli arriva un'operazione vera, che l'indice legge come le altre.

Con campi e primitive un tipo ha già, senza altro codice: resa a schermo, ingombro, clic e riquadri di selezione, pannello Proprietà, `oggettoTrasformato` (sposta, ruota, scala, specchia), controllo in `docControlla`. Non serve altro per comparire nel disegno.

### C4. Primitive e geometria

Le primitive sono i quattro pezzi in cui si scompone ogni oggetto (`21-geometria.js`):

```js
{ p: 'linea',   punti: [[x,y], ...], chiusa: false, riempi: null | 'campitura' | 'pieno' }   // facoltativi: archi (C2) e isole [{ punti, archi }], i vuoti di una figura piena
{ p: 'arco',    c: [x,y], r, da, a }
{ p: 'cerchio', c: [x,y], r }
{ p: 'testo',   pos: [x,y], testo, h, angolo, all }
// su ognuna, facoltativi: tipoLinea ('tratteggiata', ...) e tenue: true (linee di costruzione)
// e lo stile suo, quando un oggetto solo deve mostrarne più d'uno (i campioni di una legenda): colore (inchiostro o '#rrggbb'), penna (mm sulla carta).
// Se mancano vale lo stile dell'oggetto. Chi rende usa primStile(prim, stile), che dà { colore, tipoLinea, penna }: lo fanno tela, SVG, stampa, DXF, DWG e disegni collegati
// tipoLinea: 'nessuna' su una primitiva riempita vuol dire solo campitura, niente tratto (i corpi dei muri): chi rende per conto suo
// (stampa, SVG, DXF) salta il tratto di queste primitive
```

| Che cosa serve | Funzione |
|---|---|
| punti | `pSomma pMeno pPer pDist pMedio pUguali pAngolo pPolare ePunto aNorma` |
| riquadri `{ x1, y1, x2, y2 }` | `rqDaPunti rqUnisci rqAllarga rqContienePunto rqContiene rqSiToccano rqAngoli rqCentro rqVuoto rqEVuoto` |
| segmenti, cerchi, archi | `segVicino segDistanza segIncrocio segToccaRq cerchioSegmento cerchioCerchio angoloNellArco arcoAmpiezza arcoSpezzata poligonoContiene` |
| matrici `[a,b,c,d,e,f]` | `matIdentita matTrasla matRuota matScala matSpecchia matComponi matPunto matRibalta matFattore matAngolo` |
| una primitiva | `primIngombro primDistanza primDentro primTocca primIncroci primSpezzata` |
| figure chiuse prese dal disegno (`32-disegno-contorni.js`, prefisso `dis`) | `disGiriChiusi disContorni disRegioni disAreaNelPunto`; `disNidi` (21) mette i giri uno dentro l'altro, `disAreaNetta(tratteggio)` toglie le isole |
| spezzate con lati curvi (`21-geometria-archi.js`, prefisso `dis`) | un giro è `{ punti, archi }`: `disGiro` lo fa, `disDaGiro` torna ai campi, `disLati` e `primLati` danno i lati uno per uno come linee e archi, `disPosto disPostoA disPostoPunto disTratto disInverti disCuci disGiroPulito` lo percorrono, `disLungo disAreaGiro disAreaContorno disContiene disSpezzata` lo misurano, `disPiega disPiegaTre disPiegaTangente` fanno un arco. `primCurva(prim)` dice se una linea ha lati curvi o isole: `primSpezzata` in quel caso è solo un'approssimazione |
| un oggetto | `oggettoPrimitive oggettoIngombro oggettoDistanza oggettoDentro oggettoTocca oggettoStile oggettoTrasformato oggettoProprieta oggettoDescrivi oggettoControlla` |
| il documento | `docOggetto docLucido docIngombro docRevisione docRiassunto oggettiNelPunto oggettiNelRiquadro lucidoUsabile` |

`oggettoPrimitive` e `oggettoIngombro` tengono il conto fatto finché non cambia l'oggetto o ciò da cui dipende (C3). `docVolte(doc, 'muri')` dà un numero che cambia solo con i muri: serve a chi tiene da parte un conto suo.

**Chi cerca oggetti in una zona** parte da `indVicini(doc, riquadro)` (`22-indice.js`), non da `doc.oggetti`: dà, nell'ordine del disegno, quelli che possono toccare il riquadro, e forse qualcuno di più: la prova esatta resta a chi chiama. Una copia da lavoro del documento si fa con `docCopia(doc)`; un documento derivato (altra scala, altri lucidi) con `docVisto`: `{ ...doc }` funziona ma perde i conti fatti.

### C5. Sottofondi: riferimenti esterni sotto il modello

Un sottofondo è un disegno esterno collegato (xref), un'immagine o una pagina di PDF messa SOTTO il modello, da leggere o da ricalcare, a mano o con l'assistente. Non sta fra gli oggetti: sta in `doc.sottofondi`, si disegna prima di tutto il resto e non entra nella selezione degli oggetti.

```js
sottofondo = {
  id: 's12',
  genere: 'disegno' | 'immagine' | 'pdf',      // GENERI_SOTTOFONDO
  nome: 'rilievo.jpg',
  lucido: 'l1',                                // ne segue la visibilità
  pos: [0, 0], scala: 1, angolo: 0,            // dove sta l'angolo in basso a sinistra del contenuto, quanto è ingrandito, quanto è ruotato
  larghezza: 12.4, altezza: 8.6,               // misure del contenuto a scala 1, in metri
  opacita: 0.5, visibile: true, bloccato: true,
  ritaglio: null | [[x,y], ...],               // contorno, nelle misure proprie del contenuto
  allegato: 'amy9...' | null,                  // id dell'allegato in archivio (H5): immagine, PDF, o disegno esterno tenuto in copia
  disegno: 'dmy9...' | null,                   // oppure l'id di un altro disegno dell'archivio (xref vivo)
  pagina: 1                                    // per i PDF
}
```

1. Gesti: `t.sottofondo.aggiungi(dati)` dà l'id, `t.sottofondo.cambia(id, campi)`, `t.sottofondo.togli(id)`. Sono passi di annulla come gli altri. `sottofondoControlla`, `sottofondoMatrice(s)`, `sottofondoAngoli(s)`.
2. Resa: `resaSottofondo({ genere, disegna(c, sottofondo, aiuti) })`. Il nucleo rende `immagine` quando l'allegato è un'immagine (compreso opacità, rotazione e ritaglio). `disegno` e `pdf`, il caricamento dei file, i comandi e i pannelli sono del modulo 7.
3. Un sottofondo `bloccato` non si sposta con i comandi di modifica; uno non bloccato si seleziona solo con i gesti che il modulo 7 gli dedica.
4. La copia di sicurezza porta gli allegati se chi la fa lo sceglie (file `.lucidocopia`, `31-copia.js`): basta che l'allegato sia messo con l'id del disegno, o nominato da un sottofondo. Il formato `lucidopacco` ("Scarica con allegati") porta un disegno solo, con quelli che collega.
5. Aggiunte del modulo 7. Sui sottofondi di genere `disegno`: `origine` (il punto del disegno esterno che finisce su `pos`) e `spenti` (nomi dei lucidi del riferimento spenti da qui). I sottofondi nascono sul lucido `SOTTOFONDI`, creato la prima volta, e non bloccati. Il modulo registra la resa di tutti e tre i generi, anche di `immagine`. I contenuti letti stanno in `RIF_CONTENUTI`; un comando che trova un contenuto non ancora letto risponde con il codice `non-pronto` e avvia la lettura. Per chi ha un file fra le mani: `rifAllegatoPronto({ nome, tipo, dati })`, `rifPrepara(chiave, pagina, { vettori })`, `rifImmagineZona({ sottofondo, da, a, lato, disegno })` (dettagli in `docs/moduli/riferimenti.md`).

### C6. Tavole, finestre, cartiglio

Misure in millimetri di carta, dall'angolo in basso a sinistra del foglio; l'asse Y sale.

```js
tavola = {
  id: 't31', nome: 'Pianta', formato: 'A3', orientamento: 'orizzontale',
  scala: 100,                                  // quella proposta alle finestre nuove
  margini: { sx: 20, dx: 10, sopra: 10, sotto: 10 }, riquadro: true,      // riquadro: la squadratura si disegna
  disposizione: 'intera',                      // l'ultima applicata (TAV_DISPOSIZIONI)
  cartiglio: 'ridotto' | null,                 // un nome di TAV_CARTIGLI o di doc.cartigli
  dati: { titolo: '', numero: '' },            // ciò che vale solo per questa tavola; vince su doc.datiTavole
  revisioni: [ { sigla: 'A', data: '31/12/2026', testo: 'Emissione' } ],
  finestre: [ {
    id: 'f1', nome: '',                        // l'id vale dentro la tavola; non si ripete (tavola.prossima va solo avanti)
    x: 25, y: 48, largo: 380, alto: 234,       // posto e misure sul foglio
    scala: 100, centro: [4.4, 3], angolo: 0,   // il punto del modello che sta al centro (null: il centro del disegno); di quanto gira il disegno
    spenti: ['l5'], nascosti: ['o12'],         // lucidi e oggetti che qui non si vedono: nel modello restano
    sottofondi: false, bordo: true, bloccata: false       // bloccata: scala e inquadratura non cambiano
  } ], prossima: 2
}
```

1. **Tavole di prima**: una tavola senza `finestre` diventa una tavola con una finestra grande come il foglio, alla sua scala e al suo centro, senza bordo, margini, riquadro né cartiglio: sulla carta esce identica. La versione del documento non sale, perché i campi sono solo aggiunti.
2. **Che cosa mostra una finestra**: `tavOggettiVisibili(doc, tavola, finestra)` dà gli oggetti, nell'ordine del disegno (finestra: la voce o il suo id; funziona senza pagina). Un lucido spento nel disegno è spento ovunque; `spenti` ne toglie altri.
3. **Il disegno visto da una finestra**: `tavDocFinestra(doc, finestra)` dà un documento da sola lettura con la scala della finestra e i suoi lucidi: `oggettoPrimitive(quello, o)` rende altezze sulla carta, blocchi, porte, muri, linee e superfici come si disegnano a quella scala; ciò che lì non si disegna non dà primitive. `modello` è il documento da cui viene. `tavMatrice(doc, finestra)` porta dal modello (metri) al foglio (millimetri).
4. **Dove si è**: `lavoro.tavola` (id o `null`: Modello), `lavoro.finestra` (la finestra in cui si è entrati, o `null`), `lavoro.scelta` (la finestra scelta sul foglio). Si cambiano con `tavVai(lavoro, idTavola)` e `tavEntra(lavoro, idFinestra)`, non a mano. Sul foglio `lavoro.vista` è in millimetri; dentro una finestra è in metri come nel Modello, quindi i comandi di disegno funzionano senza saperne nulla.
5. **Sul foglio, fuori dalle finestre**, i comandi che lavorano sul modello non partono a mano (`tavVieta`): quelli dei gruppi `tavole`, `vista`, `lucidi`, `file` sì. Un comando può dire `foglio: true` per partire lo stesso, con i punti in millimetri. Con `foglio: 'finestra'` parte dal foglio ma lavora in metri: il primo punto, indicato su una finestra, vi fa entrare, e alla fine del comando si torna sul foglio (misura, area, nuvola, nota).
6. **Ciò che si vede e si sceglie**: `docFiltro(doc, fn)` toglie da `lucidoUsabile` gli oggetti che la finestra in cui si è non mostra: agganci, clic e riquadri non li prendono.
7. **Cartiglio**: `{ nome, titolo, posto: 'basso' | 'destra' | 'angolo', largo, alto, colonne: [{ largo, righe: [{ alto, celle: [{ largo, campo, testo, immagine, etichetta, h, all }] }] }] }`. `largo` o `alto` a `null` prende tutto il lato; colonne, righe e celle si stirano in proporzione. I dati si leggono con `tavValore(doc, tavola, campo)`: scala, numero, data e titolo si compilano da soli se nessuno li scrive.
8. **Segni del foglio**: `tavSegni(doc, tavola)` dà squadratura, bordi e cartiglio come primitive in millimetri; `tavSvg(doc, tavola, { colori, sottofondi })` il foglio intero in SVG, lo stesso che va in stampa.
9. **Nei formati**: in DXF e DWG va il Modello intero; tavole, finestre e cartigli restano nel documento di lucido. L'intorno del foglio ha il ruolo `--piano`.

### C7. Legende

L'oggetto `legenda` tiene solo le impostazioni e le correzioni fatte a mano. Le voci nascono a ogni cambiamento del disegno dalle fonti registrate; una legenda non conta mai se stessa né altre legende. Dettagli in `docs/moduli/legende.md`.

```js
legFonte({
  nome: 'aree', titolo: 'Aree', ordine: 10,
  raccogli: (doc, oggetti, legenda) => [{ // oggetti: l'insieme da guardare, senza legende. Può essere tutto il disegno, una zona, ciò che si vede in una finestra
    chiave: 'area:l3|linee|100',          // stabile, con il genere davanti ('blocco:LAVABO'): a lei si legano le correzioni, mai alla posizione né al testo
    nome: 'Muri', dettagli: ['linee'],    // la descrizione; i dettagli si aggiungono solo se due voci avrebbero lo stesso nome
    conteggio: 2, superficie: 12.5, lunghezza: 8,             // facoltativi
    stile: { colore, tipoLinea, penna },                      // vale per il campione
    campione: (casella, doc) => [primitive]                   // dentro { x1, y1, x2, y2 }, in metri; doc ha la scala che la legenda legge
  }]
});
datiVoce(doc, oggetto)   // -> { chiave, codice, titolo, descrizione, categoria }: l'unica funzione che dice con quale voce si elenca un oggetto
legRaccogli(doc, oggetti, legenda)   // -> [{ fonte, titolo, voci }]: il motore, su un insieme di oggetti dato
legGuarda(doc, legenda)   // -> { doc, oggetti, manca }: che cosa legge. Con da.tavola e da.finestra, ciò che quella finestra mostra, alla sua scala
legGruppi(doc, legenda, { nascoste })   // -> gli stessi gruppi per un oggetto legenda, con le correzioni già applicate
```

**Abaco** (`37-m-abaco.js`): la tabella dei soli pezzi usati in un disegno, per genere. Come la legenda tiene solo impostazioni e correzioni, e le righe nascono dal disegno. `abaTabelle(doc, abaco, { nascoste })` dà `{ doc, manca, tabelle: [{ genere, titolo, righe, senza }] }`; `senza` conta i pezzi senza codice. Un abaco non conta legende, abachi e blocchi che ne contengono; una legenda non conta gli abachi. Dettagli in `docs/moduli/abaco.md`.

## D. Comandi

### D1. Registrare un comando

```js
comando({
  nome: 'offset',                       // parola minuscola: è il nome per il codice e per l'assistente
  sigla: 'O', alias: ['OFFSET'],        // ciò che si scrive nella riga di comando; vale anche il nome. Nessuna parola può essere di due comandi
  titolo: 'Offset', gruppo: 'modifica', // gruppi: disegna modifica annota lucidi blocchi interroga vista tavole file (gruppoComandi ne aggiunge)
  icona: 'offset', ordine: 50,          // il comando compare fra i pulsanti; senza icona vale quella di ICONE con il suo nome, poi la sigla; tavolozza: false lo esclude
  gruppoPulsanti: 'modifica',           // facoltativo: in quale gruppo di pulsanti sta, se non è quello del comando (G, punto 7)
  solaLettura: false,                   // true: non cambia il disegno, niente passo, passa sopra a un comando in corso (zoom, misure)
  tocco: false,                         // true: si può usare a mano anche da tablet e telefono
  parametri: {
    oggetto: { tipo: 'oggetto', descrizione: 'L\'oggetto da cui partire' },
    distanza: { tipo: 'distanza', descrizione: 'Di quanto spostare la copia', predefinito: 0.1 },
    lato: { tipo: 'punto', descrizione: 'Un punto dalla parte in cui metterla' }
  },
  aiuto: {                              // breve, passi ed esempio sono dovuti: senza, la registrazione fallisce
    breve: 'Crea una copia parallela di un oggetto, a una distanza data.',     // una o due frasi: riquadro del suggerimento e descrizione per l'assistente
    passi: ['Scrivi la distanza.', 'Fai clic sull\'oggetto.', 'Fai clic dalla parte in cui vuoi la copia.'],
    opzioni: 'Punto: la copia passa per il punto indicato.',
    esempio: 'O 0,10 Invio',            // comincia con la sigla
    attenzione: 'Vale per linee, polilinee, cerchi e archi.'
  },
  esegui(ctx, { oggetto, distanza, lato }) { ... return { creati: [id], messaggio: 'Copia a 0,10 m' }; },
  *guida(ctx) { ... }                   // facoltativa
});
```

1. **Tipi di parametro**: `punto punti distanza numero numeri angolo testo scelta booleano oggetti oggetto lucido`. Ognuno: `{ tipo, descrizione, facoltativo, predefinito, valori (scelta), min, invito }`. `argomentiControlla` li mette in ordine: un punto può arrivare come `[x, y]`, `{ x, y }` o `"4,40;2"`; un numero anche come testo all'italiana; un lucido per nome o per id (diventa id).
2. **`esegui` è l'unico punto in cui il comando scrive**, con `ctx.t` (sezione E). Riceve argomenti già controllati. Per un errore che dipende da chi usa l'app lancia `erroreUtente('frase da mostrare', 'codice')`: il disegno torna com'era. Restituisce un oggetto di soli dati: `messaggio` (una riga per la storia dei comandi), `creati`, `cambiati`, `tolti` (elenchi di id), più ciò che serve a chi chiama.
3. **`ctx`**: `{ doc, t, registro, lavoro, selezione, vista, comando, fonte, proposta, di(testo), esatto }`. `esatto` è vero se l'ultimo punto è stato scritto come coordinate: chi corregge i punti in quel caso li lascia come sono. `ctx.doc` è il documento su cui si lavora: quello vero, oppure la copia di una proposta. Un comando non usa mai `W`: così funziona anche in proposta e nelle prove.
4. Altri campi: `subito: true` (dalla riga parte senza chiedere nulla, con i predefiniti), `senzaPasso: true` (agisce sul registro stesso: `annulla`, `ripeti`; `ctx.t` non c'è, c'è `ctx.registro`), `assistente: false` (il comando non entra fra gli strumenti dati all'assistente; quelli del gruppo `file` ne restano fuori comunque), `elenco: false` (resta fuori da un elenco di comandi e dalle sue istruzioni, H6 e H8: serve solo su un disegno che c'è già).
5. L'elenco per l'assistente e le istruzioni di H8 non ripetono ciò che è uguale: una descrizione già data rimanda al primo comando che la dà ("Come in"), e ciò che vale per tutti (unità, proposta) sta una volta sola nelle istruzioni. Perciò due parametri uguali si descrivono con le stesse parole. All'assistente arrivano sempre solo i comandi di `ASS_SEMPRE` (`38-assistente.js`), sotto 32.000 caratteri; gli altri si dichiarano con `defer_loading`, con i testi interi, e il modello li carica con `cerca_strumenti`. Un comando nuovo entra fra quelli a richiesta senza fare nulla: lo si trova per nome, sigla, `alias`, titolo e testi della Guida, che vanno scritti con le parole di chi cerca.
6. Un esito che porta un'immagine la mette nel campo `immagine` come indirizzo `data:image/...;base64,`: all'assistente torna come immagine, non come testo.

### D2. Il comando guidato

`guida` è una funzione generatrice: chiede con `yield chiedi.qualcosa(...)` e riceve la risposta, da tastiera o da mouse non importa.

```js
*guida(ctx) {
  const distanza = yield chiedi.distanza('Distanza', { predefinito: 0.1 });
  const scelto = yield chiedi.oggetto('Oggetto da copiare');                       // { id, punto }
  const lato = yield chiedi.punto('Da che parte', { anteprima: p => disAnteprimaOffset(ctx.doc, scelto.id, distanza, p) });
  ctx.esegui({ oggetto: scelto.id, distanza, lato });
}
```

| Richiesta | Risposta |
|---|---|
| `chiedi.punto(messaggio, opz)` | `[x, y]`. Con `agganci: false` il clic resta dov'è, anche vicino a un oggetto |
| `chiedi.distanza` `chiedi.numero` `chiedi.angolo` | un numero. Con `da`, distanza e angolo si danno anche con un clic |
| `chiedi.testo` | la riga intera |
| `chiedi.opzione(messaggio, ['Sì', 'No'], opz)` | la parola scelta |
| `chiedi.selezione(messaggio, opz)` | elenco di id: la selezione al momento di Invio |
| `chiedi.oggetto(messaggio, opz)` | `{ id, punto }` (punto `null` se l'id è stato scritto) |

Opzioni comuni: `da` (punto di partenza: coordinate relative, elastico, ORTO, distanza con un clic), `opzioni` (parole al posto del valore: la risposta è `{ opzione: 'Chiudi' }`), `predefinito` (valore di Invio a vuoto), `facoltativo` (Invio a vuoto risponde `null`), `anteprima` (`p => [oggetti]`, ciò che si vedrebbe con il cursore in `p`; non entra nel disegno), `agganci: false` (il punto resta dove lo si indica, senza cercare spigoli), `min`.

1. `ctx.esegui(argomenti, { zitto })` chiama la stessa `esegui` del comando in un colpo, dentro il passo del comando guidato. Se gli argomenti non vanno o il lucido è bloccato lo scrive nella riga di comando, non scrive nulla nel disegno e risponde `null`: il dialogo continua.
2. **Un comando guidato, un passo**: la transazione si apre alla prima scrittura e si chiude quando il comando finisce o viene interrotto con Esc (ciò che ha già scritto resta). Per togliere l'ultimo pezzo dentro il comando: `const segno = ctx.t.ops.length` prima, `ctx.t.tornaA(segno)` dopo (vedi `LINEA`, opzione Indietro).
3. Senza `guida` le richieste nascono dai parametri, nell'ordine in cui sono scritti (`guidaDaParametri`).
4. Esempi completi in `src/60-comandi-base.js`: LINEA (richieste in fila, opzioni, Indietro), CERCHIO (distanza legata a un punto, anteprima), CANCELLA (selezione), ZOOM (sola lettura), LUCIDO (opzioni e testo), ANNULLA.

### D3. In un colpo, e in proposta

```js
comandoEsegui(lavoro, 'linea', { punti: [[0, 0], [4.4, 0]] }, { fonte: 'assistente', proposta })
// -> { ok: true, comando: 'linea', messaggio: '1 linea disegnata', esito: { creati: ['o12'], messaggio }, passo: 3 }
// -> { ok: false, comando: 'linea', errore: 'Linea: manca "punti" (...)', codice: 'argomento' }
```

1. Non lancia errori per ciò che dipende da chi chiama: li restituisce a parole. Codici: `sconosciuto`, `vietato`, `argomento`, `bloccato`, `vuoto`, `no`.
2. Il nome può essere il nome, la sigla, il nome dello strumento (`disegna_linea`) o quello esteso (`disegna.linea`).
3. `fonte`: `riga`, `tavolozza`, `menu`, `tasto`, `pannello`, `tocco`, `assistente`, `codice`. Conta per chi può fare che cosa (`comandoAmmesso`): da tablet e telefono (`lavoro.lettura`) a mano passano solo i comandi `tocco` e quelli di sola lettura; con una proposta in attesa il disegno vero non si cambia.
4. Dalla pagina: `faiComando(nome, argomenti, fonte)` (un colpo, con avviso se non riesce) e `avviaComando(nome, fonte)` (guidato, porta il fuoco nella riga di comando).

### D4. Descrizioni leggibili da una macchina

| Funzione | Che cosa dà |
|---|---|
| `comandiElenco()` | tutti i comandi, nell'ordine di gruppi e strumenti |
| `comandoTrova(parola)` | il comando, da sigla, nome o alias |
| `comandoDescrizione(def)` | `{ nome, sigla, alias, titolo, gruppo, gruppoTitolo, esteso, strumento, icona, solaLettura, tocco, parametri, schema, aiuto, guida }`, soli dati |
| `comandoSchema(def)` | lo schema JSON degli argomenti (`type: 'object'`, `properties`, `required`, `additionalProperties: false`) |
| `comandiStrumenti(filtro)` | `[{ name, description, input_schema }]`: l'elenco degli strumenti per l'assistente. `filtro` è `def => true o false` |
| `comandoDaStrumento(nome)` | il comando da `disegna_linea` o `disegna.linea` |
| `aiutoComando(def)` | la voce della Guida del comando, nella forma di `AIUTO` |
| `argomentiTesto(def, argomenti)` | gli argomenti come si scriverebbero nella riga di comando |

Elenco strumenti, Guida, catalogo e suggerimenti si generano da qui: non si tiene mai un secondo elenco dei comandi.

### D5. La sessione

`W.sessione` è lo stato della riga di comando (`sessioneNuova`): `avvia(nome, { fonte })`, `riga(testo)`, `invio()`, `punto(p, idOggetto)`, `opzione(nome)`, `interrompi()`, `termina()`, `attiva()` (`{ comando, richiesta }` o `null`), `invito()`, `anteprima(cursore)`, `storia` (`{ tipo, testo }` con tipo `comando risposta esito errore nota assistente`), `scrivi(tipo, testo)`, `cursore`.

Come si legge una riga: le parole separate da spazi si danno una alla volta; ognuna è, nell'ordine, un'opzione della richiesta (anche solo il suo inizio), un valore del tipo richiesto, il nome di un altro comando. Un punto: `4,40;2`, `@1,50;0`, `@3<45` (`leggiPunto`, `scriviPunto`). Una misura sola dopo un punto di partenza vale nella direzione del cursore.

## E. Transazioni, registro, proposte

### E1. Scrivere nel disegno

Dentro un comando si usa `ctx.t`; fuori da un comando (raro: rinominare il disegno) `W.registro.esegui('Nome del passo', t => { ... })`.

```js
t.aggiungi({ tipo: 'linea', da, a, lucido })   // -> id. Senza lucido, quello corrente. Il lucido si indica per id o per nome
t.cambia(id, { a: [4, 0], colore: 'rosso' })   // id e tipo non si cambiano; un campo a undefined viene tolto
t.togli(id)
t.lucido.aggiungi({ nome, colore })  -> id      t.lucido.cambia(id, campi)      t.lucido.togli(id)
t.blocco.aggiungi({ nome, base, oggetti })      t.blocco.cambia(nome, { oggetti, descrizione })      t.blocco.togli(nome)
t.tavola.aggiungi(dati) -> id        t.tavola.cambia(id, campi)      t.tavola.togli(id)      t.tavola.sposta(id, posto)   // posto nell'ordine, da 0
t.sottofondo.aggiungi(dati) -> id    t.sottofondo.cambia(id, campi)  t.sottofondo.togli(id)
t.documento({ corrente, nome, scala })
t.op({ su, fa, ... })                           // l'operazione nuda: solo per ciò che i gesti non coprono
```

1. I gesti controllano e spiegano: lucido bloccato, oggetto che non esiste, nome di lucido doppio, lucido corrente o pieno che non si elimina, blocco in uso. L'errore è un `erroreUtente`.
2. Se la funzione lancia un errore il disegno torna com'era e non resta nessun passo. Una transazione senza operazioni non lascia passi.
3. Operazioni (`opApplica(doc, op)` dà l'inversa): `{ su: 'oggetti' | 'lucidi' | 'tavole' | 'sottofondi' | 'blocchi', fa: 'aggiungi' | 'togli' | 'cambia', ... }` e `{ su: 'doc', fa: 'cambia', campi }`. Una raccolta nuova nel documento (un elenco di voci con `id`) funziona senza toccare questo file.

### E2. Il registro

`W.registro` (`registroNuovo(doc)`): `esegui(nome, fn, { fonte })`, `apri(nome)` e `chiudi(t)` e `abbandona(t)`, `annulla()`, `ripeti()`, `fatti`, `rifare` (passi `{ n, nome, fonte, quando, ops, inverse }`), `aperta`, `proposta`, `ascolta(fn)`. Tiene gli ultimi 200 passi. `insieme(fn)` raccoglie in una sola le notizie `vivo` delle operazioni fatte da `fn`, con i loro avvisi: lo fanno già `esegui` e ogni comando in un colpo. Annulla e ripeti sono anche comandi (`annulla`, `ripeti`): dalla pagina si chiamano quelli.

`DOPO_PASSO` (`23-transazioni.js`): elenco di funzioni `(doc, passo) => ({ cambiato, avvisi })` chiamate dopo gli ascoltatori ogni volta che un passo si chiude, anche in una proposta e nella prova di un elenco. Possono aggiungere operazioni in coda al passo (con la loro inversa in testa a `passo.inverse`); gli avvisi arrivano con l'evento `vivo` e finiscono nella riga di comando.

### E3. Proposte

L'assistente non cambia mai il disegno: prova i suoi comandi su una copia. Ciò che propone si vede sul disegno (aggiunte tratteggiate nel colore `--proposta`, ciò che toglie o cambia nel colore `--rimozione`) e diventa vero solo con Accetta.

```js
const p = propostaApri(W.registro, { titolo: 'Dividi la camera 2', fonte: 'assistente' });
const esito = comandoEsegui(W, 'linea', { punti: [[2, 0], [2, 3]] }, { fonte: 'assistente', proposta: p });   // lavora su p.doc
p.operazioni()        // quante operazioni
p.differenze()        // { aggiunti: [oggetti], tolti: [oggetti], cambiati: [{ prima, dopo }], altro: { lucidi, blocchi, tavole, sottofondi, doc } }
p.registro.annulla()  // toglie l'ultimo comando della proposta
p.accetta()           // -> il passo: UN solo passo di annulla, con il titolo della proposta
p.rifiuta()           // il disegno non è mai cambiato
p.stato               // 'aperta' | 'accettata' | 'rifiutata'        p.superata() -> il disegno è cambiato dopo l'apertura
```

1. Una proposta alla volta per disegno: `W.registro.proposta`. Aprirne una seconda è un `erroreUtente` con codice `proposta`. Chi rende i sottofondi li chiede a `sclicDaRendere(lavoro)` (`69-sottofondi-clic.js`): con una proposta in attesa sono quelli che lascia lei.
2. Con una proposta in attesa i comandi che scrivono sono rifiutati (`vietato`); quelli di sola lettura no.
3. Se il disegno è cambiato lo stesso (un'altra scheda), `accetta()` lancia `erroreUtente` con codice `superata` e non applica nulla: la proposta va preparata di nuovo.
4. La proposta e la conversazione con l'assistente si salvano da sole e tornano dopo una ricarica (`31-attesa.js`, `68-attesa.js`), chiunque abbia aperto la proposta. Torna solo se il disegno è rimasto com'era: altrimenti si dice che va preparata di nuovo. I passi si rifanno dalle loro operazioni, che quindi devono essere soli dati.
5. A schermo: la striscia `#proposta` sopra il disegno con `#proposta-accetta` e `#proposta-rifiuta`; da tastiera Invio accetta ed Esc rifiuta quando nessun comando è in corso. Il pannello dell'assistente chiama le stesse funzioni: `propostaAccetta()`, `propostaRifiuta()`.
6. I comandi dell'assistente finiscono nella storia dei comandi come righe `assistente`.

## F. Selezione, puntatore, aiuto

### F1. Selezione

`W.selezione` (`selezioneNuova`): `elenco()`, `quanti()`, `ha(id)`, `solo(ids)`, `aggiungi(ids)`, `togli(ids)`, `inverti(ids)`, `svuota()`, `pulisci(doc)`, `ascolta(fn)`. Tiene solo id.

Il nucleo fa: clic su un oggetto (quello solo), Maiusc più clic (aggiunge o toglie), clic nel vuoto ed Esc (svuota), Ctrl+A (tutto ciò che è visibile e non bloccato); mentre un comando chiede una selezione, ogni clic aggiunge o toglie.

I test sono `oggettiNelPunto(doc, p, tolleranza, { ancheBloccati })` e `oggettiNelRiquadro(doc, riquadro, 'finestra' | 'interseca', { ancheBloccati })`; il modulo 2 ha i suoi `riqPesca`, `riqOggettoDentro`, `riqOggettoTocca`. "Tocca" è uno solo per tutti: `primTocca` del nucleo usa `riqPrimTocca` del modulo 2 (esatto per cerchi e archi; un testo e una figura riempita valgono per tutta la loro area). Finestra (trascinando da sinistra a destra): solo gli oggetti tutti dentro. Interseca (da destra a sinistra): tutti quelli toccati. Il filtro lavora sugli id della selezione con `docOggetto`, `oggettoStile`, `oggettoProprieta`.

### F2. Eventi del puntatore sul disegno

```js
puntatore(e => {
  if (e.tipo === 'giu' && e.tasto === 0 && !W.sessione.attiva() && !e.sotto()) { riqInizio = e.mondo; return true; }   // l'evento è mio
  ...
}, 50);   // il nucleo ascolta con ordine 100: chi vuole venire prima usa un numero più basso
```

`e = { tipo, schermo, mondo, punto, tasto, maiusc, ctrl, alt, tocco, sotto(), originale, delta, dx, dy }`. `tipo`: `giu`, `muovi`, `su`, `clic` (giù e su senza trascinare, tasto sinistro), `doppio`, `destro`, `rotella`, `fuori`. `mondo` è il punto nel disegno così com'è, `punto` lo stesso dopo SNAP, ORTO e agganci; `sotto()` è l'id dell'oggetto sotto il puntatore. Chi risponde `true` tiene l'evento per sé.

Il nucleo, con ordine 100: rotella (zoom sul cursore), tasto centrale o Spazio più trascinamento (pan), due dita (pan e zoom), tasto destro (Invio durante un comando, menu a riposo: G, punto 8), clic (risposta alla richiesta in corso, oppure selezione).

1. `aggiustaPunto(fn, ordine)`: `fn(punto, { da, vista, lavoro, schermo })` risponde il punto corretto, oppure `{ p, fermo: true }` per fermare la fila (un aggancio vince su ORTO e SNAP). Il nucleo registra SNAP (50) e ORTO (60).
2. `sovrapposizione(fn, ordine)`: `fn(c, { vista, schermo(p), colore(ruolo), cursore, lavoro })` disegna sulla tela di sopra a ogni movimento (riquadri di selezione, segni di aggancio). Lavora in metri: sul foglio di una tavola, fuori dalle finestre, non viene chiamata, salvo che la funzione abbia `fn.foglio = true` (allora la vista è in millimetri). `ridisegnaSopra()` la fa ridisegnare, `ridisegna()` rifà anche il disegno.
3. Vista: `W.vista = { cx, cy, zoom, largo, alto }`, `vistaSchermo`, `vistaMondo`, `vistaRiquadro`, `vistaZooma`, `vistaSposta`, `vistaInquadra`. Chi la cambia chiama `notizia('vista')`. Dentro una finestra girata c'è anche `vista.giro`, in gradi: chi converte con le funzioni qui accanto non deve farci nulla, chi moltiplica per `zoom` da sé ne tiene conto per gli angoli.
4. `PRESA`: pixel entro cui un clic prende un oggetto. Passi scelti da chi usa l'app: `passoDi('snap')`, `passoDi('polare')`, `passoDi('griglia')` (0 = automatica); `passoImposta(id, valore)` li cambia.
5. Agganci (modulo 1): `aggTrova(doc, p, tolleranza, { da, modi, presi })` dà `{ tipo, titolo, p, id }`; `modi` esclude i tipi spenti (`aggModi()` dà quelli scelti da chi usa l'app), `presi` sono i segmenti di riferimento per prolungamento e parallela; a schermo ha ordine 20 fra gli aggiustatori, POLARE 55; il tipo preso si legge in `#lavoro[data-aggancio]`. Un modulo aggiunge una fonte di punti notevoli con `aggFonte((doc, p, tolleranza) => [{ tipo, p }])`: lo fa il modulo 7 per i punti dei disegni collegati e i vertici dei PDF (tipo `sottofondo`). Non si registra un secondo aggiustatore per gli agganci.

4. **Maniglie** (`33-maniglie.js`, ordine 30, prima dei riquadri): i quadratini degli oggetti scelti si trascinano. Dove stanno e che cosa cambiano lo dice `manDi(doc, oggetto)`; un tipo nuovo ha una maniglia per ogni campo `punto` e per ogni vertice di un campo `punti`, senza altro codice. Il gesto è il comando `maniglia` guidato: chi aggiusta i punti vale anche qui. Una maniglia con `parete(q)` tiene il pezzo contro un muro: è il modo di partenza, Libero lo spegne.

5. **Appunti** (`33-modifica-oltre.js`, `63-modifica-appunti.js`): `modPrendi(doc, ids, base)` dà gli oggetti con i lucidi e i blocchi che servono, come soli dati (`{ formato: 'lucido-appunti', versione, base, oggetti, lucidi, blocchi }`); `modPosa(ctx, dati, punto)` li mette in un disegno, dentro il comando di chi chiama. La pagina ascolta gli eventi `copy`, `cut` e `paste`: chi tratta altro materiale incollato chiama `preventDefault()` prima, o lascia passare ciò che non è suo.

### F3. Aiuto: il formato dei dati

1. **Voci scritte**: `AIUTO.chiave = { titolo, breve, serve, come, opzioni, esempio, attenzione }`. `titolo` al massimo 30 caratteri, `breve` una o due frasi, almeno un paragrafo. Un modulo aggiunge le sue con `Object.assign(AIUTO, {...})` dal suo file di aiuto.
2. **"i"**: `info('chiave')` dà il pulsante con il riquadro e il rimando `#guida/chiave`. La chiave si scrive per esteso (una prova controlla che esista).
3. **Comandi**: i testi stanno nella registrazione (`aiuto`). `guidaVoci()` dà tutte le voci della Guida: quelle di `AIUTO` e, dopo, una per comando con chiave `comando-<nome>` (`aiutoComando`).
4. **Suggerimenti al passaggio** (modulo 4): ogni pulsante che avvia un comando porta `data-comando="nome"`, oltre a `aria-label` e `title` con titolo e sigla. Da lì si legge tutto: `comandoDescrizione(comandoTrova(nome))` per titolo, sigla e testo breve, `scorciatoieDi(nome)` per i tasti, `#guida/comando-nome` per il rimando. Gli interruttori della barra di stato sono `#stato-<id>` e leggono `STATI[id]` (`titolo`, `descrizione`, `tasto`, `aiuto`).
5. La schermata `guida` è del modulo 4 (`66-guida.js`): indice per capitoli, ricerca, voci generate dal registro. Indirizzi: `#guida/chiave` (una voce), `#guida/cap-id` (un capitolo), `#guida/stato-id` (un interruttore della barra di stato), `#catalogo` (la tabella dei comandi). Ogni voce resta un `details` con id `guida-chiave`.
6. Un modulo mette una voce nel capitolo giusto con `gdVoce('chiave', 'capitolo', ordine)`, aggiunge un capitolo con `gdCapitolo({ id, titolo, intro, ordine, voci, parole })`, descrive un gesto che non passa da `scorciatoia()` con `scorcGesto({ tasti, titolo, gruppo, guida })`. Senza altro, una voce va nel capitolo che riconosce l'inizio della sua chiave (tabella in `docs/moduli/guida.md`). Pulsanti in barra, voci di menu e interruttori possono dare `descrizione` e `aiuto` (una chiave della Guida) nella registrazione: li legge la scheda del suggerimento.

## G. Registri dell'interfaccia

Tutti in `src/54-registri.js`. Registrare due volte lo stesso id sostituisce la voce di prima.

```js
// un pannello. Posto di partenza: impilato nella colonna di destra (zona 'destra') o in una colonna sua (zona 'laterale'); poi lo sposta chi usa l'app
pannello({ id: 'filtro', titolo: 'Filtro', zona: 'destra', ordine: 30, aiuto: 'filtro', ascolta: ['selezione', 'documento'],
  disegna: () => [el('p.pannello-nota', { testo: '...' })], azioni: () => el('button.bq', {...}) });
// un pannello che si apre e si chiude da sé dice se si vede (visibile) e come si apre e si chiude (mostra); dopo ogni cambio notizia('laterale', id)
pannello({ id: 'assistente', titolo: 'Assistente', zona: 'laterale', larghezza: 304, ascolta: ['proposta'], disegna: assPannello,
  visibile: () => assAperto, mostra: si => (si ? assApriPannello() : assChiudiPannello()) });
// un pannello che serve solo in certi momenti lo dice con quando: finché è falso non occupa spazio. Si rilegge a ogni notizia tavola, selezione, proposta, documento, aperto
pannello({ id: 'legenda', titolo: 'Legenda', ordine: 15, quando: () => !!legScelta(), disegna: ... });

// una voce di menu: File, Modifica, Vista, Inserisci, Formato, Strumenti, Aiuto (un menu compare se ha almeno una voce)
voceMenu({ menu: 'File', id: 'esporta-dxf', titolo: 'Esporta in DXF', icona: 'esportadxf', ordine: 70,   // icona: obbligatoria se non c'è un comando
  fai: () => scaricaDisegno('dxf') });
voceMenu({ menu: 'Modifica', comando: 'sposta', ordine: 60 });        // titolo e sigla vengono dal registro dei comandi
voceMenu({ menu: 'File', id: 'sep-2', separatore: true, ordine: 65 });
voceMenu({ menu: 'Vista', id: 'pannelli', titolo: 'Pannelli', icona: 'disposizione', ordine: 40, sotto: () => [{ titolo, spunta: true, fai }] });   // apre un secondo menu
voceMenu({ menu: 'Modifica', id: 'altre', titolo: 'Altre modifiche', icona: 'altremodifiche', raccoglie: true, ordine: 290 });    // raccoglie le voci dello stesso menu con dentro: 'altre'
voceMenu({ menu: 'Modifica', comando: 'spezza', dentro: 'altre', ordine: 246 });   // un menu deve stare in uno schermo da 800 px: ci sono già selezione e altre (Modifica), figure, quote, edilizia, esterni e gestione-blocchi (Inserisci), revisione (Strumenti)
// gruppo: nella disposizione a schede, il gruppo di pulsanti in cui finisce (se manca, quello del suo menu); gruppo: null la lascia solo nel menu

// un pulsante in barra alta, accanto ad Annulla e Ripeti
azioneBarra({ id: 'assistente', titolo: 'Assistente', icona: 'assistente', ordine: 30, fai: assApriChiudi, premuto: () => assAperto });

// un interruttore della barra di stato: il valore resta nelle preferenze
interruttoreStato({ id: 'aggancio', titolo: 'AGGANCIO', tasto: 'F3', ordine: 50, predefinito: true, descrizione: '...',
  icona: 'aggancio', opzioni: () => [{ titolo, spunta, fai }] });   // icona: se manca vale ICONE[id], poi la parola; opzioni: il menu del clic destro
statoAcceso('aggancio')        statoCambia('aggancio')        // la notizia è 'stato'

// una scorciatoia
scorciatoia({ tasti: 'Ctrl+D', comando: 'copia' });        scorciatoia({ tasti: 'F2', titolo: 'Storia', fai: () => ... });
scorciatoieDi('annulla')   // -> ['Ctrl+Z']

// una schermata a colonna, raggiunta con #nome o #nome/chiave
schermata({ nome: 'catalogo', titolo: 'Comandi', vista: chiave => [elementi] });

// una sezione in più nelle Impostazioni, fra Dati e il piede
sezioneImpostazioni({ id: 'assistente', ordine: 50, vista: () => sezione('assistente', 'Assistente', 'Spento', ...) });

// un tipo di oggetto: tipoOggetto (C3).   un sottofondo: resaSottofondo (C5).   un formato di file: convertitore (H1)
// un gruppo di comandi, che è anche un gruppo di pulsanti: scheda, posto, icona, raccolto e pulsanti sono facoltativi (punto 7)
gruppoComandi({ id: 'edilizia', titolo: 'Edilizia', ordine: 15, scheda: 'edilizia', posto: 15 });
// una scheda in più nella disposizione a schede: inizio, edilizia, annota, inserisci, tavole, vista ci sono già
schedaNastro({ id: 'computi', titolo: 'Computi', ordine: 70 });
// una voce del clic destro (punto 8)
voceContesto({ dove: 'selezione', id: 'conta', titolo: 'Conta', icona: 'area', ordine: 200, quando: dati => true, fai: dati => { ... } });
// un'icona: Object.assign(ICONE, { nome: 'tracciato su una griglia di 24, un solo path' }). Ogni comando e ogni voce di menu o del clic destro
// ne ha una, sua o del suo comando: una prova (icone-schermo.test.mjs) non lascia aggiungerne senza
```

**Rifare un contenuto con dei campi**: prima di `replaceChildren` si chiama `const riprendi = campoTieni(nodo)` (con `campoTieni(nodo, 'data-fuoco')` se i campi non hanno `id`), dopo `riprendi()`: restano fuoco, testo non ancora confermato e parte scelta. I pannelli del registro lo fanno da soli; i campi devono avere un `id`.

1. Chi registra un pannello, una voce o un pulsante dopo che la schermata è costruita non deve fare altro per i pannelli; per menu e barra chiama `barraCostruisci()`, per la tavolozza `tavolozzaCostruisci()`. Nei file letti prima dell'avvio (tutti quelli di `src/`) non serve mai.
2. Tasti: modificatori nell'ordine `Ctrl+Alt+Maiusc+`, poi una lettera, una cifra, `F1`-`F12`, `Canc`, `Esc`, `Invio`. Niente segni di punteggiatura.
3. POLARE e AGGANCIO sono già registrati dal nucleo con `daCollegare: true`: il modulo 1 li collega con `aggiustaPunto` e li registra di nuovo senza quel campo.
4. Il pannello `proprieta` del nucleo è di sola lettura: il modulo 2 lo sostituisce registrando lo stesso id.
5. **Posto di barre e pannelli** (modulo disposizione). Tavolozza e pannelli stanno in quattro bordi: `#bordo-sinistra`, `#bordo-alto`, `#bordo-destra`, `#bordo-basso`. Possono restarne aperti quanti si vuole: la regola di una sola colonna laterale alla volta non c'è più. Un modulo non sa dove sta il suo pannello: lo trova con `#pannello-<id>`, e non conta sulla larghezza. La notizia `laterale` dice che un pannello si è aperto o chiuso.
6. Pezzi comuni della pagina (`50-interfaccia.js`): `el`, `icona`, `avviso`, `striscia`, `info`, `campo`, `segmenti`, `interruttore`, `sezione`, `finestra`, `scarica`; `menuApri(pulsante, voci, { punto, titolo })` e `menuChiudi()` (`58-pannelli.js`), `chiediValore({ titolo, etichetta, valore, controlla, fai })` (`58-contesto.js`). Classi pronte: `.bq` (pulsante quadrato), `.bs` (interruttore di stato), `.bo` (opzione), `.pannello-nota`, `.prop` (riga nome e valore), `.btn`, `.casella`.
7. **Pulsanti: gruppo e scheda di ogni voce**. Tavolozza e schede nascono da `dispStrumenti()` (`55-disposizione.js`): ogni comando finisce da solo nel suo gruppo, con la sua icona o con la sigla se l'icona non c'è, e ogni gruppo nella sua scheda. `tavolozza: false` lo tiene fuori: vale per ciò che da un pulsante non ha senso (i comandi della sola proposta). `tavolozza: 'altri'` è per i comandi meno usati: nell'aspetto classico stanno nel pulsante "Altri" in fondo al gruppo, con le schede hanno un pulsante loro, con la sola icona se manca spazio; da Personalizza si mettono fra i pulsanti. A 1280 x 800 la tavolozza classica non scorre: i gruppi cedono righe ad "Altri", e lo controlla una prova. Valori di partenza: il gruppo di pulsanti di un comando è `gruppoPulsanti`, se manca il suo `gruppo`; la scheda di un gruppo è `scheda`, se manca `inserisci`; il posto è `posto`, se manca `ordine`. `raccolto: true` mette tutti i comandi del gruppo sotto un pulsante solo (i sottofondi), `raccolto: 'classica'` solo in quell'aspetto (tavole, file, lucidi, vista, esterni); `pulsanti: false` tiene il gruppo fuori dai pulsanti, `pulsanti: 'schede'` lo mostra solo nella disposizione a schede. Le scelte di chi usa l'app stanno nelle preferenze come differenze: un comando nuovo compare al suo posto anche in una disposizione già cambiata.
8. **Clic destro**: `voceContesto({ dove, id, comando (con argomenti) oppure titolo e fai, ordine, quando, attiva, sotto })`. `dove` è uno dei luoghi qui sotto o un elenco di luoghi; `quando(dati)` decide se la voce c'è, `attiva(dati)` se è spenta, `fai(dati)` la esegue; con `comando` il titolo e la sigla vengono dal registro, e se quel comando non esiste la voce non compare; `argomenti(dati)` esegue il comando in un colpo invece di guidarlo; `titolo` può essere una funzione dei dati; `voci(dati)` al posto di `fai` dà più voci in fila; ogni cento di `ordine` comincia un gruppo, con una riga di separazione. Chi ha un luogo suo apre il menu con `contestoApri(dove, dati, eventoDelBrowser)`: dà `true` se il menu ha almeno una voce. Sul disegno il menu si apre solo a riposo: durante un comando il tasto destro è Invio, e Maiusc+tasto destro sceglie un aggancio per un punto solo (`aggSolo`). **Con il dito** (tablet e telefono) lo apre la pressione lunga a riposo (`73-revisione-schermo.js`), nei luoghi `vuoto`, `selezione`, `tavola` e `finestra`: compaiono solo le voci di un comando con `tocco: true` ammesso in quel momento, e quelle che dichiarano `tocco: true`, che non devono cambiare il disegno se non passando da un comando.

| Luogo | Dati | Chi lo apre |
|---|---|---|
| `selezione` | `{ punto, ids, oggetto, maniglia }`; `maniglia` è `{ id, m }` se il puntatore è su un quadratino, o `null` | clic destro sul disegno, con oggetti scelti o su un oggetto |
| `vuoto` | `{ punto }` | clic destro sul disegno senza selezione |
| `lucido` | `{ lucido }` (il lucido) | riga del pannello Lucidi |
| `pulsante` | `{ comando, gruppo }` (nomi) | un pulsante della tavolozza o delle schede |
| `gruppo` | `{ gruppo }` | il titolo o il fondo di un gruppo di pulsanti |
| `pannello` | `{ pannello }` (id; `tavolozza` per la tavolozza) | la testata di un pannello, la presa della tavolozza |
| `libreria` | `{ blocco }` (nome) | un blocco del pannello Libreria |
| `texture` | `{ texture }` (la chiave della voce, per esempio `texture:SPINA`) | una texture del pannello Texture |
| `linguetta` | `{ tavola }` (la tavola, `null` per il Modello) | una linguetta, una carta del Tavolo |
| `tavola` | `{ tavola, punto }`, punto in millimetri di carta | il foglio nello spazio carta, fuori dalle finestre |
| `finestra` | `{ tavola, finestra, punto }` | una finestra di una tavola, che viene scelta. I dati sono quelli all'apertura: chi li mostra li rilegge dal disegno. Dentro una finestra valgono `selezione` e `vuoto` |

### G9. File corte

Dove le scelte sono molte (categorie, varianti, temi, fonti di una legenda) un pannello le mette su una riga sola, con un più in fondo che apre le altre (`src/53-file-corte.js`). Un pannello nuovo con più scelte di quante ne stiano in una riga la usa.

```js
filaCorta({ id: 'tex-categorie', etichetta: 'Categorie delle texture', pulsanti: [nodi] })
filaCorta({ id, etichetta, gruppi: [['Interni', [nodi]], ...], gruppo: 0 })   // chiusa si vede solo quel gruppo; aperta tutti, con i titoli
// classe: altre classi; molte: true se si sceglie più di una voce (scegliere non richiude)
```

Chiusa, le voci con `aria-pressed="true"` hanno la precedenza: quella scelta si vede sempre. Se ci stanno tutte il più non c'è. Il pulsante è `#<id>-piu`. Nelle prove: `filaVoce(p, 'tex-categorie', '#tex-cat-esterni')`; per la tavolozza `p.click(await strumento(p, 'taglia'))`.

## H. Formati di file e archivio

### H1. Convertitori

```js
convertitore({
  nome: 'dxf', titolo: 'DXF', estensioni: ['.dxf'], mime: 'application/dxf',
  binario: false,                          // true: leggi riceve un ArrayBuffer e scrivi può dare un Uint8Array
  copia: false,                            // true: il file aperto si lavora sempre in copia (DWG): l'app lo dice e l'originale non si riscrive
  carica: async () => { ... },             // facoltativa: prepara una volta sola ciò che serve (una libreria caricata a richiesta)
  leggi: async (contenuto, { nome }) => ({ doc: { oggetti, lucidi, blocchi }, avvisi: ['3 oggetti non convertiti'] }),
  scrivi: async (doc, opzioni) => testo
});
```

1. `leggi` e `scrivi` possono essere asincrone; ne basta una delle due. `leggi` dà il documento (anche solo `oggetti` e `lucidi`: il resto lo completa `docControlla`) oppure `{ doc, avvisi }`.
2. Chi usa i formati chiama solo: `formatoLeggi(nomeFile, contenuto)` che dà `{ doc, formato, copia, avvisi }`, `formatoScrivi(nome, doc, opzioni)` che dà `{ nomeFile, contenuto, mime }`, `convertitoreDi(nomeFile)`, `estensioniLeggibili()`, `formatiScrivibili()`.
3. Un file di un altro formato entra sempre come disegno nuovo, con un id suo. "Apri un file" (`apriFile`) accetta da solo ogni estensione registrata; con `copia: true` avvisa "Aperto in copia: l'originale resta com'è".
4. Il formato proprio (`lucido`, estensioni `.lucido` e `.json`) è il documento in JSON, con `formato` e `versione` in testa.
5. **DWG** (modulo 3): con LibreDWG compilata in WebAssembly, caricata a richiesta da `carica`. Sempre `copia: true`. La licenza GPL-3.0 dell'app viene da qui.
6. **PDF** come sottofondo (modulo 7): il lettore è una libreria di terzi caricata a richiesta, come sopra; al primo PDF serve la rete, poi resta sul dispositivo.
7. **Librerie di terzi caricate a richiesta**: sono l'unica eccezione alla regola "nessuna libreria" (deroga in `docs/progetto.md`). Stanno in una cartella `lib/` accanto alla pagina, con licenza e provenienza scritte; non entrano in `index.html`. La regola di sicurezza della pagina oggi non le lascia eseguire: chi aggiunge la prima allarga la riga in `src/00-pagina.html` del minimo che serve (`script-src` con `'self'`, `'wasm-unsafe-eval'` per WebAssembly), lo scrive nelle deroghe e aggiorna la prova in `prove/regole.test.mjs`; i file vanno aggiunti a `LIBRERIE` in `build.mjs`, che ne scrive le impronte nel service worker: non si scaricano all'installazione, entrano nella memoria al primo uso e ci restano anche dopo un aggiornamento.
8. **three.js** (`lib/three/`, licenza MIT) disegna la vista 3D: non è un convertitore, ma segue le stesse regole. Si carica al primo uso della vista 3D e non entra nel motore: solidi, sezioni e prospetti si calcolano senza.
9. **La regola com'è adesso**: `script-src` con le impronte della build, `'self'` (lettore di PDF, modulo 7) e `'wasm-unsafe-eval'` (LibreDWG, modulo 3); `connect-src` con `'self'` (il file wasm dalla cartella dell'app) e l'indirizzo del servizio dell'assistente (modulo 5); quando in `dropbox.json` c'è la chiave, la build aggiunge a `connect-src` solo `https://api.dropboxapi.com` e `https://content.dropboxapi.com` (K4), altrimenti restano chiusi. Altri indirizzi esterni non ce ne sono; `worker-src 'self'`. La controlla `prove/regole.test.mjs`. I file di `lib/pdfjs/` (2,9 MB) e di `lib/libredwg/` (11,5 MB) non stanno in `FILE`: entrano nella memoria dell'app dopo il primo uso, e al primo PDF e al primo DWG serve la rete. Chi aggiorna l'app e li aveva già li ritrova: il service worker nuovo li prende dalla memoria vecchia, se l'impronta è quella giusta, altrimenti dalla rete.
10. **Chi usa i formati da un altro modulo**: `dxfLeggi`, `dxfScrivi`, `dwgLeggi`, `dwgScrivi`, `espSvg`, `espImmagine(doc, { zona, largo, alto })` (PNG in base64, la usa `guarda` dell'assistente quando non c'è una proposta), `stampaFinestra({ tavole })`, comando `stampa` con `tavole` ("tutte", oppure nomi separati da virgole: un documento solo, ogni pagina del suo formato): tabella in `docs/moduli/formati.md`, sezione E.

### H2. Dove stanno i dati

| Che cosa | Dove | File |
|---|---|---|
| preferenze `D = { schema, imp }` | localStorage, voce `lucido-dati` | `30-archivio.js` |
| disposizione dell'interfaccia: `D.imp.disposizione` (quella in uso), `D.imp.disposizioni` (`[{ nome, disposizione }]`, quelle salvate) | con le preferenze. Sono di ogni dispositivo: la sincronizzazione non le porta | `55-disposizione.js` |
| aiuti al disegno: `D.imp.passi` (`{ griglia, snap, polare }`), `D.imp.agganci` (`{ estremo: true, ... }`) | con le preferenze; ciò che manca vale il predefinito | `56-area.js`, `63-agganci.js` |
| disegni | IndexedDB `lucido-magazzino`, negozi `indice` e `disegni` | `31-magazzino.js` |
| allegati dei sottofondi | IndexedDB, negozio `allegati` | `31-magazzino.js` |
| ultimo disegno aperto, tema, avvio | localStorage, voci `lucido-ultimo`, `lucido-tema`, `lucido-avvio` | |
| segreti dei moduli (chiave dell'assistente, gettoni di Dropbox) | localStorage, voci proprie `lucido-assistente`, `lucido-dropbox` (e `lucido-dropbox-attesa` mentre si collega); mai in `D`, mai nei disegni, mai nella copia di sicurezza, mai nella cartella su Dropbox | del modulo |
| libreria personale (blocchi e loro storia) | localStorage, voce `lucido-libreria`; entra nella copia di sicurezza (campo facoltativo `libreria`) e viaggia con la voce `libreria` (K4) | `libPersonaliScrivi` |
| texture personali e loro storia | localStorage, voce `lucido-texture`; entra nella copia di sicurezza (campo facoltativo `texture`) e viaggia con la voce `texture` (K4) | `texPersonaliScrivi` |
| memoria della sincronizzazione (revisioni e impronte dell'ultimo allineamento, eliminazioni da portare su Dropbox) | localStorage, voce `lucido-sincronizza`; non entra nella copia di sicurezza | `39-sincronizza.js` |
| quando si è fatta l'ultima copia di sicurezza e quando la si è ricordata | localStorage, voce `lucido-ultima-copia`; di questo dispositivo, non entra nella copia | `31-copia.js` |
| proposta in attesa e conversazione con l'assistente, una voce per disegno | IndexedDB `lucido-attesa`, un archivio a parte: non entra nei disegni, nella copia di sicurezza né su Dropbox; mai la chiave | `31-attesa.js` |

### H3. Magazzino

Tutte promesse, nessuna lancia: `magazzinoElenco()`, `magazzinoLeggi(id)` (esito `ok`, `assente`, `illeggibile`, `chiuso`), `magazzinoSalva(doc, { tenere, se })` (vero o falso), `magazzinoElimina(id, { se })`, `magazzinoTutti()`. `se` è il `modificato` che il disegno salvato deve avere ancora (`null`: non deve esserci): se nel frattempo è cambiato non si scrive nulla e la risposta è falso; controllo e scrittura sono un'operazione sola. Lo usa chi scrive un disegno senza averlo aperto (sincronizzazione). Un disegno che non si legge resta dov'è e non viene mai sovrascritto. `magazzinoUsa(deposito)` cambia ciò che sta sotto (nelle prove: `magazzinoFinto()`).

### H4. Salvataggio

1. Ogni passo del registro fa partire `daSalvare()`: il disegno si scrive da solo dopo 0,7 secondi. `salvaDisegno()` lo scrive subito e risponde vero o falso. Un modulo che cambia il disegno senza passare dal registro (non dovrebbe) chiama `daSalvare()`.
2. L'esito è a schermo accanto al nome (`esitoDisegno()`): "Salvato alle 10:42", "Da salvare", "Non salvato", "Non resta salvato". Se non riesce compare la striscia con Esporta e Riprova.
3. Stato che un modulo può leggere: `disegnoDaSalvare`, `disegnoNonSalvato`, `archivioChiuso`, `altraScheda`, `INDICE` (le voci dell'elenco), `inCorso` (lavori lunghi non finiti: chi ne fa uno lo alza e lo riabbassa, le prove lo aspettano).
4. Disegni interi: `nuovoDisegno(nome, doc)`, `apriDisegno(id)`, `apriUltimo()`, `rinominaDisegno`, `eliminaDisegno`, `apriFile()`, `scaricaDisegno(formato)`, `aggiornaIndice()`.

### H5. Allegati

`allegatoMetti({ disegno, nome, tipo, dati })` dà l'id (`dati`: Blob o ArrayBuffer; con `id` e `creato` l'allegato conserva quelli che aveva su un altro dispositivo), `allegatoLeggi(id)`, `allegatoTogli(id)`, `allegatiDi(idDisegno)`, `allegatiTutti()` (tutti, senza i dati). Eliminare un disegno non toglie i suoi allegati: lo fa il modulo 7, che sa quali sono ancora in uso.

### H6. Elenco di comandi

Un disegno, o una sua parte, scritto come elenco di comandi in JSON: lo prepara un assistente esterno con la skill (H8), oppure a mano. Dettagli in `docs/moduli/elenco.md`.

```json
[
  { "nome": "perimetro", "comando": "muro", "argomenti": { "punti": [[0, 0], [6, 0], [6, 4], [0, 4]], "chiudi": true } },
  { "comando": "porta", "argomenti": { "muro": "$perimetro.0", "distanza": 1.5, "lato": [2, 1] } }
]
```

1. `comando` è il nome nel registro, `argomenti` quelli dello schema. `nome` è facoltativo e serve a chi viene dopo: `$perimetro.0` è il primo oggetto creato, `$perimetro` vale per tutti nei parametri di tipo `oggetti` e per il primo in quelli di tipo `oggetto`. Gli id del disegno non si usano.
2. Valgono i comandi che cambiano il disegno, tranne quelli dei gruppi `file`, `vista`, `tavole` e `sottofondi`, i passi del registro e quelli con `assistente: false` (`elcAmmesso`).
3. Il punto di inserimento si somma ai parametri di tipo `punto` e `punti`. Un parametro che è una direzione o uno spostamento non deve avere quel tipo.
4. Un lucido che c'è già resta com'è e riceve gli oggetti: `lucido` con `nuovo` o `imposta` su di lui non cambia nulla.
5. `elcProva(doc, voci, punto)` prova tutto su una copia e dà `{ ops, oggetti, errori, note }`; `elcProponi(lavoro, prova, titolo)` ne fa una proposta con un passo solo. Le proposte, di chiunque siano, si sfoltiscono con `elcTogli(proposta, ids)` ed `elcSposta(proposta, da, a)`.
6. Le istruzioni per scrivere un elenco non stanno più nell'app: le dà a pezzi il motore da terminale (H8).
7. Al posto dell'elenco si può dare la descrizione di un edificio (N5): `elcLeggi` la riconosce da `piani`, la traduce in un elenco, e gli errori dicono il punto della descrizione (`dove`) al posto del numero del comando.

### H8. Motore da terminale e skill

Lo stesso motore dell'app, usato con node e senza browser. Serve alla skill, cioè a un assistente in una chat che ha un ambiente in cui eseguire comandi.

| Pezzo | Che cosa fa |
|---|---|
| `motore/carica.mjs` | carica i file di `src/` che non toccano la pagina. È lo stesso caricamento delle prove (`prove/carica.mjs` lo usa) |
| `motore/istruzioni.js` | i testi per chi scrive un elenco, generati dal registro: `motIndice(doc)`, breve, e `motComandi(nomi)`, i comandi chiesti per intero. È uno script comune come quelli di `src/`, letto dopo di loro |
| `motore/lucido.mjs` | il programma: `node motore/lucido.mjs` e un verbo |
| `skill/SKILL.md` | l'unico file della skill: come scaricare la repo e quale comando dare per primo |
| `skill/lucido-skill.zip` | il pacchetto, fatto dalla build da `skill/SKILL.md`; l'app lo offre nelle Impostazioni |

1. **Verbi**: `istruzioni` (anche senza verbo), `comandi <nomi>`, `libreria <parole>`, `regole <parole>`, `disegna <elenco.json>`, `edificio <descrizione.json>` (N5; senza file spiega la forma), `leggi <file>`. Un blocco nuovo aggiunge i suoi verbi a `VERBI`, e si presenta da solo nelle istruzioni: la skill non cambia.
2. **`disegna`** prova ogni comando dell'elenco (`elcControlla`) e scrive nella cartella indicata `.lucido`, `.dwg` e un'anteprima. Con anche un solo errore non scrive nulla, dice tutti gli errori ed esce con codice 1. Con `--su` parte da un file che c'è già.
3. **Allineamento**: la skill contiene solo il modo di scaricare la repo dal ramo main. Ciò che cambia con le versioni (comandi, libreria, regole, verbi) sta nella repo. `SKILL.md` si tocca solo se cambia il modo di scaricare o di partire: allora va reinstallata, e si scrive nell'handoff.
4. Il pacchetto è uguale a parità di contenuto (nessuna data vera dentro), così la build non lo cambia da sola. Entra fra i file che l'app tiene in memoria: si scarica anche senza rete.
5. `--formati` ammette anche `ifc` (O5), se il disegno ha un edificio.
6. Nessuna dipendenza oltre a node 20.11. L'anteprima PNG la scrive `motore/immagine.mjs` dalle stesse primitive dell'app, con caratteri a tratti larghi come quelli veri: serve a controllare, non a consegnare.

## I. Notizie e stato

Chi cambia qualcosa lo dice con `notizia('nome', dato)`; chi deve ridisegnarsi ascolta con `alla('nome', fn)`.

| Notizia | Quando |
|---|---|
| `tavola` | si è passati a un'altra tavola, al Modello, dentro o fuori da una finestra, o è cambiata la finestra scelta |
| `documento` | un passo, un annulla, un ripeti, un'operazione di un comando in corso |
| `selezione` | cambia la selezione |
| `vista` | pan, zoom, misure dell'area |
| `comando` | riga di comando: richiesta, storia |
| `proposta` | aperta, cambiata, accettata, rifiutata |
| `stato` | un interruttore della barra di stato |
| `salvataggio` `indice` | esito del salvataggio, elenco dei disegni |
| `aperto` | è stato aperto un altro disegno: `W` è nuovo |
| `pizzico` | un secondo dito ha toccato il disegno: il gesto cominciato con il primo non conta più, da qui le due dita trascinano e ingrandiscono |
| `puntatore` | il mouse si è mosso sul disegno (dato: il punto) |
| `modo` `tema` | computer, tablet o telefono; tema chiaro o scuro |
| `eliminato` | un disegno è stato tolto dal magazzino (dato: il suo id) |
| `sincronizza` | la sincronizzazione ha cambiato stato |
| `laterale` | un pannello si è aperto o chiuso (dato: il suo id) |
| `assistente` | la conversazione è andata avanti: chi la conserva la salva (`68-attesa.js`) |
| `disposizione` | è cambiato il posto di barre, pannelli o pulsanti |

Globali della pagina: `D` (preferenze), `W` (il disegno aperto: `{ doc, registro, selezione, vista, sessione, lettura, tavola, finestra, scelta }`), `INDICE`, `AREA` (le due tele). `W` cambia quando si apre un altro disegno: non se ne tiene una copia, si ascolta `aperto`.

## J. Che cosa aspetta ogni modulo

Tutti leggono le sezioni A e B, poi le proprie.

1. **Disegno, modifica, agganci**: C2, C3, C4, D, E1, F2, G3. Comandi di disegno (PL, A, REC, T, DIM, H) e di modifica (M, CO, RO, MI, O, TR, EX, F, scala), tipi `quota` e `tratteggio`, agganci a estremo, medio, centro, intersezione (`agganci` dei tipi, `primIncroci`), POLARE.
2. **Selezione, filtro, proprietà**: F1, F2, C3 (campi), E1, G4. Riquadri a finestra e a interseca con `puntatore` e `sovrapposizione`, filtro per tipo, lucido e proprietà, pannello Proprietà che scrive con il comando che registra.
3. **Formati, esportazioni, stampa**: H1, H7, C1, C2, C7. DXF in lettura e scrittura, DWG con LibreDWG in copia, tavole e stampa.
4. **Guida, suggerimenti, scorciatoie**: F3, D4, G. Schermata della Guida e catalogo dei comandi generati dal registro, riquadro al passaggio su ogni `[data-comando]`.
5. **Assistente**: D3, D4, E3, C5, H2 (segreti). Pannello laterale, chiave inserita da chi usa l'app con i passi scritti in chiaro, strumenti da `comandiStrumenti`, ogni modifica in proposta, immagini e schizzi in ingresso.
6. **Libreria edilizia**: C2, C3, C1 punto 6, D. Tipi `muro`, `porta`, `finestra`, blocchi pronti per categoria (impianti, arredi fissi, arredi mobili, sanitari), comando per inserirli.
7. **Riferimenti e sottofondi**: C5, H5, H1 punti 6 e 7. Caricamento di immagini e PDF, xref, resa dei generi `disegno` e `pdf`, comandi per mettere, scalare su due punti noti, ritagliare, togliere.

## K. Tablet e telefono, sincronizzazione

1. **Modo**: `modoDi()` dà `desktop`, `tablet` o `telefono`; è in `body[data-modo]` e in `W.lettura`. Su tablet e telefono oggi restano barra, disegno (un dito trascina, due ingrandiscono), linguette, il pulsante `#tutto` e l'elenco dei disegni.
2. **Revisione da tablet e telefono** (file 19, 49, 73; `docs/moduli/revisione.md`). A mano si usano solo i comandi con `tocco: true`: misura, area, nuvole, note.
   - **Barra** (`#rev-barra`): si genera da `comandiElenco().filter(c => c.tocco)`. Chi ha un'icona ha un pulsante finché c'è posto, il resto sta in Altro. Un modulo che vuole un suo comando lì gli dà `tocco: true`, e basta.
   - **Dialogo** (`#rev-voce`): al posto della riga di comando mostra la richiesta in corso, le opzioni come pulsanti, il campo per testi e numeri, e alla fine l'esito.
   - **Mira**: quando un comando chiede un punto o un oggetto il dito appoggiato non risponde ancora: mostra una lente, si trascina fino al punto, e la risposta parte quando si alza. Un secondo dito annulla la mira e sposta il disegno.
   - **Misura che resta**: chi misura può lasciare `lavoro.misurato = { punti, chiusa, testo }` (punti in metri): a schermo si vede finché non parte un altro comando.
3. **Assistente su telefono**: la zona `#laterali` su tablet e telefono sta sopra il disegno; il modulo 5 decide come aprirla.
4. **Sincronizzazione** (file 19, 39, 49, 72; `docs/moduli/sincronizza.md`). Sostituisce la regola di prima, in cui vinceva il più recente:
   - **Unità**: il disegno intero. Che cosa è cambiato si decide con la revisione di Dropbox e con l'impronta del contenuto all'ultimo allineamento, mai con l'ora dei dispositivi. `vista` e `modificato` non contano come modifiche.
   - **Conflitto**: se lo stesso disegno è cambiato su due dispositivi restano tutti e due. Quello arrivato prima su Dropbox tiene il suo id; l'altro diventa un disegno nuovo, con un id suo e il nome `Pianta (copia del 31-12-2026 10.42)`.
   - **Eliminazioni**: segnate su Dropbox per 90 giorni. Un disegno eliminato da una parte e cambiato dall'altra resta.
   - **Allegati**: viaggiano con i disegni che li nominano, prima di loro. Fuori dalla cartella restano preferenze, disposizioni, chiavi e gettoni.
   - **Scritture**: sempre condizionate, qui con `se` (H3), su Dropbox con la revisione. Ciò che non si legge, da una parte o dall'altra, non viene mai sovrascritto.
   - **Altri dati**: un modulo che ha dati suoi da portare sugli altri dispositivi li registra dal proprio file:

```js
sincVoce({
  nome: 'libreria',                        // minuscole, cifre e trattini: il file è voci/libreria.json
  leggi: async () => valore,               // dati semplici (JSON); null o undefined: non c'è nulla da mandare
  scrivi: async (valore, letto) => true,   // letto: ciò che leggi aveva dato. false se nel frattempo è cambiato o se non si riesce a scrivere: si riprova
  unisci: (mio, altro) => valore           // chiamata solo se il valore è cambiato da tutte e due le parti
});
```

   Chi cambia i suoi dati chiama `notizia('sincronizza-voce', nome)`: il giro parte poco dopo. Che cosa c'è nel valore lo decide il modulo.

## L. Prove

1. `node prove/tutte.mjs` rifà la build ed esegue tutto, in parti che girano insieme (`PARTI=1` le mette in fila); `--veloci` salta il browser. Una sola: `node --test prove/nucleo.test.mjs`. Per le prove a schermo: `GIRI=1280` o `SOLO=390-scuro` riducono i giri della dotazione; `IMMAGINI=/cartella` salva alcune schermate.
2. **Senza browser** (`prove/carica.mjs`): `nucleo()` carica tutto il nucleo; `banchetto()` dà `{ m, lavoro, doc, esegui(nome, argomenti, opzioni), riga(...righe), oggetti(), storia() }`; `magazzinoFinto()`, `depositoFinto()`; `semplice(valore)` per confrontare ciò che viene dal nucleo.
3. **Con il browser** (`prove/banco.mjs`): `pagina({ largo, alto, tema, tocco })` dà `{ p, contesto, chiudi }` con l'app pronta; `riga(p, 'L 0;0 4;0', '')`, `stato(p)`, `oggetti(p)`, `esegui(p, nome, argomenti, fonte)`, `clicDisegno(p, [x, y], { modifiers })`, `trascinaDisegno(p, da, a)`, `schermoDi(p, punto)`, `tinta(p, punto, ruoli)`, `salvato(p)`, `tela(p)`, `composta(p, dove)`, `vai(p, 'disegni')`, `scarico`, `avvisoIntero`, `finestraAperta`, `quieta`. Il banco copia anche la cartella `lib/`. Il servizio finto dell'assistente è `servizioFinto()` in `prove/assistente-banco.mjs`: nessuna prova fa richieste vere.
4. `composta(p, dove)` va chiamata in ogni schermata e pannello nuovo: nessuno scorrimento laterale, bersagli di almeno 44 px (24 nell'area di lavoro su computer), testi con contrasto di almeno 4,50 misurato a schermo, nessuna didascalia fissa.
5. Modelli da cui partire: `prove/nucleo.test.mjs` per un comando o un tipo, `prove/lavoro-schermo.test.mjs` per un gesto a schermo; l'ultima prova di quel file registra un pannello, una voce di menu, un interruttore e un gesto come farebbe un modulo.

## M. Fonti, tipologie, nodi, regole

1. **Fonti** (`37-libreria-fonti.js`). Una voce della libreria dice da quale testo viene con `fonte: ['neufert', 130]`, o con più coppie `[['neufert', 130], ['allen', 41]]`: id di `LIB_FONTI` e pagina del libro stampato, non del file. Senza `fonte` la voce è della libreria stessa. I disegni sono sempre propri: dalla fonte vengono misure e schemi, mai figure. `stato: 'verificare'` dice che una misura va confrontata con la norma in uso.
2. **Filtri**. `libFiltra(voci, filtri)` è l'unico punto in cui si sceglie: genere, categoria, fonte, vista, scala, stato, larghezza, profondità, parole. Lo usano il pannello Libreria, a mano, e il comando LIBRERIA, cioè anche l'assistente. Una categoria nuova di blocchi si aggiunge a `LIB_CATEGORIE` e a `LIB_SOGLIE`. Le categorie lunghe si sfogliano a parti (`libParte`): i nodi per nome, `LIB_PARTI_NODI`, le stratigrafie per genere, le regole per tema.
3. **Voce del catalogo**, oltre a C1 punto 6: nel nono posto si aggiungono, tutti facoltativi, `fonte`, `vista` (`pianta` se manca, `prospetto`, `fianco`, `sezione`), `stato`, `parole` (per la ricerca), `ruoli`, `tipologia`.
4. **Dettagli** (`tipo: 'dettaglio'`): nodi e stratigrafie hanno i livelli 5, 10 e 20 e, come `oggetti`, quello di 1:50, che vale fino a 1:150; oltre non si disegnano. `libLivelloFine(scala)` sceglie anche 2, 5 e 10; `libLivello` resta com'era, da 20 in su. Scritte e richiami solo fino a 1:20. I segni si fanno con `37-dettagli.js`.
5. **Penne nei blocchi**: un oggetto dentro un blocco tiene la sua `penna`, come già il suo `tipoLinea`.
6. **Texture nei blocchi pronti**: un blocco della libreria porta nel campo `texture` le definizioni che usa, come quelli personali; entrando nel disegno gliele lascia.
7. **Materiali** (`LIB_MATERIALI`): sono dell'app, non del documento, e si indicano con il loro id. Un id non cambia e non si toglie: starebbe nei disegni. Ognuno dice la sua texture in sezione, oppure la linea se è un foglio. Le proprietà termiche non ci sono ancora.
8. **Tipologie nel documento**: `doc.tipologie = [{ id: 'k7', di, codice, titolo, strati: [{ materiale, spessore, titolo? }], origine?, fonte?, stato?, cambiata? }]`, campo presente solo se ce n'è almeno una. `di`: muro, tramezzo, solaio, tetto, terra, controsoffitto. Si scrive solo con `tplScrivi`. TIPOLOGIA, azione nuova, con il nome di una stratigrafia della libreria la copia nel disegno, di qualsiasi genere, con il primo codice libero; se c'è già dice quale. Una tipologia scritta male si salta all'apertura. Non alza la versione del formato: chi non la conosce vede muri senza strati. `di` può essere anche porta, finestra o pilastro: al posto degli strati ci sono `campi` (le misure che il pezzo prende) e, se servono, `dati` liberi (materiale, vetro, note). Porta, finestra e pilastro hanno `tipologia`, facoltativo. `tplDelPezzo(doc, o)` dà la tipologia che il pezzo segue, `tplDiversi(t, o)` i campi cambiati a mano: un pezzo cambiato a mano resta com'è e si conta come diverso. `tplRicava(ctx, oggetti)` crea quelle che mancano. Un cambio di larghezza tiene fermo il cardine della porta, il centro di finestre e due ante; chi non ci sta nel muro resta com'era.
9. **Muro**: `tipologia` (facoltativo) è l'id di una tipologia del disegno; `rovescio: true` mette il primo strato a destra di chi va da `da` ad `a` invece che a sinistra. Il primo strato è l'esterno. Lo spessore del muro resta il dato che conta: se non è la somma degli strati, perché cambiato a mano, il muro si disegna senza strati e non segue più la tipologia. La tipologia di un muro può avere anche solo `campi: { spessore }`, finché non riceve gli strati. Gli strati si vedono da 1:70 in giù, con le campiture da 1:35.
10. **Nodi**: un nodo dichiara in `ruoli` le stratigrafie che mette insieme, le riceve già risolte, e in `serve: { ruolo: 'criteri' }` (nono posto della voce) che cosa devono avere (`NOS_CRITERI`, `37-nodi.js`): nessuno spessore di strato è scritto nel disegno del nodo, che è `disegno(livello, scelte)`. Il comando NODO ne fa un blocco del disegno con `origine.nodo`, `ruoli` e `tipologie` (una copia di quelle usate). Quando cambia una tipologia del disegno i suoi nodi si rifanno nello stesso passo (`nosDopoPasso`); se non possono, o se la tipologia è eliminata, restano com'erano. Un richiamo che parla di uno strato passa da `nosDi`. AGGIORNABLOCCHI rifà un nodo di un'edizione prima con i suoi ruoli. NODO, azione cambia, con `nodo` mette quel nodo al posto dei blocchi indicati.
11. **Regole** (`LIB_REGOLE`): misure e regole scritte, ognuna con la fonte. Le leggono il pannello e il comando REGOLE. Non sono norme. Quelle che si misurano sul modello le usano i controlli (sezione P), che leggono il valore dal testo della regola: un testo come `da 85,00 a 95,00 cm` vuol dire minimo e consigliato.
12. **Esiti lunghi**: un comando di sola lettura può dichiarare `accorcia(esito, limite)`: quando l'esito intero non entra in una risposta, l'assistente riceve quello corto. Lo usano LIBRERIA e REGOLE.

## N. Modello dell'edificio

Dalla pianta si ricava un modello: niente si disegna due volte. Motore in `37-modello*`, documento `docs/moduli/modello.md`.

1. **Piani** (`doc.piani`, campo presente solo se ce n'è almeno uno). Le piante stanno affiancate nel Modello. `zona` è il riquadro che ne raccoglie gli oggetti: un oggetto è del piano nella cui zona cade il suo punto (`mdlPunto`), un'apertura segue il suo muro. Nessun oggetto porta scritto il suo piano. Ciò che sta fuori da ogni zona (sezioni, legende) non è nel modello. Un piano solo può stare senza `zona`: allora prende tutto.
   - `quota`: pavimento finito, dallo zero dell'edificio. `altezza`: netta, da pavimento a soffitto. Fra il soffitto di un piano e il pavimento di quello sopra sta il solaio.
   - `origine`: il punto del disegno che corrisponde allo 0;0 dell'edificio. Il punto vero è punto meno origine.
   - Si scrivono solo con `mdlScrivi`, si leggono con `mdlPiani(doc)`, in ordine di quota. Un piano scritto male si salta all'apertura. `VERSIONE_DOC` non sale.
   - Senza piani il disegno vale come un piano terra provvisorio, quota 0 e altezza 2,70, e chi lo usa lo dice.
2. **Chi sta dove**: `mdlQuadro(doc)` dà i piani con i loro oggetti, ciò che resta fuori e le misure presunte. Si tiene da parte finché il disegno non cambia.
3. **Altezze**: `mdlAlzato(doc, oggetto, piano)` dà `{ da, a, presunte }`, le quote dal pavimento del piano. Un muro o un pilastro senza `altezza` arriva al soffitto: non è una misura presunta. Una porta o una finestra senza altezza o davanzale prende i valori di `MDL_TIPICHE`, ognuno con la fonte o senza, e compare in `presunte`: chi la mostra deve dirlo, e chi conta quantità la lascia vuota.
4. **Vani**: il nome di un vano è quello dell'oggetto `vano` che ci sta dentro; se manca, il testo, come prima. `edilMaglie(doc, buono)` dà i contorni senza nomi.
5. **Descrizione dell'edificio**: un JSON in metri, la via breve per chi scrive un edificio intero (motore H8, finestra Importa un elenco). La forma sta in `MDL_FORMA` e in `docs/moduli/modello.md`; `mdlTraduci(descrizione)` ne fa `{ comandi, dove, errori }`, cioè un elenco H6. Ogni chiave sconosciuta è un errore, con il punto in cui sta.
6. **Identità**: un elemento si indica con il suo id nel disegno. L'identificativo per gli scambi si calcola da lì (`modello-dati.md`, C3).

## O. Viste e tre dimensioni

Sezioni, prospetti, assonometrie, IFC e vista 3D vengono dagli stessi solidi, uguali nell'app e da terminale. Motore in `37-viste*`, documento `docs/moduli/viste.md`.

1. **Solidi**: `vstSolidi(doc)` dà `{ corpi, avvisi }`. Un corpo è `{ id, tipo, piano, ruolo, famiglia, lucido, celle }`; una cella è un poliedro convesso chiuso, `{ facce: [{ n, punti }] }`, con i punti `[x, y, z]` in metri nelle coordinate dell'edificio (X est, Y nord, Z in alto) e le facce viste da fuori in senso antiorario. `ruolo`: muro, solaio, tetto, pilastro, trave, scala, telaio, anta, vetro. Un modulo aggiunge i solidi di un tipo suo con `vstForma('tipo', (oggetto, { doc, piano }) => [{ ruolo, celle }])`.
2. **Che cosa conta**: gli elementi delle zone dei piani, anche sui lucidi spenti: un prospetto non perde il tetto perché in pianta è nascosto. Una scala disegnata come `arrivo` è la stessa del piano di sotto e non conta. Un muro o un pilastro senza altezza arriva al soffitto, e sotto un tetto fin dove comincia il tetto.
3. **Giunti**: fra due celle della stessa famiglia che continuano sullo stesso piano non c'è linea. `vstSpigoli(corpi)` dà gli spigoli veri; li usano le viste e il 3D.
4. **Viste**: `vstVista(corpi, { verso, alto, taglio, terra })` dà `{ linee: [{ a, b, ruolo }], anelli: [{ punti, isole }], tagliate }` in metri, sul piano di chi guarda. Ciò che è nascosto non c'è. L'oggetto `vista` le disegna; segue il modello e non si modifica a mano, si scompone.
5. **IFC**: `vstIfc(doc)` dà il testo di un file IFC4. L'identificativo di ogni elemento si calcola da `doc.id` e dal suo id: rifare il file non lo cambia. Convertitore `ifc`, di sola scrittura.
6. **Arredi** (`38-arredi*`): un pezzo della libreria inserito in pianta, dal lavabo all'albero, ha una sola forma, da cui vengono prospetto, sezione, 3D e IFC. `arrForma('famiglia', v => [{ materia, gruppo, celle }])` la descrive nelle coordinate del blocco, con z da terra; vale per tutte le misure della famiglia. Le altezze stanno in `ARR_ALTEZZE`, uguali a `misure/altezze.csv`. L'ingombro in pianta è quello del simbolo. `vstSolidi(doc, livello)`: 50, 100 o 200, secondo la scala; 3D e IFC usano 50. Un corpo di arredo ha `ruolo: 'arredo'`, la sua `materia` e i suoi `spigoli` già pronti. Nelle viste due linee di arredo più vicine di 0,30 mm sulla carta diventano una (`vstSfoltisci`). Un arredo su un lucido spento non c'è. `arrPezzi({ NOME: [[segno, da, a, materia]] })` descrive una voce fatta di pezzi dritti che in pianta ci sono già. L'inserimento ha un campo facoltativo `altezza`, solo per le famiglie di `ARR_REGOLA`. Le voci di `ARR_SUL_TETTO` prendono la quota dal tetto.
7. **Vista 3D** (`67-viste-3d.js`): mostra lo stesso disegno, con la stessa selezione. Si guarda, si sceglie e si cambiano le proprietà; si disegna in pianta. Un comando guidato che chiede un punto riporta alla pianta.

## P. Controlli

Le regole di progetto messe alla prova sul modello. Motore in `37-controlli*`, documento `docs/moduli/controlli.md`.

1. **Stanza**: `ctlStanze(doc)` legge dal modello i locali come servono ai controlli: `{ nome, usi, piano, contorno, dimensioni, area, alta, pezzi, porte, finestre, pareti }`. `ctlAmbiente('BAGNO-DOCCIA')` dà la stessa forma da un ambiente tipo della libreria: un controllo non sa da dove viene la stanza.
2. **Controllo**: una voce di `CTL_CONTROLLI`, `{ id, regole, su, usi, accessibile, prova }`. `su` è `stanza` oppure `oggetto` (con `tipo`); `usi` limita ai locali di quel genere; `accessibile: true` vale solo se si chiede l'accessibilità. `prova(cosa, di, contesto)` chiama `di(esito, regola, { testo, misura, serve, ids, punto })`.
3. **Valori**: un controllo non scrive misure sue, le prende con `ctlValori('BAGNO-09')` dal testo della regola, in metri. Cambiare la regola cambia il controllo.
4. **Esito**: `errore` (non si può usare: porta bloccata, pezzi uno sull'altro), `avviso` (sotto il minimo della regola), `consiglio` (sotto la misura consigliata, o una regola di comodità). Ognuno dice regola e fonte, dove, quanto c'è, quanto serve e quanto manca.
5. `ctlProva(doc, { vano, accessibile, casa })` dà `{ esiti, conta, controllate, avvisi }`. Il comando `controlli` (CT) è di sola lettura. Un'altezza presunta non si controlla: la dice `avvisi`.
6. Un tipo di oggetto o un modulo aggiunge i suoi controlli con `ctlControllo({ ... })`, dal proprio file.
