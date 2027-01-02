# lucido - viste e tre dimensioni

Sezioni, prospetti, assonometrie, file IFC e vista 3D, tutti dagli stessi solidi. Il contratto è `contratti.md`, sezione O; il modello da cui si parte è in `modello.md`.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-viste-solidi.js` | da ogni elemento dell'edificio ai suoi poliedri convessi: `vstSolidi` |
| `src/37-viste-vista.js` | spigoli veri, linee nascoste, taglio, contorni del tagliato: `vstSpigoli`, `vstVista` |
| `src/37-viste-tipi.js` | tipi `sezione` (la linea in pianta) e `vista` (il disegno), quote dei piani |
| `src/37-viste-ifc.js` | `vstIfc` e il formato IFC4, di sola scrittura |
| `src/67-viste-comandi.js` | comandi SZ e VS, provati con node |
| `src/67-viste-cubo.js`, `src/17-viste.css` | cubo di navigazione, su una tela sua, senza librerie |
| `src/67-viste-3d.js` | vista 3D con three.js, comando 3D, voci dei menu |
| `src/47-aiuto-viste.js` | voci della Guida, capitolo Modello dell'edificio |
| `lib/three/` | three.js 0.188.0, non modificata, con licenza e provenienza |
| `prove/viste.test.mjs`, `prove/viste-schermo.test.mjs` | prove senza browser e a schermo |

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

## D. Tempi

Misurati con node su un computer solo.

| Edificio | Solidi | Spigoli | Una vista | IFC |
|---|---|---|---|---|
| due piani, 30 elementi | 0,02 s | 0,08 s | da 0,03 a 0,10 s | - |
| sei piani, 30 x 15 m, 511 corpi | 0,07 s | 0,61 s | da 0,28 a 0,66 s | 0,19 s |

## E. Che cosa devono sapere gli altri moduli

1. Un tipo nuovo entra in tutte le viste, nel 3D e nell'IFC con una sola funzione: `vstForma(tipo, fai)`.
2. Un tipo che cambia la forma dell'edificio dichiara `tocca: 'modello'`.
3. Nella vista 3D la selezione è `W.selezione`: niente di proprio.

## F. Limiti

1. **Dettaglio**: arredi, parapetti e strati dei muri non compaiono. Gli arredi arrivano con il blocco Y.
2. Una sezione è su un piano solo: niente linee sfalsate.
3. Il tagliato ha un fondo unico, non il tratteggio dei materiali.
4. Muri, pilastri e scale curvi sono spezzati in facce piane.
5. Una vista scomposta non segue più il modello.
6. Gli IFC non si leggono. Il file di prova passa il controllo di schema e di regole di IfcOpenShell; non è stato aperto in un programma BIM.
7. In 3D non si disegna. Un comando che chiede un punto riporta alla pianta.
