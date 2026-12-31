// REGISTRI DELL'INTERFACCIA: i punti in cui un modulo aggiunge qualcosa alla schermata dal proprio file, senza toccare i file degli altri.
// Ognuno è un elenco: chi registra aggiunge una voce, chi disegna la schermata (59-lavoro.js, 56-area.js, 90-avvio.js) li legge.
// Registrare due volte lo stesso id sostituisce la voce di prima: è il modo per rifare un pezzo del nucleo (per esempio il pannello Proprietà).
// Spiegati con esempi in docs/contratti.md, sezione G.

const perOrdine = elenco => Object.values(elenco).sort((a, b) => a.ordine - b.ordine);

// ---------- pannelli ----------
// pannello({ id, titolo, zona, ordine, larghezza, disegna, azioni, aiuto, ascolta, visibile, mostra })
//   zona        il posto di partenza. 'destra': impilato nella colonna dei pannelli (Lucidi, Proprietà);  'laterale': una colonna sua, a destra di tutto (assistente).
//               Poi chi usa l'app lo aggancia dove vuole (55-disposizione.js)
//   disegna     () -> elementi: il contenuto. Viene richiamata a ogni notizia elencata in ascolta
//   azioni      () -> elementi: i pulsanti nella testata del pannello (facoltativa)
//   aiuto       chiave di AIUTO: mette la "i" nella testata (facoltativa)
//   ascolta     ['documento', 'selezione', ...]: le notizie (29-lavoro.js) che lo fanno ridisegnare
//   larghezza   quella di partenza, in pixel (se manca 248 per 'destra', 304 per 'laterale')
//   visibile    () -> true o false, per un pannello che si apre e si chiude da sé (facoltativa); mostra(si) lo apre o lo chiude
//   quando      () -> false se adesso il pannello non serve (la tavola nel Modello, la legenda senza legenda scelta): non occupa spazio finché non torna vero
const PANNELLI = {};
function pannello(def) { PANNELLI[def.id] = { zona: 'destra', ordine: 100, ascolta: ['documento'], larghezza: def.zona === 'laterale' ? 304 : 248, ...def }; if (typeof pannelliCostruisci === 'function' && document.getElementById('bordo-destra')) pannelliCostruisci(def.id); return PANNELLI[def.id]; }

// ---------- menu ----------
// voceMenu({ menu, id, comando, ordine })                      una voce che avvia un comando: titolo e sigla vengono dal registro
// voceMenu({ menu, id, titolo, fai, ordine, attiva, tasti })   una voce con un'azione sua; attiva: () -> false la mostra spenta
// voceMenu({ menu, id, titolo, sotto: () => voci, ordine })     una voce che apre un secondo menu
// voceMenu({ menu, id, titolo, raccoglie: true, ordine })      una voce che apre le voci dello stesso menu registrate con dentro: 'id'
// voceMenu({ menu, id, separatore: true, ordine })             una riga di separazione
// gruppo (facoltativo): nella disposizione a schede, il gruppo di pulsanti in cui la voce finisce; null la lascia solo nel menu
// I menu sono File, Modifica, Vista, Inserisci, Formato, Strumenti, Aiuto: compaiono in barra solo se hanno almeno una voce.
const MENU = ['File', 'Modifica', 'Vista', 'Inserisci', 'Formato', 'Strumenti', 'Aiuto'];
const VOCI_MENU = {};
function voceMenu(def) {
  if (!MENU.includes(def.menu)) throw new Error('voceMenu: menu sconosciuto ' + def.menu);
  const id = def.id || def.comando;
  if (!id) throw new Error('voceMenu: serve un id');
  return VOCI_MENU[def.menu + '/' + id] = { ordine: 100, ...def, id };
}

// ---------- pulsanti in barra alta ----------
// azioneBarra({ id, titolo, icona, comando oppure fai, ordine, attiva, premuto }): un pulsante quadrato accanto ad Annulla e Ripeti
const AZIONI_BARRA = {};
function azioneBarra(def) { return AZIONI_BARRA[def.id] = { ordine: 100, ...def }; }

// ---------- interruttori della barra di stato ----------
// interruttoreStato({ id, titolo, tasto, ordine, predefinito, aiuto, descrizione, icona, opzioni })
//   Il valore sta nelle preferenze (D.imp.stati) e resta fra una sessione e l'altra. Si legge con statoAcceso('orto'),
//   si cambia con statoCambia('orto') o statoCambia('orto', true): parte la notizia 'stato'. tasto: per esempio 'F8'.
//   icona: un nome di ICONE; se manca vale quella con il nome dell'id, e senza nemmeno quella si vede il titolo.
//   opzioni: () -> le voci del menu che si apre con il clic destro (passo, angolo, tipi di aggancio). descrizione può essere una proprietà calcolata (get).
const STATI = {};
function interruttoreStato(def) { STATI[def.id] = Object.defineProperties({ ordine: 100, predefinito: false }, Object.getOwnPropertyDescriptors(def)); if (def.tasto) scorciatoia({ tasti: def.tasto, titolo: def.titolo, fai: () => statoCambia(def.id) }); return STATI[def.id]; }
function statoAcceso(id) { const v = typeof D !== 'undefined' && D && D.imp.stati[id]; return typeof v === 'boolean' ? v : !!(STATI[id] && STATI[id].predefinito); }
function statoCambia(id, valore = !statoAcceso(id)) { D.imp.stati[id] = !!valore; salva(); notizia('stato', id); }

// ---------- clic destro ----------
// voceContesto({ dove, id, comando, ordine, quando })                    una voce che avvia un comando: titolo e sigla dal registro. Se il comando non c'è, la voce non compare
// voceContesto({ dove, id, titolo, fai, ordine, quando, attiva, sotto }) una voce con un'azione sua: fai(dati). tocco: true la mostra anche con la pressione lunga
//   argomenti  (dati) -> argomenti: il comando si esegue in un colpo, invece di partire guidato;  voci  (dati) -> più voci in fila, al posto di fai
//   dove     un luogo, o un elenco di luoghi: 'selezione', 'vuoto', 'lucido', 'pulsante', 'gruppo', 'pannello', 'libreria', 'linguetta', 'tavola', 'finestra'
//            (che cosa portano i dati di ognuno: docs/contratti.md, G8)
//   quando   (dati) -> true se la voce ha senso lì;  attiva(dati) -> false la mostra spenta;  sotto(dati) -> le voci di un secondo menu
//   ordine   ogni cento comincia un gruppo di voci, con una riga di separazione. Il menu lo costruisce contestoApri (58-contesto.js)
const VOCI_CONTESTO = {};
function voceContesto(def) {
  const id = def.id || def.comando;
  if (!id || !def.dove) throw new Error('voceContesto: servono dove e un id');
  for (const dove of [def.dove].flat()) VOCI_CONTESTO[dove + '/' + id] = { ordine: 100, ...def, id, dove };
}

// ---------- scorciatoie da tastiera ----------
// scorciatoia({ tasti: 'Ctrl+Z', comando: 'annulla' })     oppure     scorciatoia({ tasti: 'F8', titolo: 'ORTO', fai: () => ... })
//   tasti: i modificatori nell'ordine Ctrl, Alt, Maiusc, poi il tasto: una lettera, una cifra, F1-F12, Canc, Esc, Invio.
//   Niente segni di punteggiatura: sulla tastiera italiana non stanno dove ci si aspetta (errore E13).
// scorciatoieDi('annulla') -> ['Ctrl+Z']: per suggerimenti e Guida.
const SCORCIATOIE = {};
function scorciatoia(def) { return SCORCIATOIE[def.tasti] = def; }
const scorciatoieDi = nomeComando => Object.values(SCORCIATOIE).filter(s => s.comando === nomeComando).map(s => s.tasti);
// tastiDi(evento) -> 'Ctrl+Maiusc+Z': come si chiama la combinazione premuta
function tastiDi(e) {
  const nomi = { Delete: 'Canc', Escape: 'Esc', Enter: 'Invio', ' ': 'Spazio' };
  const tasto = nomi[e.key] || (e.key.length === 1 ? e.key.toUpperCase() : e.key);
  return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey && e.key.length !== 1 || e.shiftKey && (e.ctrlKey || e.metaKey) ? 'Maiusc+' : '') + tasto;
}

// ---------- schermate ----------
// schermata({ nome, titolo, vista }): una schermata a colonna, raggiunta con #nome (e #nome/chiave). vista(chiave) -> elementi.
// titolo può essere una funzione della chiave. Le schermate del nucleo: '' (area di lavoro), disegni, impostazioni, guida.
const VISTE = {};
function schermata(def) { return VISTE[def.nome] = def; }
// sezioneImpostazioni({ id, ordine, vista }): una sezione in più nella schermata Impostazioni, fra Dati e il piede.
//   vista() -> l'elemento della sezione, di solito fatto con sezione(id, titolo, riassunto, ...). Registrare due volte lo stesso id sostituisce.
const SEZIONI_IMPOSTAZIONI = {};
function sezioneImpostazioni(def) { return SEZIONI_IMPOSTAZIONI[def.id] = { ordine: 100, ...def }; }
const sezioniImpostazioni = () => Object.values(SEZIONI_IMPOSTAZIONI).sort((a, b) => a.ordine - b.ordine);

// ---------- area di disegno ----------
// puntatore(fn, ordine): fn(evento) riceve ciò che il puntatore fa sul disegno; se risponde true l'evento è suo e gli altri non lo vedono.
//   evento = { tipo, schermo: [x,y], mondo: [x,y], punto: [x,y], tasto, maiusc, ctrl, alt, tocco, sotto(), originale }
//   tipo    'giu' | 'muovi' | 'su' | 'clic' (giù e su senza trascinare) | 'doppio' | 'destro' | 'rotella' (con evento.delta) | 'fuori'
//   mondo   il punto nel disegno, così com'è;   punto: lo stesso dopo SNAP, ORTO e agganci (aggiustaPunto)
//   sotto() l'id dell'oggetto sotto il puntatore, o null
//   Il nucleo ascolta con ordine 100 (pan, zoom, clic che seleziona o risponde a una richiesta): chi vuole venire prima usa un ordine più basso.
const PUNTATORI = [];
function puntatore(fn, ordine = 50) { PUNTATORI.push({ fn, ordine }); PUNTATORI.sort((a, b) => a.ordine - b.ordine); }

// aggiustaPunto(fn, ordine): fn(punto, contesto) -> punto corretto. Gli aggiustatori si applicano in fila al punto del mouse.
//   contesto = { da, vista, lavoro, schermo }     da = il punto di partenza della richiesta in corso, o null
//   Per fermare la fila (un aggancio a un estremo vince su ORTO e su SNAP) si risponde { p: [x,y], fermo: true }.
//   Il nucleo registra SNAP alla griglia (ordine 50) e ORTO (ordine 60); gli agganci agli oggetti verranno prima.
const AGGIUSTATORI = [];
function aggiustaPunto(fn, ordine = 50) { AGGIUSTATORI.push({ fn, ordine }); AGGIUSTATORI.sort((a, b) => a.ordine - b.ordine); }
function puntoAggiustato(p, contesto) {
  for (const { fn } of AGGIUSTATORI) { const r = fn(p, contesto); if (r && r.fermo) return r.p; if (ePunto(r)) p = r; }
  return p;
}

// sovrapposizione(fn, ordine): fn(c, aiuti) disegna sopra il disegno a ogni movimento del mouse (riquadri di selezione, segni di aggancio).
//   c = il contesto 2D della tela di sopra, in pixel;  aiuti = { vista, schermo(p), colore(ruolo), cursore, lavoro }
const SOVRAPPOSIZIONI = [];
function sovrapposizione(fn, ordine = 50) { SOVRAPPOSIZIONI.push({ fn, ordine }); SOVRAPPOSIZIONI.sort((a, b) => a.ordine - b.ordine); }

// resaSottofondo({ genere, disegna }): disegna(c, sottofondo, aiuti) rende un sottofondo (22-documento.js) sotto il disegno.
//   Il nucleo rende il genere 'immagine' quando l'allegato è un'immagine già caricata; 'disegno' e 'pdf' li registra il modulo dei riferimenti.
const RESE_SOTTOFONDO = {};
function resaSottofondo(def) { return RESE_SOTTOFONDO[def.genere] = def; }
