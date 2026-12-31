// LAVORO: un disegno aperto, con tutto ciò che gli serve per essere usato. Nucleo, senza pagina: è ciò che le prove
// costruiscono per provare comandi, transazioni e proposte senza browser, e ciò che la pagina tiene in W (55-stato.js).
//   lavoro.doc          il documento
//   lavoro.registro     transazioni, annulla, ripeti, proposta in attesa (23-transazioni.js)
//   lavoro.selezione    gli oggetti scelti (24-selezione.js)
//   lavoro.vista        la parte di disegno che si vede (28-vista.js)
//   lavoro.sessione     il comando guidato in corso e la storia della riga di comando (25-comandi.js)
//   lavoro.lettura      true su tablet e telefono: a mano solo i comandi "tocco", le modifiche passano dall'assistente
//   lavoro.tavola       l'id della tavola mostrata, o null per il Modello; finestra: quella in cui si è entrati; scelta: quella scelta sul foglio (35-tavole.js)
function lavoroNuovo(doc, { lettura = false } = {}) {
  const lavoro = { doc, lettura, tavola: null, finestra: null, scelta: null, registro: registroNuovo(doc), selezione: selezioneNuova(), vista: Object.assign(vistaNuova(), doc.vista || {}) };
  lavoro.sessione = sessioneNuova(lavoro);
  // dopo un annulla la selezione non può tenere oggetti che non ci sono più
  lavoro.registro.ascolta(e => { if (e.tipo !== 'proposta') lavoro.selezione.pulisci(doc); });
  return lavoro;
}

// ---------- notizie fra i pezzi dell'app ----------
// Chi cambia qualcosa lo dice con notizia('nome'); chi deve ridisegnarsi ascolta con alla('nome', fn). Nessuno chiama un altro per nome.
//   'documento'    il disegno è cambiato (un passo, un annulla, un ripeti, un'operazione di un comando in corso)
//   'selezione'    è cambiata la selezione            'vista'      pan, zoom, misure dell'area
//   'comando'      riga di comando: richiesta, storia  'proposta'   aperta, cambiata, accettata o rifiutata
//   'lucidi'       cambia ciò che i pannelli mostrano dei lucidi (arriva insieme a 'documento' quando serve)
//   'stato'        un interruttore della barra di stato  'salvataggio'  esito o attesa del salvataggio
//   'puntatore'    il mouse si è mosso nel disegno (argomento: il punto)   'aperto'   è stato aperto un altro disegno   'modo'   desktop, tablet, telefono
const ASCOLTI = {};
function alla(nome, fn) { (ASCOLTI[nome] || (ASCOLTI[nome] = [])).push(fn); return () => ASCOLTI[nome].splice(ASCOLTI[nome].indexOf(fn), 1); }
function notizia(nome, dato) { for (const fn of [...(ASCOLTI[nome] || [])]) fn(dato); }
