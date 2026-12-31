// AIUTO dell'elenco di comandi e del pannello Proposta. I comandi portano i loro testi nella registrazione (64-elenco-comandi.js).
Object.assign(AIUTO, {
  'assistente-esterno': {
    titolo: 'Assistente esterno',
    breve: 'Un disegno può prepararlo un assistente in una chat qualsiasi: gli dai le istruzioni dell\'app e le tue specifiche, e incolli qui l\'elenco di comandi che risponde.',
    serve: 'Avere in poco tempo una parte nuova, per esempio una pianta da un elenco di misure, fatta di muri, porte e quote veri.',
    come: 'IS copia le istruzioni, che nascono dai comandi di questa versione. Incollale nella chat, aggiungi le specifiche e chiedi l\'elenco. Poi EC: incolla la risposta o scegli il file. Ogni comando viene provato su una copia. Se tutto va bene scegli 0;0 oppure un punto con un clic, e la proposta compare sul disegno.',
    opzioni: 'Se ci sono errori, Copia gli errori prepara il testo da rimandare nella chat per avere l\'elenco corretto. Si possono anche inserire solo i comandi riusciti.',
    esempio: 'IS Invio, poi nella chat: una stanza di 6 per 4 metri, porta da 90 a 1,5 m dall\'angolo, quote esterne. La risposta si importa con EC.',
    attenzione: 'L\'assistente esterno non vede il disegno e non controlla il risultato: verifica le misure prima di accettare. I lucidi con lo stesso nome sono quelli che ci sono già.'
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
