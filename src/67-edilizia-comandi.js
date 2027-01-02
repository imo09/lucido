// COMANDI DELL'EDILIZIA E DELLA LIBRERIA: muro, porta, finestra, aprimuro (portafinestra e pilastro in 67-edilizia-pilastri.js), vani, etichettavani, inserisci, libreria, blocco.
// Non toccano la pagina: si provano con node (prove/libreria.test.mjs). La geometria sta in 37-edilizia.js, i blocchi pronti in 37-libreria.js.

gruppoComandi({ id: 'edilizia', titolo: 'Edilizia', ordine: 15, tavolozza: true });

// ciò che il comando guidato ricorda fra una volta e l'altra, finché l'app resta aperta
const EDIL_ULTIMI = { spessore: 0.3, tipologia: '', filo: 'asse', anta: 'battente', porta: 0.8, portafinestra: 1.2, antaVetrata: 'doppia', finestra: 1.2, vano: 0.9, blocco: '', tipi: {} };   // tipi: { porta: 'P01' }, le tipologie in uso
// edilLucido(doc, 'MURI') -> l'id del lucido consigliato, se c'è e non è bloccato; altrimenti undefined, cioè il lucido corrente
const edilLucido = (doc, nome) => { const l = nome && docLucido(doc, nome); return l && !l.bloccato ? l.id : undefined; };
const edilSuLucido = (doc, scelto, consigliato) => { const id = scelto || edilLucido(doc, consigliato); return id ? { lucido: id } : {}; };

// un dato di muri, porte e finestre: in pianta non cambia nulla, e Scala non lo moltiplica (docs/modello-dati.md)
const EDIL_ALTEZZA = { tipo: 'distanza', facoltativo: true, descrizione: 'Un dato: in pianta non si vede' };

const EDIL_TIPOLOGIA = { tipo: 'testo', facoltativo: true, descrizione: 'Il codice di una del disegno (P01): le misure sono le sue' };

// ---------- MURO ----------
function edilMuroCurvo(ctx, { punti, spessore, filo, chiudi, passa, altezza, lucido }) {
  if (punti.length !== 2 || chiudi) throw erroreUtente('Un muro curvo ha due punti: il primo, l\'ultimo, e "passa" per uno in mezzo', 'argomento');
  const [da, a] = punti, arco = pUguali(da, a) ? 0 : edilArcoPer(da, a, passa);
  if (pUguali(da, a) || pUguali(da, passa) || pUguali(a, passa)) throw erroreUtente('I tre punti di un muro curvo devono essere diversi');
  const o = { tipo: 'muro', da, a, spessore, filo, ...(arco ? { arco } : {}), ...(altezza ? { altezza } : {}), ...edilSuLucido(ctx.doc, lucido, spessore <= 0.15 ? 'MURI-TRAMEZZI' : 'MURI') }, m = edilMuro(o);
  if (m.curva && Math.min(edilRaggioA(m, m.lo), edilRaggioA(m, m.hi)) < 0.01) throw erroreUtente('La curva è troppo stretta per un muro di ' + misura(spessore) + ' m');
  return { creati: [ctx.t.aggiungi(o)], messaggio: m.curva ? 'Muro curvo da ' + misura(spessore) + ' m, raggio ' + misura(m.curva.r) + ' m, ' + misura(m.L) + ' m in tutto' : 'I tre punti sono in fila: muro dritto da ' + misura(spessore) + ' m, ' + misura(m.L) + ' m in tutto' };
}
comando({
  nome: 'muro', sigla: 'MU', alias: ['WALL'], titolo: 'Muro', gruppo: 'edilizia', icona: 'muro', ordine: 10,
  parametri: {
    punti: { tipo: 'punti', min: 2, descrizione: 'I punti in fila: fra ognuno e il successivo nasce un tratto di muro' },
    spessore: { tipo: 'distanza', predefinito: 0.3, descrizione: 'Lo spessore: 0.30 per un muro perimetrale, 0.10 per un tramezzo' },
    filo: { tipo: 'scelta', valori: ['asse', 'sinistra', 'destra'], predefinito: 'asse', descrizione: 'asse: i punti stanno in mezzeria; sinistra o destra: i punti stanno su quella faccia del muro, guardando dal primo punto al secondo' },
    chiudi: { tipo: 'booleano', facoltativo: true, descrizione: 'Aggiunge il tratto che dall\'ultimo punto torna al primo' },
    passa: { tipo: 'punto', facoltativo: true, descrizione: 'Con due punti: il muro è un arco che passa di qui' },
    tipologia: { tipo: 'testo', facoltativo: true, descrizione: 'Di quali strati è fatto: una stratigrafia della libreria (nome) o del disegno (codice, M01). Lo spessore è il suo' },
    altezza: EDIL_ALTEZZA,
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, MURI oppure MURI-TRAMEZZI fino a 0.15 di spessore' }
  },
  aiuto: {
    breve: 'Disegna muri con uno spessore, un tratto di seguito all\'altro. Agli angoli e negli incontri a T i muri si uniscono da soli.',
    passi: ['Se serve, scegli prima Spessore, Filo, Perimetrale (0,30) o Tramezzo (0,10).', 'Indica il primo punto, poi i successivi: a ogni punto nasce un tratto di muro.', 'Invio, Spazio o il tasto destro per finire.'],
    opzioni: 'Arco: il tratto successivo è curvo; indichi un punto per cui passa, poi dove finisce. Spessore: la misura del muro. Filo: Asse, Sinistra o Destra, cioè dove passano i punti che indichi. Perimetrale e Tramezzo: gli spessori più usati. Strati: una tipologia, che dà anche lo spessore; il primo strato sta a sinistra di chi disegna. Chiudi: torna al primo punto. Indietro: toglie l\'ultimo tratto.',
    esempio: 'MU 0;0 5;0 @0;4 Invio',
    attenzione: 'Un muro che arriva sul fianco di un altro si unisce a T se il suo punto finale cade sull\'asse o sulla faccia dell\'altro. Due muri fanno angolo pulito quando finiscono nello stesso punto. Porte, finestre e vani funzionano anche nei muri curvi.'
  },
  esegui(ctx, { punti, spessore, filo, chiudi, passa, tipologia, altezza, lucido }) {
    const tipo = tipologia ? tplMetti(ctx, tipologia) : null;
    if (tipo) { tplPerMuri(tipo); spessore = tplSpessore(tipo); if (passa) throw erroreUtente('Gli strati per ora si disegnano solo nei muri dritti', 'argomento'); }
    if (passa) return edilMuroCurvo(ctx, { punti, spessore, filo, chiudi, passa, altezza, lucido });
    const giro = chiudi && punti.length > 2 ? [...punti, punti[0]] : punti, creati = [], dove = edilSuLucido(ctx.doc, lucido, spessore <= 0.15 ? 'MURI-TRAMEZZI' : 'MURI');
    // il primo strato è l'esterno: in un giro chiuso va fuori, altrimenti sta a sinistra di chi va dal primo punto al secondo
    const strati = tipo ? { tipologia: tipo.id, ...(chiudi && giro.length > 3 && disAreaGiro(disGiro(punti, null, true)) > 0 ? { rovescio: true } : {}) } : {};
    let lunga = 0;
    for (let i = 0; i + 1 < giro.length; i++) if (!pUguali(giro[i], giro[i + 1])) { creati.push(ctx.t.aggiungi({ tipo: 'muro', da: giro[i], a: giro[i + 1], spessore, filo, ...strati, ...(altezza ? { altezza } : {}), ...dove })); lunga += pDist(giro[i], giro[i + 1]); }
    if (!creati.length) throw erroreUtente('I punti coincidono: nessun muro da disegnare');
    return { creati, messaggio: conta(creati.length, 'muro', 'muri') + ' da ' + misura(spessore) + ' m, ' + misura(lunga) + ' m in tutto' + (tipo ? ', tipologia ' + tipo.codice : '') };
  },
  *guida(ctx) {
    let primo;
    for (;;) {
      const r = yield chiedi.punto('Primo punto (' + (EDIL_ULTIMI.tipologia ? 'tipologia ' + EDIL_ULTIMI.tipologia + ', ' : '') + 'spessore ' + misura(EDIL_ULTIMI.spessore) + ', filo ' + EDIL_ULTIMI.filo + ')', { opzioni: ['Spessore', 'Filo', 'Perimetrale', 'Tramezzo', 'Strati'] });
      if (r.opzione && r.opzione !== 'Filo' && r.opzione !== 'Strati') EDIL_ULTIMI.tipologia = '';
      if (r.opzione === 'Strati') { const nome = yield chiedi.testo('Tipologia: un codice del disegno o un nome della libreria'); tplScegli(ctx.doc, nome); }
      else if (r.opzione === 'Spessore') EDIL_ULTIMI.spessore = yield chiedi.distanza('Spessore del muro', { predefinito: EDIL_ULTIMI.spessore });
      else if (r.opzione === 'Filo') EDIL_ULTIMI.filo = (yield chiedi.opzione('Filo', ['Asse', 'Sinistra', 'Destra'], { predefinito: 'Asse' })).toLowerCase();
      else if (r.opzione === 'Perimetrale') EDIL_ULTIMI.spessore = 0.3;
      else if (r.opzione === 'Tramezzo') EDIL_ULTIMI.spessore = 0.1;
      else { primo = r; break; }
    }
    const { spessore, filo, tipologia } = EDIL_ULTIMI, fatti = [], strati = tipologia ? { tipologia } : {};
    let da = primo;
    for (;;) {
      const r = yield chiedi.punto('Punto successivo', { da, facoltativo: true, opzioni: [...(tipologia ? [] : ['Arco']), ...(fatti.length >= 2 ? ['Chiudi', 'Indietro'] : fatti.length ? ['Indietro'] : [])],
        anteprima: p => pUguali(p, da) ? [] : [{ tipo: 'muro', da, a: p, spessore, filo }] });
      if (r === null) return;
      if (r.opzione === 'Chiudi') { ctx.esegui({ punti: [da, primo], spessore, filo, ...strati }, { zitto: true }); return; }
      if (r.opzione === 'Indietro') { const ultimo = fatti.pop(); ctx.t.tornaA(ultimo.segno); da = ultimo.da; continue; }
      const segno = ctx.t.ops.length;
      if (r.opzione === 'Arco') {
        const passa = yield chiedi.punto('Un punto dell\'arco', { da }), fine = yield chiedi.punto('Fine dell\'arco', { da: passa, anteprima: p => (pUguali(p, da) || pUguali(p, passa) ? [] : [{ tipo: 'muro', da, a: p, spessore, filo, arco: edilArcoPer(da, p, passa) || undefined }]) });
        if (ctx.esegui({ punti: [da, fine], passa, spessore, filo }, { zitto: true })) { fatti.push({ segno, da }); da = fine; }
        continue;
      }
      if (ctx.esegui({ punti: [da, r], spessore, filo, ...strati }, { zitto: true })) { fatti.push({ segno, da }); da = r; }
    }
  }
});

// ---------- PORTA, FINESTRA, APRIMURO: un vano in un muro ----------
// edilPosto(doc, argomenti, larghezza, modo) -> { m, s0 }: il muro e dove comincia il vano lungo il muro.
//   modo 'inizio': il punto è l'inizio del vano; 'fine': la fine; 'centro': il mezzo
function edilPosto(doc, { muro, punto, distanza }, larghezza, modo) {
  const quadro = edilQuadro(doc);
  let m = muro ? quadro.perId.get(muro) : null;
  if (muro && !m) throw erroreUtente('L\'oggetto ' + muro + ' non è un muro', 'argomento');
  if (!m) {
    if (!punto) throw erroreUtente('Serve il muro, oppure un punto vicino a un muro', 'argomento');
    m = edilMuroVicino(doc, punto, 0.5);
    if (!m) throw erroreUtente('Nessun muro vicino a quel punto');
  }
  let s0;
  if (distanza !== undefined) s0 = distanza;
  else if (punto) { const s = edilLungo(m, punto)[0]; s0 = modo === 'centro' ? s - edilLuce(m, larghezza) / 2 : modo === 'fine' ? s - edilLuce(m, larghezza) : s; }
  else throw erroreUtente('Serve la posizione: un punto sul muro, oppure la distanza dall\'inizio del muro', 'argomento');
  if (Math.abs(s0) < EDIL_TOLL) s0 = 0;
  const luce = edilLuce(m, larghezza);
  if (s0 < 0 || s0 + luce > m.L + EDIL_TOLL) throw erroreUtente('Il vano di ' + misura(larghezza) + ' m non sta in quel punto del muro, che è lungo ' + misura(m.L) + ' m');
  if (m.vani.some(v => v.s1 > s0 + EDIL_TOLL && v.s0 < s0 + luce - EDIL_TOLL)) throw erroreUtente('In quel punto del muro c\'è già un\'apertura');
  return { m, s0, s1: s0 + luce };
}
const EDIL_POSTO = {
  muro: { tipo: 'oggetto', facoltativo: true, descrizione: 'Il muro del vano; se manca, il più vicino al punto' },
  distanza: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Al posto del punto: quanto dista il bordo più vicino dell\'apertura dal primo punto del muro ("da")' }
};
// edilMettiPorta(ctx, argomenti) -> l'esito: una porta o una portafinestra nel suo muro
function edilMettiPorta(ctx, { muro, punto, distanza, larghezza, anta, vetrata, altezza, tipologia, mano, verso, lato, lucido }) {
  const sua = tipologia ? tplPerVano(ctx.doc, tipologia, 'porta') : null;
  if (sua) ({ larghezza, anta = 'battente', vetrata, altezza = altezza } = sua.campi);
  const { m, s0, s1 } = edilPosto(ctx.doc, { muro, punto, distanza }, larghezza, distanza !== undefined ? 'inizio' : anta === 'doppia' ? 'centro' : mano === 'dx' ? 'fine' : 'inizio');
  if (anta === 'scomparsa') {   // l'anta aperta sta dentro il muro: lì ci deve essere muro pieno
    const [x0, x1] = mano === 'dx' ? [s1, 2 * s1 - s0] : [2 * s0 - s1, s0];
    if (x0 < -EDIL_TOLL || x1 > m.L + EDIL_TOLL || m.vani.some(v => v.s1 > x0 + EDIL_TOLL && v.s0 < x1 - EDIL_TOLL)) throw erroreUtente('Per una porta a scomparsa di ' + misura(larghezza) + ' m servono altrettanti metri di muro pieno accanto al vano, dalla parte in cui rientra');
  }
  const apre = lato ? (edilLungo(m, lato)[1] >= m.c ? 1 : -1) : verso < 0 ? -1 : 1;
  const o = { tipo: 'porta', pos: edilPunto(m, mano === 'dx' ? s1 : s0, m.c), larghezza, angolo: edilAngoloVano(m, s0, s1), mano, verso: apre, ...(anta === 'battente' ? {} : { anta }), ...(vetrata ? { vetrata: true } : {}), ...(altezza ? { altezza } : {}), ...(sua ? { tipologia: sua.id } : {}), muro: m.id, ...edilSuLucido(ctx.doc, lucido, 'APERTURE') };
  return { creati: [ctx.t.aggiungi(o)], muro: m.id, messaggio: (sua ? sua.codice + ' ' : '') + edilNome(o) + ' da ' + misura(larghezza) + ' m nel muro ' + m.id + ', a ' + misura(s0) + ' m dal suo inizio' };
}
// edilGuidaPorta(ctx, { cosa, domanda, ante, ricorda, vetrata }): il muro con un clic, poi da che parte apre. Il primo clic vuol dire una cosa diversa per ogni anta.
const edilMaiuscola = s => s[0].toUpperCase() + s.slice(1);
const EDIL_CLIC = { battente: 'Muro, nel punto del cardine', doppia: 'Muro, nel centro del vano', scorrevole: 'Muro, dal lato in cui l\'anta scorre via', scomparsa: 'Muro, dal lato in cui l\'anta rientra' };
function* edilGuidaPorta(ctx, { cosa, domanda, ante, ricorda, vetrata }) {
  const nomi = ante.map(edilMaiuscola), scelto = yield* edilChiediMuro(ctx, () => { const t = edilTipo(ctx.doc, cosa); return EDIL_CLIC[t ? t.campi.anta || 'battente' : EDIL_ULTIMI[ricorda]]; }, cosa, domanda, { Anta: function* () { EDIL_ULTIMI[ricorda] = (yield chiedi.opzione('Come si apre', nomi, { predefinito: edilMaiuscola(EDIL_ULTIMI[ricorda]) })).toLowerCase(); edilSenzaTipo(cosa); } });
  const sua = edilTipo(ctx.doc, cosa), { m, s, punto } = scelto, { anta, larghezza } = sua ? { anta: 'battente', ...sua.campi } : { anta: EDIL_ULTIMI[ricorda], larghezza: EDIL_ULTIMI[cosa] };
  if (sua) vetrata = sua.campi.vetrata;
  const dati = p => { const [lungo, fuori] = edilLungo(m, p); return { anta, ...(vetrata ? { vetrata } : {}), mano: anta === 'doppia' || lungo >= s ? 'sx' : 'dx', verso: fuori >= m.c ? 1 : -1 }; };
  const prova = p => { const d = dati(p), luce = edilLuce(m, larghezza), s0 = anta === 'doppia' ? s - luce / 2 : d.mano === 'dx' ? s - luce : s; return [{ tipo: 'porta', pos: edilPunto(m, d.mano === 'dx' ? s0 + luce : s0, m.c), larghezza, angolo: edilAngoloVano(m, s0, s0 + luce), muro: m.id, ...d }]; };
  const lato = yield chiedi.punto(anta === 'scomparsa' ? 'Da che parte sta il vano' : 'Da che parte apre', { anteprima: prova });
  const { vetrata: _, ...resto } = dati(lato);
  ctx.esegui({ muro: m.id, punto, larghezza, ...(sua ? { tipologia: sua.codice } : {}), ...resto });
}

comando({
  nome: 'porta', sigla: 'PO', alias: ['DOOR'], titolo: 'Porta', gruppo: 'edilizia', icona: 'porta', ordine: 20,
  parametri: {
    ...EDIL_POSTO,
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il cardine: viene portato sul muro. Con anta doppia, il centro del vano; con scorrevole e scomparsa, lo stipite oltre il quale scorre l\'anta' },
    larghezza: { tipo: 'distanza', predefinito: 0.8, descrizione: 'La luce della porta: di solito 0.70, 0.80 o 0.90' },
    anta: { tipo: 'scelta', valori: EDIL_ANTE.filter(a => a !== 'nessuna'), predefinito: 'battente', descrizione: 'doppia: due ante a battente; scorrevole: lungo la faccia del muro; scomparsa: rientra nel muro' },
    altezza: EDIL_ALTEZZA, tipologia: EDIL_TIPOLOGIA,
    mano: { tipo: 'scelta', valori: ['sx', 'dx'], predefinito: 'sx', descrizione: 'sx: dal cardine il vano prosegue da "da" verso "a" del muro; dx: al contrario' },
    verso: { tipo: 'numero', predefinito: 1, descrizione: '1: apre a sinistra del muro, guardando da "da" verso "a"; -1: a destra' },
    lato: { tipo: 'punto', facoltativo: true, descrizione: 'Al posto di verso: un punto dalla parte in cui apre, per esempio nella stanza' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Mette una porta in un muro: apre il vano e disegna l\'anta.',
    passi: ['Se serve, scegli prima Larghezza e Anta.', 'Fai clic sul muro nel punto in cui va il cardine; il centro del vano per due ante, il lato in cui l\'anta scorre via per una scorrevole.', 'Fai clic dalla parte in cui la porta deve aprire: il clic sceglie anche la mano, cioè da che parte del cardine sta il vano.'],
    opzioni: 'Larghezza: la luce della porta, per esempio 0,70, 0,80 o 0,90. Anta: Battente, Doppia, Scorrevole lungo la parete, Scomparsa dentro il muro. Tipologia, se il disegno ne ha: P01.',
    esempio: 'PO L 0,90 Invio, poi un clic sul muro e uno dalla parte in cui apre',
    attenzione: 'La porta resta legata al suo muro: se il muro si sposta lo segue, se il muro viene cancellato resta tratteggiata e va rimessa a posto.'
  },
  esegui: (ctx, argomenti) => edilMettiPorta(ctx, argomenti),
  *guida(ctx) { yield* edilGuidaPorta(ctx, { cosa: 'porta', domanda: 'Larghezza della porta', ante: EDIL_ANTE.filter(a => a !== 'nessuna'), ricorda: 'anta' }); }
});

// edilTipo(doc, 'porta') -> la tipologia in uso nei comandi guidati, se questo disegno ce l'ha; una misura scelta a mano la lascia
const edilTipo = (doc, cosa) => { const c = EDIL_ULTIMI.tipi[cosa]; return c ? tplTutte(doc).find(t => t.di === cosa && t.codice === c) : undefined; };
const edilSenzaTipo = cosa => { delete EDIL_ULTIMI.tipi[cosa]; };
// edilChiediMuro: chiede un muro con un clic (che dà anche il punto), con l'opzione Larghezza e quelle in più; riprova finché non è un muro
function* edilChiediMuro(ctx, messaggio, cosa, domanda, altre = {}) {
  for (;;) {
    const sua = edilTipo(ctx.doc, cosa), ceNe = tplTutte(ctx.doc).some(t => t.di === cosa);
    const r = yield chiedi.oggetto((typeof messaggio === 'function' ? messaggio() : messaggio) + ' (' + (sua ? 'tipologia ' + sua.codice + ', ' : '') + 'larghezza ' + misura(sua ? sua.campi.larghezza : EDIL_ULTIMI[cosa]) + ')', { opzioni: ['Larghezza', ...Object.keys(altre), ...(ceNe ? ['Tipologia'] : [])] });
    if (r.opzione === 'Tipologia') { const nome = yield chiedi.testo('Tipologia: ' + tplTutte(ctx.doc).filter(t => t.di === cosa).map(t => t.codice).join(', ')); EDIL_ULTIMI.tipi[cosa] = tplPerVano(ctx.doc, nome, cosa).codice; continue; }
    if (altre[r.opzione]) { yield* altre[r.opzione](); continue; }
    if (r.opzione === 'Larghezza') { EDIL_ULTIMI[cosa] = yield chiedi.distanza(domanda, { predefinito: EDIL_ULTIMI[cosa] }); edilSenzaTipo(cosa); continue; }
    const o = docOggetto(ctx.doc, r.id);
    if (!o || o.tipo !== 'muro') { ctx.di('Quello non è un muro: fai clic su un muro'); continue; }
    // il punto del clic viene portato sulla mezzeria del muro, al centimetro
    const m = edilQuadro(ctx.doc).perId.get(r.id), punto = r.punto || (yield chiedi.punto('Punto sul muro')), s = Math.round(Math.max(0, Math.min(m.L, edilLungo(m, punto)[0])) * 100) / 100;
    return { id: r.id, m, s, punto: edilPunto(m, s, m.c) };
  }
}

comando({
  nome: 'finestra', sigla: 'FIN', alias: ['WINDOW'], titolo: 'Finestra', gruppo: 'edilizia', icona: 'finestra', ordine: 30,
  parametri: {
    ...EDIL_POSTO,
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il centro della finestra: viene portato sul muro' },
    larghezza: { tipo: 'distanza', predefinito: 1.2, descrizione: 'La larghezza della finestra' },
    altezza: EDIL_ALTEZZA,
    davanzale: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'Quanto sta sopra il pavimento, in metri. Un dato, come l\'altezza' }, tipologia: EDIL_TIPOLOGIA,
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Mette una finestra in un muro: apre il vano e disegna il serramento.',
    passi: ['Fai clic sul muro nel punto in cui va il centro della finestra.'],
    opzioni: 'Larghezza: la larghezza della finestra. Tipologia, se il disegno ne ha: F01.',
    esempio: 'FIN L 1,40 Invio, poi un clic sul muro',
    attenzione: 'La finestra prende lo spessore del muro e lo segue quando il muro si sposta.'
  },
  esegui(ctx, { muro, punto, distanza, larghezza, altezza, davanzale, tipologia, lucido }) {
    const sua = tipologia ? tplPerVano(ctx.doc, tipologia, 'finestra') : null;
    if (sua) ({ larghezza, altezza = altezza, davanzale = davanzale } = sua.campi);
    const { m, s0, s1 } = edilPosto(ctx.doc, { muro, punto, distanza }, larghezza, 'centro');
    const id = ctx.t.aggiungi({ tipo: 'finestra', pos: edilPunto(m, s0, m.c), larghezza, angolo: edilAngoloVano(m, s0, s1), spessore: m.t, ...(altezza ? { altezza } : {}), ...(davanzale === undefined ? {} : { davanzale }), ...(sua ? { tipologia: sua.id } : {}), muro: m.id, ...edilSuLucido(ctx.doc, lucido, 'APERTURE') });
    return { creati: [id], muro: m.id, messaggio: (sua ? sua.codice + ' ' : '') + 'Finestra da ' + misura(larghezza) + ' m nel muro ' + m.id + ', a ' + misura(s0) + ' m dal suo inizio' };
  },
  *guida(ctx) {
    const scelto = yield* edilChiediMuro(ctx, 'Muro, nel centro della finestra', 'finestra', 'Larghezza della finestra');
    const sua = edilTipo(ctx.doc, 'finestra');
    ctx.esegui({ muro: scelto.id, punto: scelto.punto, larghezza: sua ? sua.campi.larghezza : EDIL_ULTIMI.finestra, ...(sua ? { tipologia: sua.codice } : {}) });
  }
});

comando({
  nome: 'aprimuro', sigla: 'AM', alias: ['VANO'], titolo: 'Apri muro', gruppo: 'edilizia', icona: 'aprimuro', ordine: 40,
  parametri: {
    ...EDIL_POSTO,
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il centro del vano: viene portato sul muro' },
    larghezza: { tipo: 'distanza', predefinito: 0.9, descrizione: 'La larghezza del vano' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'Un dato; se manca arriva al soffitto' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Apre un vano in un muro, senza serramento: un passaggio, un arco, una nicchia passante.',
    passi: ['Fai clic sul muro nel punto in cui va il centro del vano.'],
    opzioni: 'Larghezza: la larghezza del vano.',
    esempio: 'AM L 1,20 Invio, poi un clic sul muro',
    attenzione: 'Il vano è un oggetto: si seleziona dalle due linee sottili sulle facce del muro e si toglie con Cancella, che richiude il muro.'
  },
  esegui(ctx, { muro, punto, distanza, larghezza, altezza, lucido }) {
    const { m, s0, s1 } = edilPosto(ctx.doc, { muro, punto, distanza }, larghezza, 'centro');
    const id = ctx.t.aggiungi({ tipo: 'porta', anta: 'nessuna', pos: edilPunto(m, s0, m.c), larghezza, ...(altezza ? { altezza } : {}), angolo: edilAngoloVano(m, s0, s1), mano: 'sx', verso: 1, muro: m.id, ...edilSuLucido(ctx.doc, lucido, 'APERTURE') });
    return { creati: [id], muro: m.id, messaggio: 'Vano da ' + misura(larghezza) + ' m nel muro ' + m.id + ', a ' + misura(s0) + ' m dal suo inizio' };
  },
  *guida(ctx) {
    const scelto = yield* edilChiediMuro(ctx, 'Muro, nel centro del vano', 'vano', 'Larghezza del vano');
    ctx.esegui({ muro: scelto.id, punto: scelto.punto, larghezza: EDIL_ULTIMI.vano });
  }
});

// ---------- VANI: sola lettura ----------
comando({
  nome: 'vani', sigla: 'VA', alias: ['STANZE', 'ROOMS'], titolo: 'Vani', gruppo: 'interroga', icona: 'vani', ordine: 40, solaLettura: true, subito: true,
  parametri: { punto: { tipo: 'punto', facoltativo: true, descrizione: 'Solo il vano che contiene questo punto' } },
  aiuto: {
    breve: 'Riconosce i vani chiusi dai muri e ne dà nome, superficie netta, perimetro e dimensioni. Per ogni vano dà anche contorno, centro e pareti con il loro lato (nord, est, sud, ovest).',
    passi: ['Scrivi VA e Invio: l\'elenco dei vani compare nella storia dei comandi.'],
    esempio: 'VA Invio',
    attenzione: 'Il nome di un vano è il testo scritto al suo interno; senza testo si chiama Vano 1, Vano 2. La superficie è netta: va da faccia a faccia dei muri, tolti i pilastri. Un tramezzo che non chiude non viene tolto dalla superficie.'
  },
  esegui(ctx, { punto }) {
    const tutti = edilVani(ctx.doc), vani = (punto ? tutti.filter(v => poligonoContiene(v.contorno, punto)) : tutti).map(v => ({ nome: v.nome, area: arrotonda(v.area), perimetro: arrotonda(v.perimetro),
      rettangolare: v.rettangolare, dimensioni: v.dimensioni, centro: v.centro, contorno: v.contorno, muri: v.muri, pilastri: v.pilastri, pareti: v.pareti, aperture: v.aperture }));
    if (!vani.length) return { vani, messaggio: punto ? 'Quel punto non sta in un vano chiuso' : 'Nessun vano chiuso dai muri' };
    return { vani, totale: arrotonda(vani.reduce((s, v) => s + v.area, 0)), messaggio: conta(vani.length, 'vano', 'vani') + '. ' + vani.map(edilVanoTesto).join('; ') };
  }
});

comando({
  nome: 'etichettavani', sigla: 'EV', titolo: 'Etichetta i vani', gruppo: 'edilizia', ordine: 60,
  parametri: {
    vano: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome di un vano solo. Senza una scritta dentro si chiama Vano 1, Vano 2, dall\'alto in basso e da sinistra a destra; se mancano vano e punto, tutti' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'In alternativa a vano: un punto qualsiasi dentro il vano' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Con vano o con punto: il nome da dargli, per esempio Camera 2' },
    qui: { tipo: 'booleano', predefinito: false, descrizione: 'Con punto: la scritta va in quel punto, non al centro del vano' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, TESTI' }
  },
  aiuto: {
    breve: 'Scrive dentro ogni vano il suo nome e la superficie netta. Con un nome nuovo, rinomina un vano.',
    passi: ['Scrivi EV e Invio per etichettare tutti i vani.', 'Oppure scrivi il nome di un vano e, dopo, il nome nuovo da dargli.'],
    esempio: 'EV Invio Invio',
    attenzione: 'Nome e superficie sono un oggetto solo, il vano: la superficie si aggiorna quando i muri cambiano, e il nome si cambia anche da Proprietà. Una scritta che c\'era già lascia il posto al vano, con lo stesso nome. Altezze in millimetri di carta: 2 il nome, 1,60 la superficie, a ogni scala.'
  },
  esegui(ctx, { vano, punto, nome, qui, lucido }) {
    if (nome && !vano && !punto) throw erroreUtente('Per dare un nome serve dire a quale vano: il suo nome di adesso, oppure un punto al suo interno', 'argomento');
    const vani = vano ? [edilVanoDi(ctx.doc, vano)] : edilVani(ctx.doc).filter(v => !punto || poligonoContiene(v.contorno, punto)), dove = edilSuLucido(ctx.doc, lucido, 'TESTI'), creati = [], cambiati = [];
    if (!vani.length) throw erroreUtente(punto ? 'Il punto ' + coppia(punto) + ' non sta in un vano chiuso dai muri' : 'Nessun vano chiuso dai muri');
    // un vano che ha già il suo oggetto si rinomina; gli altri lo ricevono, e prende il posto delle scritte che c'erano, con il loro nome
    for (const v of vani) {
      if (v.vano) { if (nome && nome.trim() !== v.nome) { ctx.t.cambia(v.vano, { nome: nome.trim() }); cambiati.push(v.vano); } continue; }
      const scritte = ctx.doc.oggetti.filter(o => o.tipo === 'testo' && (o.id === v.etichetta || (/m²\s*$/.test(o.testo) && poligonoContiene(v.contorno, o.pos))) && lucidoUsabile(ctx.doc, o)), prima = scritte.find(o => o.id === v.etichetta);
      for (const o of scritte) ctx.t.togli(o.id);
      creati.push(ctx.t.aggiungi({ tipo: 'vano', pos: qui && punto ? punto : prima ? prima.pos : v.centro, nome: (nome || v.nome).trim(), altezza: edilTondo(2 * ctx.doc.scala / 1000), altezzaCarta: 2, ...dove }));
    }
    if (!creati.length && !cambiati.length) throw erroreUtente('I vani hanno già nome e superficie', 'vuoto');
    return { creati, cambiati, messaggio: nome ? 'Il vano ' + (vano || vani[0].nome) + ' ora si chiama ' + nome.trim() : conta(vani.length, 'vano etichettato', 'vani etichettati') };
  },
  *guida(ctx) {
    const vano = yield chiedi.testo('Nome del vano (Invio per tutti)', { facoltativo: true });
    if (!vano) return void ctx.esegui({});
    const nome = yield chiedi.testo('Nuovo nome (Invio per lasciarlo com\'è)', { facoltativo: true });
    ctx.esegui({ vano, ...(nome ? { nome } : {}) });
  }
});

// ---------- INSERISCI: un blocco della libreria o del disegno ----------
// libPosa(doc, blocco, punto, { angolo, scala, muro, entro }) -> { pos, angolo }: dove va il blocco. Con muro: true si appoggia al muro più vicino, entro
// quella distanza, e negli angoli si ferma a filo.
function libPosa(doc, b, punto, { angolo = 0, scala = 1, muro = false, entro = EDIL_VICINO } = {}) {
  const preso = muro ? edilAggancioMuro(doc, punto, entro, edilSporge([{ b, pos: [0, 0], angolo, scala }], [0, 0], 0)) : null;
  return preso ? { pos: preso.pos, angolo: aNorma(preso.angolo + angolo), muro: preso.muro } : { pos: punto, angolo: aNorma(angolo), muro: null };
}
// libInVano(doc, blocco, nomeVano, parete) -> { pos, angolo }: al centro del vano, oppure a metà di una sua parete per i blocchi da parete
function libInVano(doc, blocco, nomeVano, parete) {
  const v = edilVanoDi(doc, nomeVano);
  if (!blocco.muro && !parete) return { pos: v.centro, angolo: 0 };
  const candidate = v.pareti.filter(p => !parete || p.lato === parete);
  if (!candidate.length) throw erroreUtente('Il vano ' + v.nome + ' non ha una parete a ' + parete);
  const libere = candidate.filter(p => !p.aperture.length), scelta = (parete || !libere.length ? candidate : libere).reduce((a, b) => b.lunghezza > a.lunghezza ? b : a);
  return { pos: scelta.medio || pMedio(scelta.da, scelta.a), angolo: scelta.curva ? scelta.angolo : pAngolo(scelta.da, scelta.a) };
}
comando({
  nome: 'inserisci', sigla: 'I', alias: ['INSERT'], titolo: 'Inserisci blocco', gruppo: 'blocchi', icona: 'blocco', ordine: 10,
  parametri: {
    blocco: { tipo: 'testo', descrizione: 'Il nome del blocco, della libreria o del disegno, per esempio LETTO-MATRIMONIALE. L\'elenco lo dà il comando libreria' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto d\'inserimento. Per i blocchi da parete è il punto di contatto con il muro' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'La rotazione. Un blocco da parete a 0 gradi ha il muro a sud, a 90 a est, a 180 a nord, a 270 a ovest. Con aggancia o vano si aggiunge a quella del muro' },
    scala: { tipo: 'distanza', predefinito: 1, descrizione: 'Il fattore di scala: 1 lascia le misure reali' },
    specchio: { tipo: 'booleano', predefinito: false, descrizione: 'true ribalta il blocco da destra a sinistra' },
    aggancia: { tipo: 'booleano', predefinito: false, descrizione: 'true porta un blocco da parete sulla faccia del muro più vicino, entro 0,50 m dal punto, e lo ruota di conseguenza' },
    vano: { tipo: 'testo', facoltativo: true, descrizione: 'In alternativa al punto: il nome di un vano. Il blocco va al centro, oppure contro una parete se è un blocco da parete' },
    parete: { tipo: 'scelta', valori: ['nord', 'est', 'sud', 'ovest'], facoltativo: true, descrizione: 'Con vano: contro quale parete appoggiarlo' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, quello consigliato dal blocco (ARREDI, IMPIANTI, VERDE, ...), creato se non c\'è' }
  },
  aiuto: {
    breve: 'Inserisce nel disegno un blocco della libreria (sanitari, cucina, arredi, impianti, verde, strade, spazi esterni, simboli) o un blocco salvato nel disegno.',
    passi: ['Scrivi il nome del blocco, oppure sceglilo dal pannello Libreria.', 'Indica il punto d\'inserimento: un blocco da parete, come un wc o un armadio, sta già contro il muro più vicino al cursore, girato nel verso giusto: basta un clic.'],
    opzioni: 'Ruota: gira il blocco di 90 gradi. Specchia: lo ribalta da destra a sinistra. Angolo: una rotazione qualsiasi. Fattore: un fattore di scala, 1 lascia le misure reali. Libero o Muro: stacca il blocco dal muro o ce lo riattacca. Negli angoli il blocco si ferma a filo. Letti, divani, scrivanie e i pezzi di fuori, come le panchine, si appoggiano solo entro 0,50 m da un muro; lo stesso vale per un punto scritto come coordinate.',
    esempio: 'I LETTO-MATRIMONIALE 2;3 Invio',
    attenzione: 'Il dettaglio del blocco segue la scala del disegno (comando SD): più è lontana e più il blocco è semplice, fino a diventare un segno o a sparire. I simboli degli impianti hanno una misura fissa sulla carta.'
  },
  esegui(ctx, { blocco, punto, angolo, scala, specchio, aggancia, vano, parete, lucido }) {
    const b = libTrova(ctx.doc, blocco);
    if (!b) throw erroreUtente('Il blocco ' + blocco + ' non c\'è, oppure il nome ne indica più di uno. L\'elenco lo dà il comando LIBRERIA', 'argomento');
    if (!punto && !vano) throw erroreUtente('Serve il punto d\'inserimento, oppure il nome di un vano', 'argomento');
    const posto = punto ? libPosa(ctx.doc, b, punto, { angolo, scala, muro: aggancia && !!b.muro }) : libInVano(ctx.doc, b, vano, parete);
    if (punto && aggancia && b.muro && !posto.muro) throw erroreUtente('Nessun muro entro ' + misura(EDIL_VICINO) + ' m da ' + coppia(punto) + ': avvicina il punto alla faccia del muro, oppure togli aggancia', 'argomento');
    if (!punto) posto.angolo = aNorma(posto.angolo + angolo);
    libMetti(ctx, b);
    const id = ctx.t.aggiungi({ tipo: 'inserimento', blocco: b.nome, pos: posto.pos, angolo: posto.angolo, scala, ...(specchio ? { specchio: true } : {}), ...libSulLucido(ctx, lucido, b.lucido) });
    EDIL_ULTIMI.blocco = b.nome;
    return { creati: [id], blocco: b.nome, posizione: posto.pos, angolo: posto.angolo, messaggio: (b.titolo || b.nome) + ' in ' + coppia(posto.pos) + (vano ? ', nel vano ' + vano : '') + (libScelta(b, ctx.doc.scala).livello ? '' : '. In scala 1:' + ctx.doc.scala + ' non si disegna') };
  },
  *guida(ctx) {
    const nome = yield chiedi.testo('Nome del blocco', { predefinito: EDIL_ULTIMI.blocco || undefined });
    const b = libTrova(ctx.doc, nome);
    if (!b) throw erroreUtente('Il blocco ' + nome + ' non c\'è, oppure il nome ne indica più di uno. L\'elenco lo dà il comando LIBRERIA');
    let angolo = 0, specchio = false, scala = 1, muro = !!b.muro;
    for (;;) {
      // un punto scritto vale com'è, salvo che sia già vicino a un muro
      const posa = (p, entro = edilEntro(b)) => libPosa(ctx.doc, b, p, { angolo, scala, muro, entro });
      const r = yield chiedi.punto('Punto d\'inserimento di ' + b.nome, { opzioni: ['Ruota', 'Specchia', 'Angolo', 'Fattore', ...(b.muro ? [muro ? 'Libero' : 'Muro'] : [])],
        anteprima: p => { const posto = posa(p); return [{ tipo: 'inserimento', blocco: b.nome, pos: posto.pos, angolo: posto.angolo, scala, specchio }]; } });
      if (r.opzione === 'Ruota') angolo = aNorma(angolo + 90);
      else if (r.opzione === 'Specchia') specchio = !specchio;
      else if (r.opzione === 'Angolo') angolo = yield chiedi.angolo('Angolo di rotazione', { predefinito: angolo });
      else if (r.opzione === 'Fattore') scala = yield chiedi.distanza('Fattore di scala', { predefinito: scala });
      else if (r.opzione === 'Libero') muro = false;
      else if (r.opzione === 'Muro') muro = true;
      else { const posto = posa(r, ctx.esatto ? EDIL_VICINO : undefined); return void ctx.esegui({ blocco: b.nome, punto: posto.pos, angolo: posto.angolo, scala, specchio }); }
    }
  }
});

// Il comando LIBRERIA, con i filtri, sta in 67-libreria-consulta.js.

// ---------- BLOCCO: salva la selezione come blocco del disegno ----------
comando({
  nome: 'blocco', sigla: 'B', alias: ['BLOCK'], titolo: 'Crea blocco', gruppo: 'blocchi', ordine: 30,
  parametri: {
    nome: { tipo: 'testo', descrizione: 'Il nome del nuovo blocco' },
    oggetti: { tipo: 'oggetti', descrizione: 'Gli oggetti che formano il blocco', invito: 'Seleziona gli oggetti del blocco' },
    base: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto d\'inserimento del blocco; se manca, l\'angolo in basso a sinistra degli oggetti' },
    sostituisci: { tipo: 'booleano', predefinito: true, descrizione: 'true: al posto degli oggetti resta un inserimento del blocco; false: gli oggetti restano come sono' },
    descrizione: { tipo: 'testo', facoltativo: true, descrizione: 'Due parole su che cos\'è' }
  },
  aiuto: {
    breve: 'Salva gli oggetti selezionati come blocco nella libreria del disegno: da lì si inserisce quante volte serve.',
    passi: ['Scrivi il nome del blocco.', 'Seleziona gli oggetti, poi Invio. Se sono già selezionati il comando li usa.', 'Indica il punto base: è il punto con cui il blocco verrà inserito.'],
    esempio: 'B CUCINA-TIPO Invio, poi seleziona gli oggetti, Invio, e un clic sul punto base',
    attenzione: 'Il blocco sta nel disegno, nella categoria "Del disegno" del pannello Libreria. Al posto degli oggetti resta un inserimento del blocco. Porte e finestre messe in un blocco perdono il legame con il loro muro.'
  },
  esegui(ctx, { nome, oggetti, base, sostituisci, descrizione }) {
    const pulito = nome.trim(), doc = ctx.doc;
    if (libBlocco(libChiave(pulito)) || libBlocco(pulito)) throw erroreUtente('Il nome ' + pulito + ' è di un blocco della libreria: scegline un altro');
    if (doc.blocchi[pulito]) throw erroreUtente('Esiste già un blocco ' + pulito);
    const scelti = oggetti.map(id => docOggetto(doc, id));
    if (scelti.some(o => o.tipo === 'inserimento' && o.blocco === pulito)) throw erroreUtente('Un blocco non può contenere se stesso');
    const rq = scelti.reduce((r, o) => rqUnisci(r, oggettoIngombro(doc, o)), rqVuoto()), punto = base || (rqEVuoto(rq) ? [0, 0] : [rq.x1, rq.y1]);
    const dentro = scelti.map(({ id, ...resto }) => EDIL_APERTURE.includes(resto.tipo) ? { ...resto, muro: null } : resto);
    ctx.t.blocco.aggiungi({ nome: pulito, base: punto, oggetti: copia(dentro), titolo: pulito, categoria: 'disegno', ...(rqEVuoto(rq) ? {} : { misure: [edilTondo(rq.x2 - rq.x1), edilTondo(rq.y2 - rq.y1)] }),
      descrizione: descrizione || 'Blocco del disegno, ' + conta(scelti.length, 'oggetto', 'oggetti') + (rqEVuoto(rq) ? '' : ', ' + misura(rq.x2 - rq.x1) + ' x ' + misura(rq.y2 - rq.y1) + ' m') });
    const esito = { blocco: pulito, base: punto, messaggio: 'Blocco ' + pulito + ' creato con ' + conta(scelti.length, 'oggetto', 'oggetti') };
    if (!sostituisci) return esito;
    for (const id of oggetti) ctx.t.togli(id);
    return { ...esito, tolti: oggetti, creati: [ctx.t.aggiungi({ tipo: 'inserimento', blocco: pulito, pos: punto, lucido: doc.corrente })] };
  },
  *guida(ctx) {
    const nome = yield chiedi.testo('Nome del nuovo blocco');
    const oggetti = ctx.selezione.quanti() ? ctx.selezione.elenco() : yield chiedi.selezione('Seleziona gli oggetti del blocco');
    const base = yield chiedi.punto('Punto base', { facoltativo: true });
    ctx.esegui({ nome, oggetti, ...(base ? { base } : {}) });
  }
});
