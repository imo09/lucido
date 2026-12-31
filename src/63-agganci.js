// AGGANCI E GUIDA POLARE A SCHERMO: collega gli interruttori AGGANCIO e POLARE della barra di stato al punto del mouse,
// disegna il segno sul punto preso e mette nei menu e nelle icone ciò che serve ai comandi del modulo.
// Il conto dei punti notevoli sta in 33-agganci.js (aggTrova, aggPolare) e si prova con node.

const AGG_PRESA = 10;   // a quanti pixel dal cursore un punto notevole viene preso
const AGG_PRESA_DITO = 22;   // con un dito, che copre ciò che indica: solo per i punti veri, non per "vicino"
let aggSegno = null;    // l'ultimo punto preso: { tipo, titolo, p } e, per la guida polare, anche da

// Gli agganci vengono prima di SNAP (50) e ORTO (60) e fermano la fila: un punto preso su un oggetto non si corregge più.
// Valgono solo mentre un comando chiede un punto, una distanza o un angolo.
aggiustaPunto((p, { da, vista, lavoro }) => {
  aggSegno = null;
  const attiva = lavoro.sessione.attiva();
  if (!attiva || !['punto', 'distanza', 'angolo'].includes(attiva.richiesta.tipo) || attiva.richiesta.agganci === false || !statoAcceso('aggancio')) return p;
  const trovato = (AREA.tocchi.size && aggTrova(lavoro.doc, p, AGG_PRESA_DITO / vista.zoom, { da, modi: { vicino: false } })) || aggTrova(lavoro.doc, p, AGG_PRESA / vista.zoom, { da });
  if (!trovato) return p;
  aggSegno = trovato;
  return { p: trovato.p, fermo: true };
}, 20);
// La guida polare viene dopo SNAP: porta il punto sulla direzione più vicina fra quelle a multipli di 45 gradi dal punto di partenza.
aggiustaPunto((p, { da, vista }) => {
  if (!da || !statoAcceso('polare') || statoAcceso('orto')) return p;
  const guida = aggPolare(p, da, AGG_PRESA / vista.zoom);
  if (!guida) return p;
  aggSegno = { tipo: 'polare', titolo: 'Polare ' + gradi(guida.angolo), p: guida.p, da };
  return guida.p;
}, 55);

// Il segno: una forma per ogni aggancio, con il nome accanto. Lo stato si legge anche da #lavoro[data-aggancio].
sovrapposizione((c, { schermo, colore, cursore, lavoro }) => {
  const dove = document.getElementById('lavoro'), s = aggSegno && cursore && lavoro.sessione.attiva() && pUguali(aggSegno.p, cursore, 1e-9) ? aggSegno : null;
  if (dove) { if (s) dove.dataset.aggancio = s.tipo; else delete dove.dataset.aggancio; }
  if (!s) return;
  const [x, y] = schermo(s.p).map(n => Math.round(n) + 0.5), r = 6;
  c.globalAlpha = 1; c.strokeStyle = colore('--evidenza');
  if (s.tipo === 'polare') {
    const [x0, y0] = schermo(s.da), lunga = Math.hypot(x - x0, y - y0) || 1, k = 4000 / lunga;
    c.lineWidth = 1; c.setLineDash([2, 4]);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x - x0) * k, y0 + (y - y0) * k); c.stroke();
  }
  c.setLineDash([]); c.lineWidth = 2;
  c.beginPath();
  if (s.tipo === 'estremo' || s.tipo === 'sottofondo') c.rect(x - r, y - r, r * 2, r * 2);
  else if (s.tipo === 'medio') { c.moveTo(x, y - r); c.lineTo(x + r, y + r); c.lineTo(x - r, y + r); c.closePath(); }
  else if (s.tipo === 'centro') c.arc(x, y, r, 0, Math.PI * 2);
  else if (s.tipo === 'quadrante') { c.moveTo(x, y - r - 1); c.lineTo(x + r + 1, y); c.lineTo(x, y + r + 1); c.lineTo(x - r - 1, y); c.closePath(); }
  else if (s.tipo === 'inserimento') { c.rect(x - r, y - r, r + 2, r + 2); c.rect(x - 2, y - 2, r + 2, r + 2); }
  else if (s.tipo === 'perpendicolare') { c.moveTo(x - r, y - r); c.lineTo(x - r, y + r); c.lineTo(x + r, y + r); c.moveTo(x - r, y); c.lineTo(x, y); c.lineTo(x, y + r); }
  else if (s.tipo === 'vicino') { c.moveTo(x - r, y - r); c.lineTo(x + r, y - r); c.lineTo(x - r, y + r); c.lineTo(x + r, y + r); c.closePath(); }
  else { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); }   // intersezione e guida polare: una croce
  c.stroke();
  if (AREA.tocchi.size) return;   // con un dito il nome sta nella lente (73-revisione-schermo.js)
  c.font = '11px "Space Grotesk", system-ui, sans-serif';
  const largo = Math.ceil(c.measureText(s.titolo).width) + 12;
  c.lineWidth = 1; c.fillStyle = colore('--rialzo'); c.strokeStyle = colore('--contorno');
  c.fillRect(x + 12, y + 12, largo, 18); c.strokeRect(x + 12, y + 12, largo, 18);
  c.fillStyle = colore('--testo'); c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(s.titolo, x + 18, y + 21.5);
}, 60);

// Gli interruttori c'erano già, in attesa: registrati di nuovo senza "daCollegare" diventano attivi (docs/contratti.md, G3).
interruttoreStato({ id: 'polare', titolo: 'POLARE', tasto: 'F10', ordine: 40, aiuto: 'polare', descrizione: 'Guida il punto lungo le direzioni a multipli di 45 gradi' });
interruttoreStato({ id: 'aggancio', titolo: 'AGGANCIO', tasto: 'F3', ordine: 50, predefinito: true, aiuto: 'agganci', descrizione: 'Aggancia il punto a estremi, punti medi, centri, intersezioni, perpendicolari, punti vicini e punti dei sottofondi' });
// POLARE e ORTO non stanno accesi insieme: l'ultimo acceso spegne l'altro.
alla('stato', id => {
  if (id === 'polare' && statoAcceso('polare') && statoAcceso('orto')) statoCambia('orto', false);
  if (id === 'orto' && statoAcceso('orto') && statoAcceso('polare')) statoCambia('polare', false);
});

// Icone che al corredo mancavano.
Object.assign(ICONE, {
  esplodi: 'M12 12L5 5M12 12l7-7M12 12l-7 7M12 12l7 7M5 8V5h3M16 5h3v3M5 16v3h3M16 19h3v-3',
  area: 'M4 20V9l7-5 9 6v10zM8 16l8-8M12 16l4-4M8 12l3-3'
});

// Voci dei menu: titolo e sigla vengono dal registro dei comandi.
[['linea', 10], ['polilinea', 20], ['cerchio', 25], ['arco', 30], ['rettangolo', 40], ['tratteggio', 50]].forEach(([nome, ordine]) => voceMenu({ menu: 'Inserisci', comando: nome, ordine }));
voceMenu({ menu: 'Inserisci', id: 'sep-annota', separatore: true, ordine: 60 });
[['testo', 70], ['quota', 80]].forEach(([nome, ordine]) => voceMenu({ menu: 'Inserisci', comando: nome, ordine }));
voceMenu({ menu: 'Modifica', id: 'sep-trasforma', separatore: true, ordine: 100 });
['sposta', 'copia', 'ruota', 'specchia', 'scala'].forEach((nome, i) => voceMenu({ menu: 'Modifica', comando: nome, ordine: 110 + i * 10 }));
voceMenu({ menu: 'Modifica', id: 'sep-forma', separatore: true, ordine: 200 });
['offset', 'taglia', 'estendi', 'raccorda', 'esplodi'].forEach((nome, i) => voceMenu({ menu: 'Modifica', comando: nome, ordine: 210 + i * 10 }));
voceMenu({ menu: 'Strumenti', comando: 'misura', ordine: 10 });
voceMenu({ menu: 'Strumenti', comando: 'area', ordine: 20 });
