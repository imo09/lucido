// AIUTO DELL'ASSISTENTE: le voci delle "i" e della Guida (formato in 40-aiuto.js). Qui, e solo qui, si dice da dove viene il servizio.
Object.assign(AIUTO, {
  assistente: {
    titolo: 'Assistente',
    breve: 'L\'assistente legge il disegno e prepara le modifiche che gli chiedi a parole. Non cambia mai nulla da solo: ogni modifica è una proposta che accetti o rifiuti.',
    serve: 'Chiedere misure, conteggi e verifiche, far preparare modifiche descrivendole, ricalcare uno schizzo o una pianta da una foto o da un PDF. Da tablet e telefono è l\'unico modo di modificare un disegno.',
    come: 'Si apre dal pulsante con la stella in barra, dal menu Strumenti o scrivendo ASS nella riga di comando; su tablet e telefono dal pulsante Assistente sopra il disegno. Scrivi la richiesta e premi Invio. Le domande di sola lettura hanno risposta subito. Le modifiche compaiono sul disegno come proposta: tratteggiato ciò che aggiunge, evidenziato ciò che toglie o cambia; nel pannello c\'è il riassunto a parole, con le verifiche fatte. Accetta la porta nel disegno come un solo passo di Annulla, Rifiuta la butta.',
    opzioni: 'Ferma: interrompe la richiesta in corso; ciò che era già pronto resta nella proposta. Nuova conversazione: l\'assistente dimentica ciò che vi siete detti, il disegno resta com\'è. Senza, la conversazione resta su questo dispositivo e torna quando riapri il disegno. Dettatura: il pulsante con il microfono compare se il browser la offre.',
    esempio: 'Dividi la camera 2 con un tramezzo da 10 cm a 2,80 m dalla parete est. Oppure: quanto misura il perimetro esterno?',
    attenzione: 'È facoltativo e parte spento: senza una chiave tua, salvata nelle Impostazioni, e senza averlo acceso non parte nessuna richiesta. Ogni comando che esegue compare nella storia della riga di comando, con "Assistente:" davanti. Si ferma da solo dopo 12 passi per richiesta. Può sbagliare: guarda la proposta prima di accettarla.'
  },
  assChiave: {
    titolo: 'Chiave dell\'assistente',
    breve: 'L\'assistente usa Claude, il servizio di Anthropic, con una chiave personale che crei tu e che resta solo in questo browser. Ogni richiesta si paga a consumo, ad Anthropic, sul conto di chi ha la chiave.',
    serve: 'Senza chiave l\'app funziona come sempre e non manda nulla a nessuno. Con la chiave, e con l\'assistente acceso, le tue richieste partono verso il servizio.',
    come: '1) Apri platform.claude.com ed entra, o crea un conto: è la Console, separata dall\'app Claude e dai suoi abbonamenti. 2) Alla voce Billing aggiungi un credito, anche piccolo; lì si può mettere un limite di spesa mensile. 3) Alla voce API keys scegli Create key, dalle un nome e copiala subito: comincia con sk-ant- e per intero si vede una volta sola. 4) In lucido apri le Impostazioni, sezione Assistente, incolla la chiave nel campo Chiave e tocca Salva la chiave. 5) Tocca Prova la chiave: una richiesta minima dice se chiave, credito e modello vanno bene. 6) Accendi l\'interruttore Assistente acceso.',
    opzioni: 'Prova la chiave: funziona anche con l\'assistente spento. Togli: cancella la chiave da questo browser e spegne l\'assistente; per disattivarla del tutto eliminala anche nella Console, alla voce API keys.',
    esempio: 'Una domanda semplice costa di norma meno di un centesimo di dollaro; una proposta con molti comandi o con allegati qualche centesimo. Dopo ogni risposta il pannello mostra la stima.',
    attenzione: 'La chiave non entra nei disegni, nei file esportati e nella copia di sicurezza. Chi può usare questo browser può usare la chiave: conviene crearne una solo per questa app, con un limite di spesa, ed eliminarla dalla Console se il dispositivo si perde. Se il messaggio dice che la chiave non è accettata ma è giusta, la tua organizzazione potrebbe bloccare le richieste fatte da un browser.'
  },
  assModello: {
    titolo: 'Modello',
    breve: 'Quale modello di Claude risponde. I più capaci leggono meglio schizzi difficili e disegni fitti, e costano di più.',
    opzioni: 'Sonnet: consigliato, è quello di partenza. Opus: più capace per le modifiche difficili, costa circa il doppio. Haiku: il più economico, per misure e conteggi. Fable: il più capace e il più caro.',
    attenzione: 'I prezzi usati per la stima sono quelli noti quando l\'app è stata pubblicata: quelli veri sono sul sito di Anthropic. Con Opus e Fable il servizio conserva le richieste per trenta giorni; le organizzazioni che hanno chiesto di non conservare nulla ricevono un rifiuto.'
  },
  assUso: {
    titolo: 'Uso e spesa',
    breve: 'I gettoni sono i pezzi di testo e di immagine letti e scritti dal modello: è su questi che si paga. Qui si contano le richieste riuscite partite da questo browser, con una stima in dollari.',
    come: 'Una richiesta tua può diventare più richieste al servizio: l\'assistente legge, esegue i comandi, controlla. Il disegno viene letto a pezzi, solo dove serve. Le parti che non cambiano restano per qualche minuto nella memoria del servizio e costano meno.',
    attenzione: 'La spesa vera è quella che dice la Console, alla voce Billing. Una richiesta interrotta può essere pagata lo stesso, e qui non compare.'
  },
  assInvio: {
    titolo: 'Che cosa esce da qui',
    breve: 'Solo quando invii una richiesta partono verso Anthropic il testo che scrivi, gli allegati che aggiungi e le parti del disegno che l\'assistente legge per rispondere. Senza una richiesta tua non parte nulla.',
    come: 'Il disegno parte in forma di dati: nome, lucidi, oggetti con le loro coordinate e i loro testi, solo per le zone che l\'assistente chiede di leggere. Se l\'assistente guarda il disegno, parte anche un\'immagine della zona. Un\'immagine allegata viene prima rimpicciolita e ridisegnata, e perde luogo e data dello scatto; un PDF parte così com\'è.',
    attenzione: 'Per quanto tempo Anthropic tiene le richieste lo dicono le sue condizioni d\'uso. Se un allegato contiene nomi o dati che non vuoi mandare, toglili prima. La dettatura è del browser: può mandare la voce al suo fornitore per trascriverla.'
  },
  assAllegati: {
    titolo: 'Allegati',
    breve: 'All\'assistente si possono dare immagini e PDF: la foto di uno schizzo, misure prese a mano, una pianta scansionata. Li legge e ridisegna con i comandi normali, sui lucidi giusti, sempre come proposta.',
    come: 'Si aggiungono con il pulsante della graffetta, incollandoli nel campo o trascinandoli sul pannello. Fino a 5 immagini e un PDF di 10 MB per richiesta. Se sul foglio c\'è almeno una misura scritta, l\'assistente ricava la scala da quella; altrimenti la chiede. Un\'immagine può anche essere messa sotto il disegno come riferimento, dicendo quanto è larga nella realtà.',
    esempio: 'Allega la foto dello schizzo e scrivi: ricalca questa pianta, i muri esterni sono da 30 cm.',
    attenzione: 'Una scrittura difficile o una foto storta si leggono male: controlla le misure della proposta prima di accettarla. Le misure che l\'assistente ha stimato le dichiara.'
  },
  assIndirizzo: {
    titolo: 'Indirizzo condiviso',
    breve: 'L\'archivio del browser vale per tutto l\'indirizzo, non per la singola cartella. Se l\'app sta in una cartella di un indirizzo usato anche da altre pagine, quelle pagine possono leggere la chiave.',
    come: 'L\'app va pubblicata su un indirizzo tutto suo, per esempio un sottodominio. Finché non è così l\'avviso compare prima di accettare la chiave, una volta per dispositivo.',
    attenzione: 'In locale, per prova, il rischio riguarda solo le altre pagine servite dallo stesso indirizzo del tuo computer.'
  }
});
