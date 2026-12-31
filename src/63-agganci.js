// AGGANCI E GUIDA POLARE A SCHERMO: collega gli interruttori AGGANCIO e POLARE della barra di stato al punto del mouse,
// disegna il segno sul punto preso e mette nei menu e nelle icone ciò che serve ai comandi del modulo.
// Il conto dei punti notevoli sta in 33-agganci.js (aggTrova, aggPolare) e si prova con node.

const AGG_PRESA = 10;   // a quanti pixel dal cursore un punto notevole viene preso
const AGG_PRESA_DITO = 22;   // con un dito, che copre ciò che indica: solo per i punti veri, non per "vicino"
let aggSegno = null;    // l'ultimo punto preso: { tipo, titolo, p } e, per la guida polare, anche da

// ---------- quali agganci valgono ----------
// Ogni tipo si accende e si spegne da solo, con il clic destro sull'icona AGGANCIO (D.imp.agganci, preferenze di questo dispositivo).
// Prolungamento e parallela partono spenti: portano il punto lontano dagli oggetti, e chi non li conosce si troverebbe il cursore guidato.
const AGG_NOMI = { estremo: 'estremi', medio: 'punti medi', centro: 'centri', quadrante: 'quadranti', inserimento: 'punti di inserimento', intersezione: 'intersezioni', perpendicolare: 'perpendicolari', tangente: 'tangenti',
  prolungamento: 'prolungamenti', parallela: 'parallele', vicino: 'punti vicini', sottofondo: 'punti dei sottofondi' };
const AGG_SPENTI = ['prolungamento', 'parallela'];
function aggAcceso(tipo) { const v = D.imp.agganci ? D.imp.agganci[tipo] : undefined; return typeof v === 'boolean' ? v : !AGG_SPENTI.includes(tipo); }
function aggImposta(campi) { D.imp.agganci = { ...D.imp.agganci, ...campi }; salva(); notizia('stato', 'aggancio'); }
// aggSolo = { tipo, richiesta }: l'aggancio chiesto per un punto solo (Maiusc+tasto destro). Vale finché quella richiesta non ha risposta,
// anche con AGGANCIO spento; tipo null: per quel punto nessun aggancio.
let aggSolo = null;
function aggSoloPer(tipo) {
  const attiva = W.sessione.attiva();
  if (!attiva) return;
  aggSolo = { tipo, richiesta: attiva.richiesta };
  W.sessione.scrivi('nota', tipo ? 'Solo per questo punto: ' + AGG_TITOLI[tipo] : 'Per questo punto nessun aggancio');
}
// aggModi() -> { estremo: true, ... }: i tipi che valgono adesso, per aggTrova
const aggModi = () => Object.fromEntries(Object.keys(AGG_TITOLI).map(tipo => [tipo, aggSolo ? aggSolo.tipo === tipo : aggAcceso(tipo)]));

// I segmenti di riferimento per prolungamento e parallela: si raccolgono fermando il cursore per un attimo su un tratto o su un suo estremo.
// Restano gli ultimi due, finché il comando non finisce.
const AGG_SOSTA = 250;
const AGG_RACCOLTA = { presi: [], attesa: '', orologio: 0 };
function aggRaccogli(doc, p, tolleranza) {
  const segmenti = aggSegmenti(doc, p, tolleranza), chiave = segmenti.length ? JSON.stringify(segmenti) : '';
  if (chiave === AGG_RACCOLTA.attesa) return;
  clearTimeout(AGG_RACCOLTA.orologio);
  AGG_RACCOLTA.attesa = chiave;
  if (chiave) AGG_RACCOLTA.orologio = setTimeout(() => {
    const nuovi = new Set(segmenti.map(s => JSON.stringify(s)));
    AGG_RACCOLTA.presi = [...segmenti, ...AGG_RACCOLTA.presi.filter(s => !nuovi.has(JSON.stringify(s)))].slice(0, 2);
    ridisegnaSopra();
  }, AGG_SOSTA);
}
function aggSmetti() { clearTimeout(AGG_RACCOLTA.orologio); Object.assign(AGG_RACCOLTA, { presi: [], attesa: '' }); aggSolo = null; }
for (const nome of ['comando', 'aperto']) alla(nome, () => { if (!W.sessione.attiva() && (aggSolo || AGG_RACCOLTA.presi.length || AGG_RACCOLTA.attesa)) aggSmetti(); });

// Gli agganci vengono prima di SNAP (50) e ORTO (60) e fermano la fila: un punto preso su un oggetto non si corregge più.
// Valgono solo mentre un comando chiede un punto, una distanza o un angolo.
aggiustaPunto((p, { da, vista, lavoro }) => {
  aggSegno = null;
  const attiva = lavoro.sessione.attiva();
  if (aggSolo && (!attiva || aggSolo.richiesta !== attiva.richiesta)) aggSolo = null;
  if (!attiva || !['punto', 'distanza', 'angolo'].includes(attiva.richiesta.tipo) || (!aggSolo && (attiva.richiesta.agganci === false || !statoAcceso('aggancio'))) || (aggSolo && !aggSolo.tipo)) return p;
  const modi = aggModi(), presa = AGG_PRESA / vista.zoom, presi = AGG_RACCOLTA.presi,
    trovato = (AREA.tocchi.size && aggTrova(lavoro.doc, p, AGG_PRESA_DITO / vista.zoom, { da, modi: { ...modi, vicino: false }, presi })) || aggTrova(lavoro.doc, p, presa, { da, modi, presi });
  if (modi.prolungamento || modi.parallela) aggRaccogli(lavoro.doc, trovato && !trovato.rif ? trovato.p : p, presa);
  if (!trovato) return p;
  aggSegno = trovato;
  return { p: trovato.p, fermo: true };
}, 20);
// La guida polare viene dopo SNAP: porta il punto sulla direzione più vicina fra i multipli del suo passo (45 gradi in partenza).
aggiustaPunto((p, { da, vista }) => {
  if (!da || !statoAcceso('polare') || statoAcceso('orto')) return p;
  const guida = aggPolare(p, da, AGG_PRESA / vista.zoom, passoDi('polare'));
  if (!guida) return p;
  aggSegno = { tipo: 'polare', titolo: 'Polare ' + gradi(guida.angolo), p: guida.p, da };
  return guida.p;
}, 55);

// Il segno: una forma per ogni aggancio, con il nome accanto. Lo stato si legge anche da #lavoro[data-aggancio].
sovrapposizione((c, { schermo, colore, cursore, lavoro }) => {
  const dove = document.getElementById('lavoro'), s = aggSegno && cursore && lavoro.sessione.attiva() && pUguali(aggSegno.p, cursore, 1e-9) ? aggSegno : null;
  if (dove) { if (s) dove.dataset.aggancio = s.tipo; else delete dove.dataset.aggancio; }
  if (AGG_RACCOLTA.presi.length && lavoro.sessione.attiva()) {   // un più agli estremi dei segmenti di riferimento
    c.globalAlpha = 1; c.strokeStyle = colore('--evidenza'); c.lineWidth = 1; c.setLineDash([]); c.beginPath();
    for (const q of AGG_RACCOLTA.presi.flatMap(r => [r.da, r.a])) { const [qx, qy] = schermo(q).map(n => Math.round(n) + 0.5); c.moveTo(qx - 5, qy); c.lineTo(qx + 5, qy); c.moveTo(qx, qy - 5); c.lineTo(qx, qy + 5); }
    c.stroke();
  }
  if (!s) return;
  const [x, y] = schermo(s.p).map(n => Math.round(n) + 0.5), r = 6;
  c.globalAlpha = 1; c.strokeStyle = colore('--evidenza');
  if (s.tipo === 'polare') {
    const [x0, y0] = schermo(s.da), lunga = Math.hypot(x - x0, y - y0) || 1, k = 4000 / lunga;
    c.lineWidth = 1; c.setLineDash([2, 4]);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x - x0) * k, y0 + (y - y0) * k); c.stroke();
  }
  if (s.rif) { c.lineWidth = 1; c.setLineDash([2, 4]); c.beginPath(); for (const q of s.rif) { c.moveTo(...schermo(q)); c.lineTo(x, y); } c.stroke(); }
  c.setLineDash([]); c.lineWidth = 2;
  c.beginPath();
  if (s.tipo === 'estremo' || s.tipo === 'sottofondo') c.rect(x - r, y - r, r * 2, r * 2);
  else if (s.tipo === 'medio') { c.moveTo(x, y - r); c.lineTo(x + r, y + r); c.lineTo(x - r, y + r); c.closePath(); }
  else if (s.tipo === 'centro') c.arc(x, y, r, 0, Math.PI * 2);
  else if (s.tipo === 'quadrante') { c.moveTo(x, y - r - 1); c.lineTo(x + r + 1, y); c.lineTo(x, y + r + 1); c.lineTo(x - r - 1, y); c.closePath(); }
  else if (s.tipo === 'inserimento') { c.rect(x - r, y - r, r + 2, r + 2); c.rect(x - 2, y - 2, r + 2, r + 2); }
  else if (s.tipo === 'perpendicolare') { c.moveTo(x - r, y - r); c.lineTo(x - r, y + r); c.lineTo(x + r, y + r); c.moveTo(x - r, y); c.lineTo(x, y); c.lineTo(x, y + r); }
  else if (s.tipo === 'tangente') { c.arc(x, y + 1, r - 1, 0, Math.PI * 2); c.moveTo(x - r - 2, y - r + 1); c.lineTo(x + r + 2, y - r + 1); }
  else if (s.tipo === 'prolungamento') { for (const k of [-r, 0, r]) { c.moveTo(x + k - 1.5, y); c.lineTo(x + k + 1.5, y); } c.moveTo(x, y - r); c.lineTo(x, y - r + 3); c.moveTo(x, y + r); c.lineTo(x, y + r - 3); }
  else if (s.tipo === 'parallela') { c.moveTo(x - r, y + r - 2); c.lineTo(x + 2, y - r); c.moveTo(x - 2, y + r); c.lineTo(x + r, y - r + 2); }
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
interruttoreStato({ id: 'polare', titolo: 'POLARE', tasto: 'F10', ordine: 40, aiuto: 'polare', get descrizione() { return 'Guida il punto lungo le direzioni a multipli di ' + passoGradi(passoDi('polare')); },
  opzioni: () => passoVoci('polare', [15, 22.5, 30, 45, 90], passoGradi, { titolo: 'Angolo della guida polare', etichetta: 'Gradi fra una direzione e l\'altra' }) });
interruttoreStato({ id: 'aggancio', titolo: 'AGGANCIO', tasto: 'F3', ordine: 50, predefinito: true, aiuto: 'agganci',
  get descrizione() { const nomi = Object.keys(AGG_NOMI).filter(aggAcceso).map(t => AGG_NOMI[t]); return nomi.length ? 'Aggancia il punto a ' + (nomi.length > 1 ? nomi.slice(0, -1).join(', ') + ' e ' : '') + nomi.at(-1) : 'Nessun tipo di aggancio scelto'; },
  opzioni: () => [...Object.keys(AGG_TITOLI).map(t => ({ titolo: AGG_TITOLI[t], icona: 'agg-' + t, spunta: aggAcceso(t), fai: () => aggImposta({ [t]: !aggAcceso(t) }) })), { separatore: true },
    { titolo: 'Tutti', fai: () => aggImposta(Object.fromEntries(Object.keys(AGG_TITOLI).map(t => [t, true]))) }, { titolo: 'Come in partenza', fai: () => aggImposta(Object.fromEntries(Object.keys(AGG_TITOLI).map(t => [t, !AGG_SPENTI.includes(t)]))) }] });
// POLARE e ORTO non stanno accesi insieme: l'ultimo acceso spegne l'altro.
alla('stato', id => {
  if (id === 'polare' && statoAcceso('polare') && statoAcceso('orto')) statoCambia('orto', false);
  if (id === 'orto' && statoAcceso('orto') && statoAcceso('polare')) statoCambia('polare', false);
});

// Icone che al corredo mancavano.
Object.assign(ICONE, {
  esplodi: 'M12 12L5 5M12 12l7-7M12 12l-7 7M12 12l7 7M5 8V5h3M16 5h3v3M5 16v3h3M16 19h3v-3',
  area: 'M4 20V9l7-5 9 6v10zM8 16l8-8M12 16l4-4M8 12l3-3',
  // i segni degli agganci, gli stessi che compaiono sul disegno
  'agg-estremo': 'M6 6h12v12H6z', 'agg-medio': 'M12 5l7 13H5z', 'agg-centro': 'M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14', 'agg-quadrante': 'M12 4l8 8-8 8-8-8z', 'agg-inserimento': 'M5 5h9v9H5zM10 10h9v9h-9z',
  'agg-intersezione': 'M6 6l12 12M18 6L6 18', 'agg-perpendicolare': 'M6 4v14h14M6 12h6v6', 'agg-tangente': 'M12 8a6 6 0 1 0 0 12a6 6 0 1 0 0-12M4 8h16', 'agg-prolungamento': 'M4 20l7-7M13 11l1.5-1.5M16.5 7.5l1.5-1.5M20 4h.1',
  'agg-parallela': 'M5 17L15 4M9 20L19 7', 'agg-vicino': 'M6 5h12L6 19h12z', 'agg-sottofondo': 'M4 7h13v13H4zM8 3h13v13'
});

// Voci dei menu: titolo e sigla vengono dal registro dei comandi.
[['linea', 10], ['polilinea', 20], ['cerchio', 25], ['arco', 30], ['rettangolo', 40], ['tratteggio', 50]].forEach(([nome, ordine]) => voceMenu({ menu: 'Inserisci', comando: nome, ordine }));
voceMenu({ menu: 'Inserisci', id: 'sep-annota', separatore: true, ordine: 60 });
[['testo', 70], ['quota', 80]].forEach(([nome, ordine]) => voceMenu({ menu: 'Inserisci', comando: nome, ordine }));
voceMenu({ menu: 'Modifica', id: 'sep-trasforma', separatore: true, ordine: 100 });
['sposta', 'copia', 'ruota', 'specchia', 'scala'].forEach((nome, i) => voceMenu({ menu: 'Modifica', comando: nome, ordine: 110 + i * 10 }));
voceMenu({ menu: 'Modifica', id: 'sep-forma', separatore: true, ordine: 200 });
['offset', 'taglia', 'estendi', 'raccorda'].forEach((nome, i) => voceMenu({ menu: 'Modifica', comando: nome, ordine: 210 + i * 10 }));
voceMenu({ menu: 'Modifica', comando: 'esplodi', dentro: 'altre', ordine: 250 });
voceMenu({ menu: 'Strumenti', comando: 'misura', ordine: 10 });
voceMenu({ menu: 'Strumenti', comando: 'area', ordine: 20 });
