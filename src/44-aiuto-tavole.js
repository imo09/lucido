// AIUTO DELLE TAVOLE: le voci per le "i" e per la Guida. I testi dei comandi stanno nella loro registrazione (65-tavole-comandi.js, 65-tavole-stampa.js).
// Le chiavi cominciano con "tavol": così finiscono da sole nel capitolo File e formati della Guida.
Object.assign(AIUTO, {
  tavola: {
    titolo: 'Tavola',
    breve: 'Il foglio aperto: formato, finestre, cartiglio. Sotto ci sono i dati della finestra scelta: scala, posto, lucidi.',
    come: 'Un clic su una finestra la sceglie: si sposta trascinandola, si ridimensiona dai quadratini. Accanto compare una barra con la scala, Adatta, il blocco, Entra e il menu con il resto; Sposta, Copia, Ruota, Scala e Cancella valgono per lei. Doppio clic ci entra: si disegna nel Modello, visto da lì. Esc, o doppio clic fuori, riporta sul foglio.',
    opzioni: 'Bordo: si vede e si stampa il contorno della finestra. Bloccata: scala e inquadratura non cambiano. Sottofondi: in questa finestra si vedono e si stampano.',
    esempio: 'Per un dettaglio a 1:20: scegli la finestra, tocca la scala sulla barra e scegli 1:20, poi entra e trascina il disegno con il tasto centrale.',
    attenzione: 'Un lucido o un oggetto nascosto in una finestra resta nel Modello e nelle altre finestre.'
  },
  'tavola-dati': {
    titolo: 'Dati del cartiglio',
    breve: 'Committente, oggetto, indirizzo, firme e logo si scrivono una volta e valgono in tutte le tavole. Titolo, numero, scala e data sono di ogni tavola.',
    come: 'Titolo, numero, scala e data si compilano da soli: il nome della tavola, il suo posto nell\'elenco, le scale delle finestre, il giorno dell\'ultima modifica. Se li scrivi, vale ciò che hai scritto; se li cancelli tornano automatici.',
    esempio: 'Con finestre a 1:50 e a 1:20 la casella Scala dice 1:50, 1:20.',
    attenzione: 'Il logo entra nel disegno, ridotto a 800 punti di lato.'
  },
  'tavola-cartiglio': {
    titolo: 'Modifica cartiglio',
    breve: 'Righe e colonne si trascinano dai bordi. Ogni casella porta un dato, un testo fisso o un\'immagine.',
    come: 'Scegli una casella nel disegno del cartiglio, poi che cosa contiene, l\'altezza del testo e l\'allineamento. Con Dividi e Aggiungi nascono caselle, righe e colonne.',
    opzioni: 'Il posto: fascia in basso, colonna a destra, riquadro nell\'angolo. Da tastiera i bordi si muovono con le frecce, un millimetro alla volta.',
    attenzione: 'Si salva con un nome tuo e vale in tutti i disegni di questo dispositivo. I disegni già fatti tengono il cartiglio che avevano.'
  },
  tavolo: {
    titolo: 'Tavolo',
    breve: 'Tutte le tavole una accanto all\'altra. Trascinale per cambiare ordine, doppio clic per aprirne una.',
    come: 'Le caselle scelgono le tavole da stampare in un PDF solo, ognuna con il suo formato. L\'ordine è anche quello dei numeri automatici nei cartigli.',
    esempio: 'Spunta tre tavole e premi Stampa scelte: esce un documento di tre pagine.'
  }
});
