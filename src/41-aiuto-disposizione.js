// AIUTO della disposizione: dove stanno menu, pulsanti, barre e pannelli, e come si cambiano. I testi del comando stanno nella sua registrazione.
Object.assign(AIUTO, {
  disposizione: {
    titolo: 'Classica o a schede',
    breve: 'Due modi di avere gli stessi strumenti. Classica: menu in alto e tavolozza a lato. A schede: il menu File e sei schede, ognuna con i suoi gruppi di pulsanti.',
    opzioni: 'Le schede sono Inizio (disegna, seleziona, modifica, lucidi), Edilizia, Annota, Inserisci (blocchi, sottofondi, file), Tavole e Vista. Compaiono solo quelle che hanno pulsanti.',
    come: 'Si sceglie da Impostazioni, dal menu Vista (Disposizione) o da Personalizza. Con le schede, le frecce passano da una all\'altra.',
    attenzione: 'I pulsanti che non ci stanno in larghezza vanno nel pulsante Altri strumenti, in fondo alla fila. La scelta vale solo su questo dispositivo.'
  },
  personalizza: {
    titolo: 'Personalizza',
    breve: 'Aggiunge, toglie e sposta pulsanti, gruppi, barre e pannelli, e salva la disposizione con un nome.',
    come: 'Si apre dal menu Vista o dalle Impostazioni. Finché è aperto i pulsanti si trascinano: su un altro posto per spostarli, fuori dalla tavolozza per toglierli, dall\'elenco dei comandi per aggiungerli. Un gruppo si trascina dal titolo.',
    opzioni: 'Tutto si fa anche senza trascinare: ogni comando dell\'elenco ha un pulsante per aggiungerlo o toglierlo e uno per spostarlo; ogni pannello ha la casella per mostrarlo e il pulsante con il suo posto.',
    esempio: 'Metti i Lucidi a sinistra, scrivi "Rilievo" nel nome e premi Salva: la ritrovi nel menu Vista, Disposizione.',
    attenzione: 'Un comando tolto dai pulsanti resta nei menu e nella riga di comando. Ripristina torna alla partenza e si può annullare dall\'avviso. Le disposizioni salvate restano su questo dispositivo.'
  },
  'pannelli-posto': {
    titolo: 'Spostare barre e pannelli',
    breve: 'Tavolozza e pannelli si agganciano a sinistra, in alto, a destra o in basso. Nessuno galleggia sul disegno.',
    come: 'Trascina un pannello dalla testata, o la tavolozza dalla presa sul bordo: un riquadro mostra dove si aggancia. Sopra o sotto un altro pannello si mette nella stessa colonna, di fianco ne apre una nuova. Esc rinuncia.',
    opzioni: 'La larghezza si cambia trascinando il bordo fra il pannello e il disegno; con un doppio clic torna quella di partenza. Da tastiera: si arriva al bordo con Tab e si usano le frecce, con Maiusc a passi più lunghi.',
    attenzione: 'Se lo spazio non basta le colonne si stringono da sole, perché al disegno resti posto.'
  }
});
AIUTO.lettura = { ...AIUTO.lettura,
  opzioni: 'La scritta Lettura nella barra di stato è un pulsante: dice perché mancano gli strumenti e come riaverli. Su un computer con la finestra piccola offre anche Mostra comunque gli strumenti.' };
