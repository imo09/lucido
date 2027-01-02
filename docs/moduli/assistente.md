# lucido - modulo 5, l'assistente

Facoltativo e spento in partenza. Motore in `src/38-assistente.js`, pagina in `src/68-assistente.js`, stile in `src/16-stile-assistente.css`, aiuti in `src/46-aiuto-assistente.js`. Prove: `prove/assistente.test.mjs` (senza browser), `prove/assistente-schermo.test.mjs` (computer nei due temi, telefono, tablet), con il servizio finto di `prove/assistente-banco.mjs`. Nessuna prova fa richieste vere.

## A. Che cosa fa

1. **Pannello** a destra (`pannello` di zona `laterale`), aperto dal pulsante in barra, dal menu Strumenti, dal comando ASSISTENTE (sigla `ASS`). Su tablet sta sopra il disegno, a destra; su telefono lo copre tutto. Lì si apre dal pulsante `#ass-apri` sopra il disegno, perché la barra dei pulsanti non c'è.
2. **Domande di sola lettura** (misure, conteggi, verifiche): rispondono subito, senza proposta.
3. **Modifiche**: ogni comando che scrive lavora su una proposta del nucleo (`propostaApri`, contratti E3). Si vede sul disegno, e nel pannello c'è la carta con che cosa aggiunge, toglie e cambia, più le verifiche che il modello dichiara con lo strumento `proposta_verifiche`. Accetta e Rifiuta chiamano `propostaAccetta()` e `propostaRifiuta()` del nucleo: accettata è un solo passo di annulla, con il titolo della richiesta.
4. **Allegati**: immagini (fino a 5) e un PDF (fino a 10 MB), scelti, incollati o trascinati. L'immagine parte ridisegnata in JPEG, lato massimo 1568 punti; il PDF così com'è. Il modello legge le misure e ridisegna con i comandi normali; chiede la scala se non c'è una misura leggibile (lo dicono le istruzioni).
5. **Allegato sotto il disegno**: lo strumento `allegato_sotto` mette un'immagine o un PDF allegato fra i sottofondi, dentro la proposta, con le funzioni del modulo dei riferimenti (`rifAllegatoPronto`, poi il comando SOTTOFONDO). Per un'immagine serve la larghezza vera; per un PDF vale quella dedotta dal foglio e dalla scala scritta, da correggere con `sottofondi_sottofondo_scala`. Se la proposta viene rifiutata l'allegato si toglie dall'archivio. L'immagine di una zona di un sottofondo (`sottofondi_sottofondo_immagine`) torna al modello come immagine, già nitida (`rifImmagineZona`).
6. **Trasparenza**: i comandi eseguiti compaiono nella storia della riga di comando come righe `assistente` (lo fa `comandoEsegui`) e nel pannello, scritti come nella riga di comando.
7. **Chiave**: la inserisce chi usa l'app nelle Impostazioni, sezione Assistente, con sei passi scritti; pulsanti Salva la chiave, Prova la chiave, Togli; interruttore Assistente acceso. Gli stessi passi sono nella Guida, voce `assChiave`.
8. **Dettatura**: se il browser offre il riconoscimento della voce compare il pulsante con il microfono.

## B. Agganci per gli altri moduli

| Che cosa | Come |
|---|---|
| far arrivare un comando al modello | nulla: gli strumenti si generano da `comandiElenco()` a ogni richiesta (`assStrumenti`): il comando entra fra quelli a richiesta. Per tenerlo sempre presente: `ASS_SEMPRE` |
| tenere un comando fuori dagli strumenti | `assistente: false` nella registrazione (contratti, D1); i comandi del gruppo `file` (IMPORTA, ESPORTA, STAMPA) sono già esclusi |
| sapere se l'assistente è usabile | `assAttivo()`: vero solo con chiave salvata e interruttore acceso |
| aprire il pannello, mandare una richiesta | `assApriPannello()`, `assManda(testo)`; oppure `comandoEsegui(W, 'assistente', { richiesta })` |
| rendere una zona in immagine | `assTela(zona, lato)` dà `{ tela, zona, zoom }` |

Nomi degli strumenti: `gruppo_comando` (`disegna_linea`), cioè `comandoDescrizione(def).strumento`. Il nome esteso `disegna.linea` sta nella descrizione: il servizio non ammette il punto nei nomi.

## C. La chiave e i dati

1. Sta nella voce `lucido-assistente` di localStorage (contratti H2) con interruttore, modello e conto dei gettoni: `{ chiave, acceso, modello, richieste, entrati, usciti, spesa }`. Mai in `D`, nei disegni, nei file esportati, nella copia di sicurezza: lo controllano le prove.
2. Esce solo nell'intestazione `x-api-key`. I messaggi d'errore sono quelli di `ASS_ERRORI`: non riportano l'errore del browser né il testo del servizio.
3. Il campo dove si incolla non ha un `id`, apposta: i campi con un `id` finiscono fra le bozze in sessionStorage.
4. **Indirizzo proprio**: se l'app sta in una cartella di un indirizzo condiviso la sezione lo dice prima di accettare la chiave (`assIndirizzoDaDire`, voce di aiuto `assIndirizzo`). Vedi `docs/progetto.md`, punto aperto 11.
5. **Che cosa esce**: solo quando parte una richiesta. Il testo scritto, gli allegati, una riga di stato (nome del disegno, numero di oggetti, lucido corrente, scala, id degli oggetti selezionati) e ciò che il modello legge con gli strumenti: oggetti come dati, lucidi, misure, e un'immagine della zona se usa `guarda`. Lo dicono le Impostazioni e la voce `assInvio`.

## D. La richiesta

1. `POST https://api.anthropic.com/v1/messages`, versione `2026-10-21`, con `anthropic-dangerous-direct-browser-access: true` per le richieste fatte dal browser. Chiamata diretta con `fetch`: l'app non ha librerie.
2. Corpo: `model`, `max_tokens` 64000, `stream: true`, `system` (istruzioni fisse, `ASS_ISTRUZIONI`), `tools`, `messages`, `output_config: { effort: 'medium' }`, `cache_control: { type: 'ephemeral' }`. Niente `temperature`, niente `thinking` (resta quello adattivo del modello), niente `tool_choice` forzato: i modelli in elenco li rifiutano.
3. Modelli a scelta (`ASS_MODELLI`): Sonnet 5.6 (predefinito), Opus 5.6, Haiku 5.5, Fable 5.2, con i prezzi usati per la stima. Con Opus e Fable il servizio conserva le richieste per trenta giorni: è scritto nella voce `assModello`.
4. **Risposta a pezzi**: `assLeggiFlusso` legge gli eventi, `assMontaggio` ricompone il messaggio. Gli argomenti degli strumenti arrivano a frammenti (`eager_input_streaming`): si leggono come JSON solo a blocco finito; se non si leggono lo strumento non viene eseguito e al modello torna un risultato d'errore con `INVALID_JSON`. Una risposta arrivata tutta insieme (JSON) viene letta lo stesso.
5. **Ciclo** (`assChiedi`): al massimo 12 giri per richiesta. I blocchi del modello si rimandano così come sono, compresi quelli di ragionamento; tutti i risultati di un giro vanno in un solo messaggio; la conversazione si allunga soltanto, non si riscrive. `stop_reason`: `tool_use` esegue e continua; `end_turn` finisce; `max_tokens` con uno strumento dentro, `refusal`, finestra piena: errore a parole e nessuno strumento eseguito.
6. **Errori**: per stato HTTP, tipo dichiarato e `error.details.error_code` (`assCodice`), mai dal testo del messaggio. Se un giro fallisce prima che ne sia finito uno, la conversazione torna com'era e la richiesta torna nel campo; se fallisce dopo, ciò che era pronto resta nella proposta e il pannello lo dice.
7. **Strumenti a richiesta**: sempre presenti la lettura, `cerca_strumenti` e i comandi di `ASS_SEMPRE`; gli altri hanno `defer_loading: true`. `cerca_strumenti` (`assCerca`) li trova per nome o a parole e risponde con blocchi `tool_reference`, che il servizio espande. L'elenco dei nomi, per gruppo, sta nella sua descrizione. Ciò che è già caricato non si ricarica. Una ricerca costa un giro dei 12.
8. **Conversazione ripresa dopo un aggiornamento** (`assAggiorna`): il servizio lega il ragionamento a istruzioni e strumenti con cui è nato. Se sono cambiati (`impronta`), prima di mandare si tolgono i blocchi di ragionamento e i riferimenti a comandi che non ci sono più.
9. **Spesa**: `assSpesa` stima dai gettoni che la risposta dichiara (letti, scritti, letti e scritti in memoria). È una stima: la spesa vera è nella Console.

## E. File comuni toccati

1. `src/00-pagina.html`: nella regola di sicurezza della pagina è stato aggiunto `connect-src https://api.anthropic.com;` (contratti H7).
2. `prove/regole.test.mjs`: la prova "niente dalla rete" ammette l'indirizzo del servizio e il legame alla Console, e controlla che `connect-src` contenga solo quello; la prova "l'app si presenta da sola" ammette `docs/moduli/assistente.md` e la riga della regola di sicurezza.
3. `prove/schermo.test.mjs`: nelle Impostazioni le "i" visibili sono "almeno 4" invece di "4" (due righe), e i riassunti delle sezioni si confrontano sulle prime tre, con in più il controllo che nessun riassunto sia troncato: la sezione Assistente aggiunge "i" e un riassunto.

## F. Limiti e punti aperti

1. **Mai provato contro il servizio vero**: in questo ambiente non c'è una chiave. Forma della richiesta, intestazioni e lettura del flusso seguono la documentazione dell'interfaccia e l'altra app dello studio che la usa; la prima prova con una chiave vera è da fare a mano.
2. **Sezione nelle Impostazioni**: entra dal registro `sezioneImpostazioni` di `54-registri.js`, aggiunto con l'unione.
3. **Conversazione e proposta in attesa** si salvano su questo dispositivo e tornano dopo una ricarica (`docs/moduli/affidabilita.md`, C). Il modulo dice che la conversazione è andata avanti con `notizia('assistente')`.
4. **Resa in immagine**: senza una proposta in attesa `guarda` usa `espImmagine` del modulo dei formati. Con una proposta, e per l'anteprima su tablet e telefono, usa `assTela`, che mette in evidenza ciò che la proposta aggiunge, toglie e cambia e mostra anche i sottofondi che la proposta ha messo.
5. **Sottofondi**: un sottofondo proposto si vede subito sul disegno, con la cornice della proposta (`docs/moduli/affidabilita.md`, G). Il ricalco di un PDF vero con il servizio vero non è mai stato provato.
6. **Storia della riga di comando**: le righe `assistente` mostrano il lucido con il suo id (`l2`), perché le scrive `comandoEsegui` con gli argomenti già controllati. Nel pannello c'è il nome.
7. **Rifiuti del modello**: un rifiuto (`refusal`) è detto a parole. Il passaggio automatico a un altro modello, che il servizio offre in prova, non è acceso.
8. **Controllo del computer**: far guidare l'app a un agente che usa mouse e tastiera è fuori da questo modulo. L'app resta guidabile (controlli veri, stato a schermo, tutto da tastiera).
9. **Dettatura**: usa il riconoscimento della voce del browser, che può mandare l'audio al suo fornitore. Non c'è una prova su un telefono vero.
10. **Titolo dell'annulla**: il passo di una proposta accettata si chiama come la prima richiesta che l'ha aperta, anche se richieste successive l'hanno corretta.
11. **Scorciatoia**: F4 apre il pannello con il cursore nel campo, e lo richiude, anche da dentro il campo.
