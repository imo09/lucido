# Modulo 4 - Guida, suggerimenti al passaggio, scorciatoie

Note del modulo: che cosa fa, come gli altri moduli ci aggiungono qualcosa, limiti e punti aperti. Il patto generale è in `docs/contratti.md` (sezioni F3, D4, G).

## File

| File | Che cosa contiene |
|---|---|
| `src/15-stile-guida.css` | stile di Guida, catalogo, scheda del suggerimento, finestra delle scorciatoie. Solo ruoli dei temi, nessun colore nuovo |
| `src/45-aiuto-guida.js` | le voci scritte dei capitoli, nella forma di `AIUTO`. Chiavi tutte con il prefisso `gd-` |
| `src/45b-guida-indice.js` | senza pagina: capitoli e indice (`gdCapitolo`, `gdVoce`, `gdIndice`), ricerca (`gdCerca`, `gdTrova`), scheda di un comando (`gdComandoScheda`), catalogo (`gdCatalogo`), tabella delle scorciatoie (`scorcGesto`, `scorcTabella`) |
| `src/66-guida.js` | schermata `guida` (sostituisce quella di base), schermata `catalogo`, comandi `guida` e `comandi`, voci del menu Aiuto, pulsante Guida in barra |
| `src/66-scorciatoie.js` | finestra rapida, comando `scorciatoie`, tasti F1 e Maiusc+F1 |
| `src/66-suggerimenti.js` | scheda al passaggio del cursore e con il fuoco da tastiera, F1 sul pulsante |
| `prove/guida.test.mjs` | 8 prove senza browser |
| `prove/guida-schermo.test.mjs` | 11 prove in un browser vero |

## Che cosa fa

1. **Guida completa** (`#guida`). Indice a sinistra e contenuto a destra da 900 px in su; una colonna sotto. Quindici capitoli: Primi passi, Area di lavoro, Riga di comando e coordinate, Selezione, Lucidi, Comandi, Scorciatoie, Agganci e aiuti al disegno, File e formati, Sottofondi e riferimenti esterni, Libreria edilizia, Assistente, Tablet e telefono, Copia di sicurezza, Impostazioni dell'app. Un sedicesimo, Altri argomenti, compare solo se una voce non trova posto.
2. **Collegamenti diretti**: `#guida/chiave` apre una voce, `#guida/cap-id` porta a un capitolo, `#guida/stato-id` a un interruttore della barra di stato. Ogni voce resta un `details` con id `guida-chiave`, come nel guscio: le "i" e i loro rimandi funzionano come prima.
3. **Ricerca** per parola o sigla, senza badare ad accenti e maiuscole. Una o due lettere valgono solo come sigla o inizio di parola (L trova Linea, non mezza Guida). Invio apre la prima voce. Le voci che non rispondono vengono nascoste, non tolte.
4. **Capitolo Comandi generato dal registro**: per ogni comando titolo, sigla, passi numerati, opzioni, esempio, attenzione, e una scheda con nome, altre parole, gruppo, scorciatoia, nome dello strumento per l'assistente, uso al tocco, sola lettura, parametri con tipo, predefinito e valori. Nessun elenco a mano: una prova registra un comando a pagina aperta e lo ritrova in Guida, catalogo, tabella delle scorciatoie e suggerimento.
5. **Catalogo dei comandi** (`#catalogo`): tabella per gruppi con sigla, comando, strumento, tocco; cercabile; ogni riga porta alla voce del comando. Si apre dal menu Aiuto, dalla Guida e con `CMD`.
6. **Suggerimento al passaggio**: dopo 0,6 secondi di sosta su un pulsante della barra, della tavolozza, dei pannelli, della barra di stato, delle linguette o di un menu compare una scheda con nome, sigla da riga di comando, tasti, una riga di spiegazione e il rimando "Apri nella Guida". Si apre con un clic sul rimando o con F1 mentre il cursore è sul pulsante. Vale anche con il fuoco portato da tastiera (Tab, frecce). Al tocco non compare.
7. **Scorciatoie**: una tabella sola, nel capitolo Scorciatoie e nella finestra rapida (Maiusc+F1, `SCO`, menu Aiuto). I tasti registrati con `scorciatoia()` e con `interruttoreStato()` si leggono dai registri; i tasti e i gesti che la fondazione tratta da sé in `56-area.js` e `57-riga.js` (Invio, Spazio, Esc, Canc, rotella, tasto centrale, tasto destro, tocchi) sono descritti con `scorcGesto`, perché un registro da cui leggerli non c'è.
8. **Comandi nuovi**, gruppo `aiuto`: `guida` (GU; AIUTO, HELP), `comandi` (CMD), `scorciatoie` (SCO; TASTI). Sono di sola lettura e al tocco. Chiamati dall'assistente non cambiano schermata e rispondono con i dati: `guida` dà il testo della voce chiesta (`esito.testo`) o le voci che rispondono a una ricerca (`esito.trovate`).
9. **Tasti aggiunti**: F1 (Guida, o la voce del pulsante sotto il cursore) e Maiusc+F1 (finestra delle scorciatoie). Nessun tasto della fondazione è stato ridefinito.

## Come un modulo aggiunge qualcosa

| Che cosa | Come |
|---|---|
| un comando | nulla: chi lo registra lo ritrova in Guida, catalogo e suggerimenti |
| una voce | `Object.assign(AIUTO, { chiave: {...} })` dal proprio file di aiuto. La voce va da sola nel capitolo che riconosce l'inizio della chiave (vince la parola più lunga); altrimenti in Altri argomenti |
| scegliere capitolo e posto | `gdVoce('chiave', 'assistente', 20)`: sotto 100 prima delle voci del capitolo, da 100 in su dopo |
| un capitolo nuovo | `gdCapitolo({ id, titolo, intro, ordine, voci, parole })` |
| un tasto | `scorciatoia({ tasti, comando })`: compare in tabella, menu e suggerimenti |
| un gesto che non passa da `scorciatoia()` | `scorcGesto({ tasti: 'Doppio clic', titolo: '...', gruppo: 'mouse', guida: 'chiave' })`, gruppi `tastiera`, `mouse`, `tocco` |
| la scheda di un pulsante suo | basta `data-comando`, oppure un nome accessibile. Per un pulsante in barra, una voce di menu o un interruttore si possono dare `descrizione` e `aiuto` (una chiave della Guida) nella registrazione |

Le parole che i capitoli riconoscono all'inizio di una chiave:

| Capitolo (id) | Parole |
|---|---|
| `area` | area, prop, pannell |
| `riga` | riga, coord |
| `selezione` | selezion, filtro, riq |
| `lucidi` | lucid |
| `comandi` | comand, dis, mod |
| `scorciatoie` | scorc, tast |
| `agganci` | agg, snap, orto, polar, grigli |
| `file` | file, format, dxf, dwg, esp, stamp, tavol, pdf |
| `sottofondi` | sotto, rif, xref, immagin, ricalc |
| `libreria` | lib, edil, blocc, mur, port, finestr |
| `assistente` | ass, propost, chiave |
| `tablet` | rev, tablet, telefon, tocco, nuvol, lettur |
| `copia` | copia, sinc, dropbox, protez |
| `app` | tema, avvio, aggiorn, impost |

`gdCapitolo`, `gdVoce` e `scorcGesto` sono funzioni dichiarate e tengono i dati su `gdRegistro`: nella pagina si possono chiamare da qualsiasi file, anche da uno che viene prima di `45b`. Nelle prove senza browser i file si leggono uno alla volta: un file di aiuto da 42 a 44 le chiama solo se ci sono (`typeof gdVoce === 'function'`) oppure dal suo file di schermo.

## Scelte da conoscere

1. **La schermata `guida` è questa**. Dopo l'unione la Guida di base del guscio è stata tolta da `70-impostazioni.js`: `66-guida.js` registra la schermata con `schermata({ nome: 'guida', titolo: 'Guida', vista: gdVista })`.
2. **Le prove della dotazione restano valide**: `prove/schermo.test.mjs` conta un `details` per ogni voce di `guidaVoci()`, vuole la voce aperta subito sotto la barra e i paragrafi nella forma del guscio. La Guida nuova rispetta quella forma; per questo l'indice non usa `details`.
3. **La scheda non riceve il puntatore** (`pointer-events: none`), a parte il suo rimando. Così non copre mai un pulsante o un punto del disegno: i clic passano sotto. Resta aperta finché il puntatore sta nel riquadro che contiene pulsante e scheda, per poter raggiungere il rimando.
4. **Il `title` del pulsante** viene tolto mentre la scheda è aperta e rimesso quando si chiude, per non avere due suggerimenti uno sull'altro.
5. **Dopo un clic** la scheda non torna finché il puntatore non si sposta di almeno 5 px.
6. **Chiavi con prefisso `gd-`**: le voci scritte qui non si scontrano con quelle dei moduli. Se un modulo scrive la sua voce sullo stesso argomento (per esempio `assistente`), le due stanno nello stesso capitolo.

## Limiti

1. Dopo l'unione le voci scritte dei capitoli (`45-aiuto-guida.js`) portano i nomi veri di comandi, sigle e voci di menu di tutti i moduli; i dettagli restano nelle voci di ogni modulo. Se un modulo cambia una sigla o una voce di menu, la frase va aggiornata qui: le voci dei comandi invece si aggiornano da sole.
2. La tabella delle scorciatoie elenca i due gesti di trascinamento per finestra e interseca, che sono del modulo della selezione.
3. La voce "La propria chiave" riassume i passi e rimanda alla voce `assChiave` del modulo dell'assistente e alla sezione Assistente delle Impostazioni, dove i sei passi sono scritti per esteso.
4. I gesti descritti con `scorcGesto` sono scritti a mano: se la fondazione cambia un tasto in `56-area.js` o `57-riga.js`, la riga va aggiornata qui.
5. I suggerimenti valgono per l'area di lavoro, la barra in alto e i menu. Nelle schermate a colonna (Impostazioni, Disegni) restano le "i".
6. Un pulsante spento può non ricevere il puntatore, secondo il browser: in quel caso la scheda non compare.
7. La ricerca non evidenzia le parole trovate dentro il testo.
8. Su Mac il tasto F1 può essere preso dal sistema: resta il menu Aiuto e il comando `GU`.
9. Nessuna prova fisica su tablet e telefono.

## Dopo l'unione

I punti lasciati a chi univa sono chiusi: la Guida di base è stata tolta, i contratti (F3) e `LEGGIMI.md` sono aggiornati, nessuna sigla si è scontrata (GU, CMD, SCO; AIUTO, HELP, TASTI), F1 e Maiusc+F1 sono rimasti liberi.
