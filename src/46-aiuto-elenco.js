// AIUTO dell'elenco di comandi, della skill e del pannello Proposta. I comandi portano i loro testi nella registrazione (64-elenco-comandi.js).
Object.assign(AIUTO, {
  'assistente-esterno': {
    titolo: 'Assistente esterno',
    breve: 'Una parte di disegno può prepararla un assistente in una chat, con la skill di {{NOME}}: qui entra il suo elenco di comandi, dentro il disegno aperto.',
    serve: 'Aggiungere a un disegno che c\'è già una parte nuova, fatta di muri, porte e quote veri.',
    come: 'Chiedi alla chat l\'elenco di comandi, poi EC: incolla la risposta o scegli il file. Ogni comando viene provato su una copia. Se tutto va bene scegli 0;0 oppure un punto con un clic, e la proposta compare sul disegno.',
    opzioni: 'Se ci sono errori, Copia gli errori prepara il testo da rimandare nella chat per avere l\'elenco corretto. Si possono anche inserire solo i comandi riusciti. Un disegno intero non passa da qui: la skill dà il file, che si apre dal menu File.',
    esempio: 'Nella chat: con lucido, una stanza di 6 per 4 metri, porta da 90 a 1,5 m dall\'angolo; dammi l\'elenco di comandi. La risposta si importa con EC.',
    attenzione: 'L\'assistente esterno non vede il disegno aperto: verifica le misure prima di accettare. I lucidi con lo stesso nome sono quelli che ci sono già.'
  },
  skill: {
    titolo: 'Skill per una chat',
    breve: 'Un piccolo pacchetto che insegna a un assistente in una chat a usare il motore di {{NOME}}: si descrive il disegno a parole e si riceve il file DWG.',
    serve: 'Avere una pianta da una richiesta scritta, senza aprire l\'app.',
    come: 'Scarica la skill. Nella chat apri le impostazioni, la parte delle skill, e carica il file così com\'è. Poi chiedi un disegno nominando {{NOME}}. L\'assistente scarica il motore, prepara il disegno e dà il DWG, il file che si apre qui e un\'anteprima.',
    opzioni: 'La skill usa sempre la versione pubblicata: quando {{NOME}} si aggiorna non va ricaricata.',
    esempio: 'Con lucido disegna un bilocale di 50 m², con misure, arredi e quote, e dammi il DWG.',
    attenzione: 'La chat deve poter eseguire codice e usare la rete. Le misure vanno controllate prima di usare il disegno.'
  },
  'proposta-oggetti': {
    titolo: 'Oggetti della proposta',
    breve: 'L\'elenco di ciò che la proposta in attesa aggiunge, cambia o toglie, lucido per lucido. Il cestino leva una voce dalla proposta, non dal disegno.',
    serve: 'Accettare solo una parte di una proposta, o metterla in un altro punto.',
    come: 'Passando su una riga l\'oggetto si evidenzia sul disegno; un tocco lo porta in vista. Il cestino accanto al nome del lucido leva tutto ciò che sta su quel lucido. Le frecce in alto spostano insieme tutti gli oggetti aggiunti. Poi si accetta o si rifiuta come sempre.',
    opzioni: 'Dalla riga di comando: PTG toglie, con gli id o il nome di un lucido; PSP sposta tutto.',
    esempio: 'PTG ARREDI leva dalla proposta tutti gli arredi.',
    attenzione: 'Un oggetto che la proposta cambia o cancella torna com\'era. Con un muro proposto se ne vanno le sue porte e finestre proposte. Le singole voci non si modificano qui: si accetta e poi si corregge.'
  }
});
