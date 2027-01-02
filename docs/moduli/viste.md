# lucido - viste e tre dimensioni

Sezioni, prospetti, assonometrie, file IFC e vista 3D, tutti dagli stessi solidi. Il contratto è `contratti.md`, sezione O; il modello da cui si parte è in `modello.md`.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-viste-solidi.js` | da ogni elemento dell'edificio ai suoi poliedri convessi: `vstSolidi` |
| `src/37-viste-vista.js` | spigoli veri, linee nascoste, taglio, contorni del tagliato: `vstSpigoli`, `vstVista` |
| `src/37-viste-tipi.js` | tipi `sezione` (la linea in pianta) e `vista` (il disegno), quote dei piani |
| `src/37-viste-ifc.js` | `vstIfc` e il formato IFC4, di sola scrittura |
| `src/38-arredi-altezze.js`, `src/38-arredi-forme.js`, `src/38-arredi-fuori.js`, `src/38-arredi-luoghi.js`, `src/38-arredi.js` | oggetti della libreria: altezze; forme di sanitari, cucina e arredi; di verde, mezzi, persone, arredo urbano ed esterni; di luoghi pubblici, sport, serramenti, scale e accessibilità; dal pezzo in pianta ai solidi |
| `src/67-viste-comandi.js` | comandi SZ e VS, provati con node |
| `src/67-viste-cubo.js`, `src/17-viste.css` | cubo di navigazione, su una tela sua, senza librerie |
| `src/67-viste-3d.js` | vista 3D con three.js, comando 3D, voci dei menu |
| `src/47-aiuto-viste.js` | voci della Guida, capitolo Modello dell'edificio |
| `lib/three/` | three.js 0.188.0, non modificata, con licenza e provenienza |
| `prove/viste*.test.mjs`, `prove/arredi*.test.mjs` | prove senza browser e a schermo |

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `sezione` | SZ | linea di taglio, da che parte si guarda, posto del disegno; lettera automatica |
| `vista` | VS | i quattro prospetti, uno solo, un'assonometria, o un altro disegno di una sezione |
| `tredi` | 3D | apre e chiude la vista 3D; solo nell'app |

Nella descrizione dell'edificio: `"viste": ["prospetti"]` e `"sezioni": [{ "da": [..], "a": [..], "guarda": [..] }]`. Dal terminale `--formati ifc`; nell'app menu File, Esporta in IFC.

## C. Come funziona

1. **Solidi**: ogni elemento è un insieme di celle convesse e chiuse. Un muro si divide alle aperture; sotto un tetto si taglia con le sue falde, e da qui nascono i timpani.
2. **Spigoli**: su ogni lato si guarda quanto pieno c'è intorno. Un giro intero o mezzo giro non è uno spigolo: per questo fra due pezzi dello stesso muro, o fra muro e solaio a filo, non c'è linea.
3. **Linee nascoste**: calcolate in modo esatto, faccia per faccia, non da un'immagine. Le linee hanno la misura vera e si quotano.
4. **Tagliato**: i pezzi tagliati di muri, solai, tetti, travi, pilastri e scale si uniscono in un contorno solo, con tratto spesso e fondo.
5. **Viste vive**: si rifanno quando cambia il modello. Se costano più di 0,20 secondi, nell'app si rifanno quando ci si ferma. Chi scrive un file o lavora da terminale ha sempre quelle giuste.
6. **Cubo**: nord e facce sono quelli del disegno; Fronte è il lato sud. Alto è la pianta di sempre, sulla tela di sempre.
7. **Vista 3D**: di fronte a una faccia si guarda senza prospettiva, altrimenti con la prospettiva. I colori vengono dai ruoli dei temi: un plastico, non un render. "Fino a un piano" toglie ciò che sta sopra, copertura compresa. Dove due pezzi si toccano le facce non si disegnano (`trediScoperte`): affiorerebbero come fili chiari sulla facciata.
8. **IFC**: piani, muri con aperture e infissi, solai, tetti, travi, pilastri, scale, vani con superficie, tipologie. Una misura presunta è scritta come tale fra i dati dell'elemento.

9. **Arredi**: 340 voci della libreria hanno una forma sola, per famiglia e regolata sulle misure della voce. Le voci disegnate di fronte, di fianco o in sezione restano disegni; stalli, campi, piste, spazi di manovra e fori restano piani. Le forme seguono posto, angolo, specchio e scala del pezzo; un blocco fatto di altri blocchi porta le forme di ciò che ha dentro.
10. **Livelli**: fino a 1:50 il dettaglio (conche, fuochi), fino a 1:100 la forma, oltre il volume. 3D e IFC usano il dettaglio.
11. **Poche linee**: in una vista due linee di arredo più vicine di 0,30 mm sulla carta diventano una; vincono l'edificio e le linee più lunghe. Un arredo tagliato ha il contorno, senza fondo.
12. **Ciò che in pianta è tratteggiato non ha forma**: abiti, prolunghe, letti aperti, spazio per le sedie. Un letto a scomparsa è chiuso.
13. **Materie**: ceramica, laccato, legno, tessuto, pietra, acciaio, metallo, vetro, vetro scuro, foglia, tronco, acqua, sabbia, pelle. Nel 3D sono tinte tenui prese dai ruoli dei temi.
14. **Per toglierli** si spegne il loro lucido: vale per viste, 3D e IFC.
15. **Altezza del pezzo**: alberi, conifere, arbusti, palme, lampioni, cancelli, porte speciali e girevoli, portoni scorrevoli, laterali e a libro hanno il campo Altezza in Proprietà. Se manca vale quella della tabella.
16. **Lucernari e finestre da tetto** stanno sul manto del tetto che hanno sotto, con la sua pendenza; senza un tetto, in cima al piano.
17. **Porte, cancelli, portoni e persiane**: in pianta si vedono aperti, in 3D sono chiusi. Di un ascensore ci sono cabina e porte: il vano sono i muri.
18. **Dove si vedono**: un oggetto fuori dal riquadro di ogni piano non compare. Alberi e automobili vanno dentro il riquadro del piano terra.

## D. Tempi

Misurati con node su un computer solo.

| Edificio | Solidi | Spigoli | Una vista | IFC |
|---|---|---|---|---|
| due piani, 30 elementi | 0,02 s | 0,08 s | da 0,03 a 0,10 s | - |
| sei piani, 30 x 15 m, 511 corpi | 0,07 s | 0,61 s | da 0,28 a 0,66 s | 0,19 s |
| dodici alloggi arredati, 1380 corpi | 0,13 s | 0,12 s | da 0,22 a 0,25 s | - |
| un parco: 300 fra alberi, automobili, persone, lampioni e portabici, 1:200 | 0,43 s | 0,02 s | 1,60 s | - |

## E. Che cosa devono sapere gli altri moduli

1. Una voce nuova della libreria entra nel 3D con la sua altezza in `misure/altezze.csv` e in `ARR_ALTEZZE`, e con una forma: `arrForma('famiglia', v => [...])`.
2. Un tipo nuovo entra in tutte le viste, nel 3D e nell'IFC con una sola funzione: `vstForma(tipo, fai)`.
3. Un tipo che cambia la forma dell'edificio dichiara `tocca: 'modello'`.
4. Nella vista 3D la selezione è `W.selezione`: niente di proprio.

## F. Limiti

1. **Dettaglio**: parapetti e strati dei muri non compaiono. Rubinetti e maniglie non ci sono.
2. Una sezione è su un piano solo: niente linee sfalsate.
3. Il tagliato ha un fondo unico, non il tratteggio dei materiali.
4. Muri, pilastri e scale curvi sono spezzati in facce piane.
5. Una vista scomposta non segue più il modello.
6. Un lucernario non buca il tetto: ci sta sopra. Una porta speciale o una finestra messa come blocco non buca il muro: serve un'apertura, o un tratto senza muro.
7. Un albero davanti alla facciata la copre. Per vederla si spegne il suo lucido.
8. Le barche sono poggiate sulla chiglia e gli scafi sono indicativi; di una piscina si vedono il bordo e lo specchio d'acqua.
6. Gli IFC non si leggono. Il file di prova passa il controllo di schema e di regole di IfcOpenShell; non è stato aperto in un programma BIM.
7. In 3D non si disegna. Un comando che chiede un punto riporta alla pianta.
