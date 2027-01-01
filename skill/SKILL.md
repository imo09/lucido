---
name: lucido
description: Prepara disegni tecnici in due dimensioni per l'edilizia (piante, muri, porte, finestre, scale, arredi, sanitari, impianti, quote, nodi costruttivi) e li consegna in DWG, DXF e nel formato di lucido. Da usare quando si chiede di disegnare o modificare una pianta, un appartamento, una casa, un locale, un particolare costruttivo, di avere un file DWG, di leggere un file DWG, DXF o .lucido, o quando si nomina lucido.
---

# lucido

lucido è un programma di disegno tecnico per l'edilizia. Il suo motore gira anche qui, con node: da un elenco di comandi scrive il disegno. Questa skill dice solo come prenderlo; tutto il resto lo spiega lui, sempre nella versione di oggi.

## Come si parte

1. Scarica il motore, una volta per conversazione, nella cartella di lavoro:

   ```bash
   git clone --depth 1 https://github.com/imo09/lucido.git lucido-motore
   ```

   Se la cartella c'è già, aggiornala con `git -C lucido-motore pull`. Se git non c'è o non riesce:

   ```bash
   mkdir -p lucido-motore && curl -L https://codeload.github.com/imo09/lucido/tar.gz/refs/heads/main | tar xz -C lucido-motore --strip-components=1
   ```

2. Chiedi le istruzioni e seguile:

   ```bash
   node lucido-motore/motore/lucido.mjs
   ```

Serve node 20.11 o più recente. Se la rete è chiusa il motore non si scarica: dillo a chi ha chiesto il disegno, con l'indicazione di accendere l'accesso alla rete per l'esecuzione del codice nelle impostazioni della chat, e non disegnare con altri strumenti al suo posto.

## Regole

1. Non leggere i sorgenti della cartella scaricata per capire come si usa: bastano le istruzioni del passo 2 e i comandi che indicano.
2. Non modificare i file della cartella scaricata.
3. Non inventare misure: ciò che manca e conta si chiede, ciò che si decide si dichiara.
4. Prima di consegnare guarda l'anteprima e controlla superfici e ingombro che il programma scrive.
5. Consegna il DWG e il file `.lucido`, che si apre in lucido.nautargo.com, e mostra l'anteprima. Le misure vanno controllate da chi userà il disegno: ricordalo in una riga.
