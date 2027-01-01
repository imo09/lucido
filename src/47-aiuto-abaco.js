// AIUTO dell'abaco e delle tipologie di porte e finestre: la voce per la "i" del pannello e per la Guida.
Object.assign(AIUTO, {
  'edil-abaco': {   // "edil" la porta nel capitolo Libreria edilizia (45b-guida-indice.js)
    titolo: 'Abaco',
    breve: 'La tabella dei pezzi usati in un disegno, porte, finestre, muri, pilastri, scale, sanitari, arredi, che si aggiorna a ogni cambiamento.',
    serve: 'Avere in tavola l\'abaco degli infissi o degli arredi sempre uguale al disegno, con figura, codice, misure e quantità, ed esportarlo in Excel.',
    come: 'ABA lo mette nel disegno. Selezionandolo compare il suo pannello: la prima riga dice che cosa elenca, il più apre gli altri generi; Colonne, Ordine e Conta aprono ognuno il suo menu. Il pulsante Dai un codice crea le tipologie che mancano, P01, F01, M01: pezzi uguali, stesso codice. In Righe e note un tocco sulla descrizione la riscrive, il foglietto aggiunge una nota, l\'occhio nasconde la riga. La freccia in alto lo salva in un file CSV per Excel.',
    opzioni: 'TP Modifica cambia una tipologia: larghezza 0,90; altezza 2,10; materiale legno; note REI 60. Cambiano tutti i pezzi che la usano, tranne quelli modificati a mano, che nell\'abaco hanno un asterisco. Per una finestra il prospetto legge anche ante (un numero) e apertura (battente, scorrevole, fissa, vasistas, anta ribalta). Titolo, testi, figure e larghezza, in millimetri di carta, sono nel pannello Proprietà.',
    esempio: 'ABA Elenca porte, finestre Invio, poi un clic.',
    attenzione: 'Senza l\'altezza di una porta o di una finestra il prospetto non si può disegnare: resta la pianta. Lo spessore dei muri c\'è sempre, la superficie solo se hanno un\'altezza, ed è lorda, vani compresi. Non si contano i lucidi nascosti, i vani senza serramento e ciò che sta dentro un blocco. Le righe nascoste escono anche dai totali.'
  }
});
