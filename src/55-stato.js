// STATO: ciò che l'app ha in memoria e come lo salva, dichiarando l'esito (Regola R10).
//   D    le preferenze: { schema, imp }. Stanno in localStorage (30-archivio.js). Si cambia D, poi salva() e disegna()
//   W    il disegno aperto: { doc, registro, selezione, vista, sessione, lettura, tavola } (29-lavoro.js). Si salva da solo nel magazzino
//   INDICE   le voci dell'elenco dei disegni: [{ id, nome, modificato, creato, oggetti, peso }]

let D = null;
let W = null;
let INDICE = [];
let salvatoAlle = null;  // momento dell'ultimo salvataggio riuscito, da mostrare nelle Impostazioni
let nonSalvato = false;  // l'ultimo salvataggio delle preferenze non è riuscito
let modifiche = 0;       // sale a ogni cambiamento dei dati, di questa scheda o di un'altra: serve a sapere se un "Annulla" è ancora valido
let preferenzeNegate = false;   // il browser non concede localStorage: la striscia che lo dice resta
let inCorso = 0;         // lavori lunghi non ancora finiti (importazione, apertura): le prove aspettano che torni a zero

// ---------- preferenze ----------

// salva() -> true o false. Se non riesce compare la striscia fissa, con il rimedio: esportare una copia.
function salva() {
  modifiche++;
  nonSalvato = !salvaArchivio(D);
  if (!nonSalvato) { salvatoAlle = Date.now(); if (!disegnoNonSalvato && !archivioChiuso && !altraScheda) togliStriscia(); return true; }
  strisciaNonSalvato();
  return false;
}
function strisciaNonSalvato() {
  striscia('Non salvato: esporta una copia.', [{ testo: 'Esporta', fai: () => esporta() },
    { testo: 'Riprova', fai: async () => { const riuscito = salva() && await salvaDisegno(); avviso(riuscito ? 'Salvato' : 'Il salvataggio non riesce ancora'); } }], info('salvataggio'));
}

// imposta('tema', 'scuro'): cambia una preferenza, la salva, la applica e ridisegna
function imposta(nome, valore) {
  D.imp[nome] = valore;
  salva();
  applicaPreferenze();
  disegna();
}

// Applica le preferenze alla pagina e ne tiene la copia leggera che il codice in testa alla pagina legge prima del primo disegno (S2).
function applicaPreferenze() {
  try {
    localStorage.setItem('{{NOME}}-tema', D.imp.tema);
    localStorage.setItem('{{NOME}}-avvio', D.imp.avvio);
  } catch (e) { /* senza archivio le preferenze valgono finché l'app è aperta */ }
  applicaTema(D.imp.tema);
  document.documentElement.dataset.aiuti = D.imp.aiuti ? 'si' : 'no';
  notizia('tema');
}

// Due schede aperte (errore E12): quando un'altra scheda salva le preferenze, questa rilegge e ridisegna.
// Se però questa ha modifiche che non è riuscita a salvare, non le butta: restano le sue.
// Se l'altra ha scritto dati che questa non sa leggere, questa riparte e lo dice con la schermata di recupero.
addEventListener('storage', evento => {
  if (evento.key !== CHIAVE_DATI || !D) return;
  const letto = leggiArchivio();
  if (letto.esito !== 'ok') { if (!nonSalvato) location.reload(); return; }
  D = nonSalvato ? unisciDati(D, letto.dati) : letto.dati;
  modifiche++;
  applicaPreferenze();
  applicaModo();
  disegna();
  notizia('stato');
  notizia('disposizione');
});

// Archiviazione protetta (S53): si chiede al browser, dove la prevede, di non cancellare i dati quando lo spazio scarseggia.
// È il browser a decidere; l'app non mostra l'esito, lo spiega la Guida.
function chiediProtezione() {
  try { navigator.storage.persist().catch(() => {}); } catch (e) { /* il browser non la prevede */ }
}

// ---------- il disegno aperto ----------

let disegnoSalvatoAlle = null;   // momento dell'ultimo salvataggio riuscito del disegno aperto
let disegnoNonSalvato = false;   // l'ultimo salvataggio del disegno non è riuscito: in memoria c'è qualcosa che il magazzino non ha
let disegnoDaSalvare = false;    // ci sono modifiche che aspettano il prossimo salvataggio automatico
let archivioChiuso = false;      // il browser non concede il magazzino: si lavora in memoria e nulla resta
let altraScheda = false;         // un'altra scheda ha salvato questo disegno mentre qui c'erano modifiche: si aspetta una scelta
let orologioDisegno = 0, salvataggioInCorso = null;
const SCHEDA = idCasuale('s');   // il nome di questa scheda, per riconoscere i propri messaggi
let canale = null;
try { canale = new BroadcastChannel('{{NOME}}'); } catch (e) { /* senza canale le schede non si parlano: vale l'ultimo salvataggio */ }

// esitoDisegno() -> le parole da mostrare accanto al nome: "Salvato alle 10:42", "Da salvare", "Non salvato", "Non resta salvato"
function esitoDisegno() {
  if (archivioChiuso) return 'Non resta salvato';
  if (disegnoNonSalvato) return 'Non salvato';
  if (disegnoDaSalvare || salvataggioInCorso) return 'Da salvare';
  return disegnoSalvatoAlle ? 'Salvato alle ' + ora(disegnoSalvatoAlle) : '';
}

// daSalvare(): il disegno è cambiato. Il salvataggio parte da solo dopo una breve pausa, così una serie di gesti scrive una volta sola.
function daSalvare(ritardo = 700) {
  if (!W) return;
  disegnoDaSalvare = true; modifiche++;
  clearTimeout(orologioDisegno);
  orologioDisegno = setTimeout(salvaDisegno, ritardo);
  notizia('salvataggio');
}

// salvaDisegno() -> promessa di true o false. Scrive subito il disegno aperto e dichiara l'esito: se non riesce compare la striscia.
async function salvaDisegno() {
  if (!W) return true;
  if (archivioChiuso || altraScheda) return false;
  clearTimeout(orologioDisegno);
  if (salvataggioInCorso) await salvataggioInCorso;
  const lavoro = W;
  lavoro.doc.vista = tavVistaModello(lavoro);   // anche mentre si guarda una tavola
  disegnoDaSalvare = false;
  salvataggioInCorso = magazzinoSalva(lavoro.doc);
  const riuscito = await salvataggioInCorso;
  salvataggioInCorso = null;
  if (lavoro !== W) return riuscito;
  disegnoNonSalvato = !riuscito;
  if (riuscito) {
    disegnoSalvatoAlle = salvatoAlle = Date.now();
    if (!nonSalvato && !preferenzeNegate) togliStriscia();
    if (canale) canale.postMessage({ tipo: 'salvato', id: lavoro.doc.id, scheda: SCHEDA });
    aggiornaIndice();
  } else strisciaNonSalvato();
  notizia('salvataggio');
  return riuscito;
}

async function aggiornaIndice() {
  const elenco = await magazzinoElenco();
  if (elenco.esito === 'ok') INDICE = elenco.disegni;
  notizia('indice');
  return elenco;
}

// lavoroApri(doc): rende questo documento il disegno aperto e collega le sue notizie al resto dell'app
function lavoroApri(doc) {
  if (W) W.sessione.termina();
  W = lavoroNuovo(doc, { lettura: modoDi() !== 'desktop' });
  const lavoro = W;
  lavoro.registro.ascolta(e => {
    if (lavoro !== W) return;
    if (e.tipo === 'proposta') return notizia('proposta', e.proposta);
    notizia('documento', e);
    if (e.tipo !== 'vivo') daSalvare();
  });
  lavoro.selezione.ascolta(() => { if (lavoro === W) notizia('selezione'); });
  lavoro.sessione.ascolta(() => { if (lavoro === W) notizia('comando'); });
  disegnoNonSalvato = disegnoDaSalvare = altraScheda = false;
  disegnoSalvatoAlle = null;
  try { localStorage.setItem('{{NOME}}-ultimo', doc.id); } catch (e) { /* si riaprirà il più recente */ }
  notizia('aperto');
  return lavoro;
}

// apriDisegno(id) -> promessa di 'ok', 'illeggibile', 'assente' o 'chiuso'. Prima salva quello aperto. Un disegno che non si legge
// non si apre e resta dov'è: lo si scarica o lo si elimina dall'elenco dei disegni.
async function apriDisegno(id) {
  if (W && W.doc.id === id) return 'ok';
  if (W && (disegnoDaSalvare || disegnoNonSalvato) && !await salvaDisegno()) return 'non-salvato';
  const letto = await magazzinoLeggi(id);
  if (letto.esito === 'ok') { lavoroApri(letto.doc); disegnoSalvatoAlle = letto.doc.modificato; notizia('salvataggio'); }
  return letto.esito;
}

// nuovoDisegno(nome, doc) -> promessa del lavoro aperto. Crea un disegno (o prende quello dato, per esempio letto da un file), lo salva e lo apre.
async function nuovoDisegno(nome, doc = null) {
  if (W && (disegnoDaSalvare || disegnoNonSalvato)) await salvaDisegno();
  const nomi = new Set(INDICE.map(v => v.nome));
  let n = INDICE.length + 1;
  while (!nome && nomi.has('Disegno ' + n)) n++;
  const lavoro = lavoroApri(doc || docNuovo(nome || 'Disegno ' + n));
  await salvaDisegno();
  return lavoro;
}

// Un'altra scheda ha salvato. Se è il disegno aperto qui: senza modifiche in sospeso lo si rilegge; con modifiche si chiede, e nel
// frattempo il salvataggio automatico si ferma, così nessuna delle due versioni viene sovrascritta in silenzio (errore E12).
if (canale) canale.onmessage = async evento => {
  const m = evento.data || {};
  if (m.scheda === SCHEDA) return;
  await aggiornaIndice();
  if (!W || m.id !== W.doc.id) return;
  const rileggi = async () => { const letto = await magazzinoLeggi(m.id); if (letto.esito === 'ok') { const vista = tavVistaModello(W); lavoroApri(letto.doc); Object.assign(W.vista, vista); disegnoSalvatoAlle = letto.doc.modificato; notizia('salvataggio'); } altraScheda = false; togliStriscia(); };
  if (m.tipo === 'eliminato') { altraScheda = true; return striscia('Disegno eliminato in un\'altra scheda.', [{ testo: 'Tienilo', fai: async () => { altraScheda = false; togliStriscia(); await salvaDisegno(); } }, { testo: 'Disegni', fai: () => { location.hash = '#disegni'; } }], info('salvataggio')); }
  if (!disegnoDaSalvare && !disegnoNonSalvato && !W.registro.aperta) return rileggi();
  altraScheda = true;
  clearTimeout(orologioDisegno);
  striscia('Disegno cambiato in un\'altra scheda.', [{ testo: 'Tieni questo', fai: async () => { altraScheda = false; togliStriscia(); await salvaDisegno(); } }, { testo: 'Prendi l\'altro', fai: rileggi }], info('salvataggio'));
};

// Quando la pagina va in secondo piano o si chiude, ciò che aspetta si scrive subito. Vale anche per la vista (pan e zoom), che da sola
// non fa partire un salvataggio: si scrive insieme alla prossima modifica, oppure qui.
let vistaCambiata = false;
alla('vista', () => { vistaCambiata = true; });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && W && (disegnoDaSalvare || vistaCambiata)) { vistaCambiata = false; salvaDisegno(); } });

// ---------- computer, tablet, telefono ----------
// modoDi() -> 'desktop' | 'tablet' | 'telefono'. Conta anche l'altezza, e il tipo di puntatore: un tablet largo resta un tablet (errore E6).
// Su tablet e telefono il disegno si legge; a mano si usano solo i comandi "tocco", le modifiche passano dall'assistente.
// Su un computer con la finestra piccola chi usa l'app può chiedere comunque gli strumenti (55d-disposizione-personalizza.js, "Lettura").
const MODO_LARGO = 1000, MODO_ALTO = 560;   // la finestra più piccola in cui gli strumenti stanno comodi
const soloDito = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
function modoDi() {
  const largo = innerWidth, alto = innerHeight, dito = soloDito();
  if (!dito && (largo >= MODO_LARGO && alto >= MODO_ALTO || dispForzati())) return 'desktop';
  return Math.min(largo, alto) >= 600 ? 'tablet' : 'telefono';
}
function applicaModo() {
  const modo = modoDi();
  document.body.dataset.dito = soloDito() ? 'si' : 'no';
  if (document.body.dataset.modo === modo) return;
  document.body.dataset.modo = modo;
  if (W) { if (modo !== 'desktop' && !W.lettura) W.sessione.termina(); W.lettura = modo !== 'desktop'; }
  notizia('modo', modo);
}
addEventListener('resize', applicaModo);
