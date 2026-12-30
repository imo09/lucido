# lucido - handoff

Lo stato del lavoro, versione per versione. Chi riprende legge l'ultima voce, poi `contratti.md`.

## Versione 0.1 - fondazione

Costruita con fabbrica 0.5, a partire dal guscio.

### Che cosa c'è

1. [fatto] Guscio adattato: build, versione da un'unica fonte, schermata di avvio, temi chiaro e scuro, Impostazioni, Guida di base, copia di sicurezza, aggiornamento, funzionamento senza rete.
2. [fatto] Nucleo senza pagina: geometria, documento con lucidi, blocchi, tavole e sottofondi, transazioni con annulla e ripeti, proposte, selezione, registro dei comandi nei tre modi, coordinate, strato dei formati con il formato proprio, vista.
3. [fatto] Area di lavoro su computer: barra con menu, tavolozza generata dal registro, tela con griglia, pan, zoom e mirino, pannelli Lucidi e Proprietà, riga di comando con storia, barra di stato, linguette, striscia della proposta.
4. [fatto] Comandi: LINEA, CERCHIO, CANCELLA, ANNULLA, RIPETI, ZOOM, LUCIDO, TAVOLA.
5. [fatto] Disegni in IndexedDB: elenco, nuovo, apri, rinomina, elimina, apri da file, scarica, salvataggio automatico con esito.
6. [parziale] Tablet e telefono: lettura con pan e zoom, proposta da accettare. Mancano misura, nuvole e note.
7. [parziale] Tavole: si creano e mostrano il contorno del foglio. Mancano impaginazione e stampa.
8. [parziale] Interruttori POLARE e AGGANCIO: ci sono, li collega il modulo del disegno.
9. [da fare] I sette moduli della sezione B dei contratti.

### Regole di fabbrica

R1 schermata di avvio con le tre scelte: sì. R2 versione a vista: sì. R3 ingranaggio: sì. R4 "i": sì, con la deroga per l'area di lavoro. R5 Guida: sì, di base. R6 temi e contrasti: sì, 51 coppie misurate per tema. R7 nome dello studio: sì. R8 schermate basse: deroga per l'area di lavoro, sì per le altre. R9 avviso di versione nuova: sì. R10 esito del salvataggio: sì, per preferenze e disegni. R11 versione da un'unica fonte: sì.

Deroghe: `progetto.md`, sezione D.

### Scelte orizzontali

Scelte nate qui che potrebbero servire ad altre app.

1. Registro unico delle azioni, con tre ingressi (pulsante, riga scritta, chiamata con argomenti) e descrizione leggibile da una macchina: Guida ed elenco degli strumenti per un assistente nascono dallo stesso dato.
2. Proposte: le modifiche di un assistente si provano su una copia, si mostrano come differenze, entrano con un solo passo di annulla.
3. Colori scelti da chi usa l'app come nomi di inchiostro, con un valore per tema misurato dalla prova dei contrasti.
4. Archivio doppio: preferenze in localStorage per averle prima del primo disegno, contenuti grandi in IndexedDB dietro un deposito che nelle prove è una mappa in memoria.
5. Registri dell'interfaccia: ogni modulo aggiunge pannelli, voci e gesti dal proprio file, senza toccare quelli degli altri.
6. Soglia dei bersagli a due misure, 24 px con il mouse e 44 al tocco, misurata dalla stessa prova.
