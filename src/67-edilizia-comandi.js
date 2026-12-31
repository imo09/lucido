// COMANDI DELL'EDILIZIA E DELLA LIBRERIA: muro, porta, finestra, aprimuro, vani, etichettavani, inserisci, libreria, blocco.
// Non toccano la pagina: si provano con node (prove/libreria.test.mjs). La geometria sta in 37-edilizia.js, i blocchi pronti in 37-libreria.js.

gruppoComandi({ id: 'edilizia', titolo: 'Edilizia', ordine: 15, tavolozza: true });

// ciò che il comando guidato ricorda fra una volta e l'altra, finché l'app resta aperta
const EDIL_ULTIMI = { spessore: 0.3, filo: 'asse', porta: 0.8, finestra: 1.2, vano: 0.9, blocco: '' };
// edilLucido(doc, 'MURI') -> l'id del lucido consigliato, se c'è e non è bloccato; altrimenti undefined, cioè il lucido corrente
const edilLucido = (doc, nome) => { const l = nome && docLucido(doc, nome); return l && !l.bloccato ? l.id : undefined; };
const edilSuLucido = (doc, scelto, consigliato) => { const id = scelto || edilLucido(doc, consigliato); return id ? { lucido: id } : {}; };

// ---------- MURO ----------
comando({
  nome: 'muro', sigla: 'MU', alias: ['WALL'], titolo: 'Muro', gruppo: 'edilizia', icona: 'muro', ordine: 10,
  parametri: {
    punti: { tipo: 'punti', min: 2, descrizione: 'I punti in fila: fra ognuno e il successivo nasce un tratto di muro' },
    spessore: { tipo: 'distanza', predefinito: 0.3, descrizione: 'Lo spessore: 0.30 per un muro perimetrale, 0.10 per un tramezzo' },
    filo: { tipo: 'scelta', valori: ['asse', 'sinistra', 'destra'], predefinito: 'asse', descrizione: 'asse: i punti stanno in mezzeria; sinistra o destra: i punti stanno su quella faccia del muro, guardando dal primo punto al secondo' },
    chiudi: { tipo: 'booleano', facoltativo: true, descrizione: 'Aggiunge il tratto che dall\'ultimo punto torna al primo' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, MURI oppure MURI-TRAMEZZI fino a 0.15 di spessore' }
  },
  aiuto: {
    breve: 'Disegna muri con uno spessore, un tratto di seguito all\'altro. Agli angoli e negli incontri a T i muri si uniscono da soli.',
    passi: ['Se serve, scegli prima Spessore, Filo, Perimetrale (0,30) o Tramezzo (0,10).', 'Indica il primo punto, poi i successivi: a ogni punto nasce un tratto di muro.', 'Invio, Spazio o il tasto destro per finire.'],
    opzioni: 'Spessore: la misura del muro. Filo: Asse, Sinistra o Destra, cioè dove passano i punti che indichi. Perimetrale e Tramezzo: gli spessori più usati. Chiudi: torna al primo punto. Indietro: toglie l\'ultimo tratto.',
    esempio: 'MU 0;0 5;0 @0;4 Invio',
    attenzione: 'Un muro che arriva sul fianco di un altro si unisce a T se il suo punto finale cade sull\'asse o sulla faccia dell\'altro. Due muri fanno angolo pulito quando finiscono nello stesso punto.'
  },
  esegui(ctx, { punti, spessore, filo, chiudi, lucido }) {
    const giro = chiudi && punti.length > 2 ? [...punti, punti[0]] : punti, creati = [], dove = edilSuLucido(ctx.doc, lucido, spessore <= 0.15 ? 'MURI-TRAMEZZI' : 'MURI');
    let lunga = 0;
    for (let i = 0; i + 1 < giro.length; i++) if (!pUguali(giro[i], giro[i + 1])) { creati.push(ctx.t.aggiungi({ tipo: 'muro', da: giro[i], a: giro[i + 1], spessore, filo, ...dove })); lunga += pDist(giro[i], giro[i + 1]); }
    if (!creati.length) throw erroreUtente('I punti coincidono: nessun muro da disegnare');
    return { creati, messaggio: conta(creati.length, 'muro', 'muri') + ' da ' + misura(spessore) + ' m, ' + misura(lunga) + ' m in tutto' };
  },
  *guida(ctx) {
    let primo;
    for (;;) {
      const r = yield chiedi.punto('Primo punto (spessore ' + misura(EDIL_ULTIMI.spessore) + ', filo ' + EDIL_ULTIMI.filo + ')', { opzioni: ['Spessore', 'Filo', 'Perimetrale', 'Tramezzo'] });
      if (r.opzione === 'Spessore') EDIL_ULTIMI.spessore = yield chiedi.distanza('Spessore del muro', { predefinito: EDIL_ULTIMI.spessore });
      else if (r.opzione === 'Filo') EDIL_ULTIMI.filo = (yield chiedi.opzione('Filo', ['Asse', 'Sinistra', 'Destra'], { predefinito: 'Asse' })).toLowerCase();
      else if (r.opzione === 'Perimetrale') EDIL_ULTIMI.spessore = 0.3;
      else if (r.opzione === 'Tramezzo') EDIL_ULTIMI.spessore = 0.1;
      else { primo = r; break; }
    }
    const { spessore, filo } = EDIL_ULTIMI, fatti = [];
    let da = primo;
    for (;;) {
      const r = yield chiedi.punto('Punto successivo', { da, facoltativo: true, opzioni: fatti.length >= 2 ? ['Chiudi', 'Indietro'] : fatti.length ? ['Indietro'] : [],
        anteprima: p => pUguali(p, da) ? [] : [{ tipo: 'muro', da, a: p, spessore, filo }] });
      if (r === null) return;
      if (r.opzione === 'Chiudi') { ctx.esegui({ punti: [da, primo], spessore, filo }, { zitto: true }); return; }
      if (r.opzione === 'Indietro') { const ultimo = fatti.pop(); ctx.t.tornaA(ultimo.segno); da = ultimo.da; continue; }
      const segno = ctx.t.ops.length;
      if (ctx.esegui({ punti: [da, r], spessore, filo }, { zitto: true })) { fatti.push({ segno, da }); da = r; }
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
  else if (punto) { const s = edilLungo(m, punto)[0]; s0 = modo === 'centro' ? s - larghezza / 2 : modo === 'fine' ? s - larghezza : s; }
  else throw erroreUtente('Serve la posizione: un punto sul muro, oppure la distanza dall\'inizio del muro', 'argomento');
  if (Math.abs(s0) < EDIL_TOLL) s0 = 0;
  if (s0 < 0 || s0 + larghezza > m.L + EDIL_TOLL) throw erroreUtente('Il vano di ' + misura(larghezza) + ' m non sta in quel punto del muro, che è lungo ' + misura(m.L) + ' m');
  if (m.vani.some(v => v.s1 > s0 + EDIL_TOLL && v.s0 < s0 + larghezza - EDIL_TOLL)) throw erroreUtente('In quel punto del muro c\'è già un\'apertura');
  return { m, s0 };
}
const EDIL_POSTO = {
  muro: { tipo: 'oggetto', facoltativo: true, descrizione: 'Il muro che ospita il vano; se manca, il muro più vicino al punto' },
  distanza: { tipo: 'numero', min: 0, facoltativo: true, descrizione: 'In alternativa al punto: quanto dista il vano dall\'inizio del muro (il suo punto "da"), in metri' }
};

comando({
  nome: 'porta', sigla: 'PO', alias: ['DOOR'], titolo: 'Porta', gruppo: 'edilizia', icona: 'porta', ordine: 20,
  parametri: {
    ...EDIL_POSTO,
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Dove sta il cardine: viene portato sul muro' },
    larghezza: { tipo: 'distanza', predefinito: 0.8, descrizione: 'La luce della porta: di solito 0.70, 0.80 o 0.90' },
    mano: { tipo: 'scelta', valori: ['sx', 'dx'], predefinito: 'sx', descrizione: 'sx: dal cardine il vano prosegue nella direzione del muro (da "da" verso "a"); dx: nella direzione opposta' },
    verso: { tipo: 'numero', predefinito: 1, descrizione: '1: apre a sinistra del muro, guardando da "da" verso "a"; -1: a destra' },
    lato: { tipo: 'punto', facoltativo: true, descrizione: 'In alternativa a verso: un punto dalla parte in cui la porta apre, per esempio dentro la stanza' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Mette una porta in un muro: apre il vano e disegna anta e arco di apertura.',
    passi: ['Fai clic sul muro nel punto in cui va il cardine.', 'Fai clic dalla parte in cui la porta deve aprire: il clic sceglie anche la mano, cioè da che parte del cardine sta il vano.'],
    opzioni: 'Larghezza: la luce della porta, per esempio 0,70, 0,80 o 0,90.',
    esempio: 'PO L 0,90 Invio, poi un clic sul muro e uno dalla parte in cui apre',
    attenzione: 'La porta resta legata al suo muro: se il muro si sposta lo segue, se il muro viene cancellato resta tratteggiata e va rimessa a posto.'
  },
  esegui(ctx, { muro, punto, distanza, larghezza, mano, verso, lato, lucido }) {
    const { m, s0 } = edilPosto(ctx.doc, { muro, punto, distanza }, larghezza, distanza === undefined && mano === 'dx' ? 'fine' : 'inizio');
    const pos = edilPunto(m, mano === 'dx' ? s0 + larghezza : s0, m.c), apre = lato ? (edilLungo(m, lato)[1] >= m.c ? 1 : -1) : verso < 0 ? -1 : 1;
    const id = ctx.t.aggiungi({ tipo: 'porta', pos, larghezza, angolo: m.ang, mano, verso: apre, muro: m.id, ...edilSuLucido(ctx.doc, lucido, 'APERTURE') });
    return { creati: [id], muro: m.id, messaggio: 'Porta da ' + misura(larghezza) + ' m nel muro ' + m.id + ', a ' + misura(s0) + ' m dal suo inizio' };
  },
  *guida(ctx) {
    const scelto = yield* edilChiediMuro(ctx, 'Muro, nel punto del cardine', 'porta', 'Larghezza della porta');
    const { m, s, punto: cardine } = scelto, larghezza = EDIL_ULTIMI.porta;
    const dati = p => { const [lungo, fuori] = edilLungo(m, p); return { mano: lungo >= s ? 'sx' : 'dx', verso: fuori >= m.c ? 1 : -1 }; };
    const lato = yield chiedi.punto('Da che parte apre', { anteprima: p => [{ tipo: 'porta', pos: cardine, larghezza, angolo: m.ang, muro: m.id, ...dati(p) }] });
    ctx.esegui({ muro: m.id, punto: cardine, larghezza, ...dati(lato) });
  }
});

// edilChiediMuro: chiede un muro con un clic (che dà anche il punto), con l'opzione Larghezza; riprova finché non è un muro
function* edilChiediMuro(ctx, messaggio, cosa, domanda) {
  for (;;) {
    const r = yield chiedi.oggetto(messaggio + ' (larghezza ' + misura(EDIL_ULTIMI[cosa]) + ')', { opzioni: ['Larghezza'] });
    if (r.opzione === 'Larghezza') { EDIL_ULTIMI[cosa] = yield chiedi.distanza(domanda, { predefinito: EDIL_ULTIMI[cosa] }); continue; }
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
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Mette una finestra in un muro: apre il vano e disegna il serramento.',
    passi: ['Fai clic sul muro nel punto in cui va il centro della finestra.'],
    opzioni: 'Larghezza: la larghezza della finestra.',
    esempio: 'FIN L 1,40 Invio, poi un clic sul muro',
    attenzione: 'La finestra prende lo spessore del muro e lo segue quando il muro si sposta.'
  },
  esegui(ctx, { muro, punto, distanza, larghezza, lucido }) {
    const { m, s0 } = edilPosto(ctx.doc, { muro, punto, distanza }, larghezza, 'centro');
    const id = ctx.t.aggiungi({ tipo: 'finestra', pos: edilPunto(m, s0, m.c), larghezza, angolo: m.ang, spessore: m.t, muro: m.id, ...edilSuLucido(ctx.doc, lucido, 'APERTURE') });
    return { creati: [id], muro: m.id, messaggio: 'Finestra da ' + misura(larghezza) + ' m nel muro ' + m.id + ', a ' + misura(s0) + ' m dal suo inizio' };
  },
  *guida(ctx) {
    const scelto = yield* edilChiediMuro(ctx, 'Muro, nel centro della finestra', 'finestra', 'Larghezza della finestra');
    ctx.esegui({ muro: scelto.id, punto: scelto.punto, larghezza: EDIL_ULTIMI.finestra });
  }
});

comando({
  nome: 'aprimuro', sigla: 'AM', alias: ['VANO'], titolo: 'Apri muro', gruppo: 'edilizia', icona: 'aprimuro', ordine: 40,
  parametri: {
    ...EDIL_POSTO,
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il centro del vano: viene portato sul muro' },
    larghezza: { tipo: 'distanza', predefinito: 0.9, descrizione: 'La larghezza del vano' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Apre un vano in un muro, senza serramento: un passaggio, un arco, una nicchia passante.',
    passi: ['Fai clic sul muro nel punto in cui va il centro del vano.'],
    opzioni: 'Larghezza: la larghezza del vano.',
    esempio: 'AM L 1,20 Invio, poi un clic sul muro',
    attenzione: 'Il vano è un oggetto: si seleziona dalle due linee sottili sulle facce del muro e si toglie con Cancella, che richiude il muro.'
  },
  esegui(ctx, { muro, punto, distanza, larghezza, lucido }) {
    const { m, s0 } = edilPosto(ctx.doc, { muro, punto, distanza }, larghezza, 'centro');
    const id = ctx.t.aggiungi({ tipo: 'porta', anta: 'nessuna', pos: edilPunto(m, s0, m.c), larghezza, angolo: m.ang, mano: 'sx', verso: 1, muro: m.id, ...edilSuLucido(ctx.doc, lucido, 'APERTURE') });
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
    attenzione: 'Il nome di un vano è il testo scritto al suo interno; senza testo si chiama Vano 1, Vano 2. La superficie è netta: va da faccia a faccia dei muri. Un tramezzo che non chiude e un pilastro in mezzo al vano non vengono tolti dalla superficie.'
  },
  esegui(ctx, { punto }) {
    const tutti = edilVani(ctx.doc), vani = (punto ? tutti.filter(v => poligonoContiene(v.contorno, punto)) : tutti).map(v => ({ nome: v.nome, area: arrotonda(v.area), perimetro: arrotonda(v.perimetro),
      rettangolare: v.rettangolare, dimensioni: v.dimensioni, centro: v.centro, contorno: v.contorno, muri: v.muri, pareti: v.pareti, aperture: v.aperture }));
    if (!vani.length) return { vani, messaggio: punto ? 'Quel punto non sta in un vano chiuso' : 'Nessun vano chiuso dai muri' };
    return { vani, totale: arrotonda(vani.reduce((s, v) => s + v.area, 0)), messaggio: conta(vani.length, 'vano', 'vani') + '. ' + vani.map(edilVanoTesto).join('; ') };
  }
});

comando({
  nome: 'etichettavani', sigla: 'EV', titolo: 'Etichetta i vani', gruppo: 'edilizia', ordine: 60,
  parametri: {
    vano: { tipo: 'testo', facoltativo: true, descrizione: 'Il nome di un vano solo, come lo dà il comando vani; se manca, tutti' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'Con vano: il nuovo nome da dargli, per esempio Camera 2' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido dei testi; se manca, TESTI' }
  },
  aiuto: {
    breve: 'Scrive dentro ogni vano il suo nome e la superficie netta. Con un nome nuovo, rinomina un vano.',
    passi: ['Scrivi EV e Invio per etichettare tutti i vani.', 'Oppure scrivi il nome di un vano e, dopo, il nome nuovo da dargli.'],
    esempio: 'EV Invio Invio',
    attenzione: 'La superficie scritta è un testo: se poi sposti i muri non cambia da sola. Cancellala e ripeti il comando. Le scritte sono in millimetri di carta: 2 il nome, 1,60 la superficie, a ogni scala.'
  },
  esegui(ctx, { vano, nome, lucido }) {
    if (nome && !vano) throw erroreUtente('Per dare un nome serve dire a quale vano', 'argomento');
    const vani = vano ? [edilVanoDi(ctx.doc, vano)] : edilVani(ctx.doc), dove = edilSuLucido(ctx.doc, lucido, 'TESTI'), creati = [], cambiati = [];
    if (!vani.length) throw erroreUtente('Nessun vano chiuso dai muri');
    // altezze in millimetri di carta: 2 per il nome, 1,6 per la superficie. I due testi hanno lo stesso punto e si scostano con "riga"
    const scrivi = (v, testo, mm, riga) => creati.push(ctx.t.aggiungi({ tipo: 'testo', pos: v.centro, testo, altezza: edilTondo(mm * ctx.doc.scala / 1000), altezzaCarta: mm, riga, all: 'centro', ...dove }));
    for (const v of vani) {
      if (v.etichetta && nome && nome.trim() !== v.nome) { ctx.t.cambia(v.etichetta, { testo: nome.trim() }); cambiati.push(v.etichetta); }
      if (!v.etichetta) scrivi(v, (nome || v.nome).trim(), 2, -0.3);
      if (!v.superficieScritta) scrivi(v, misura(v.area) + ' m²', 1.6, 1.375);
    }
    if (!creati.length && !cambiati.length) throw erroreUtente('I vani hanno già nome e superficie', 'vuoto');
    return { creati, cambiati, messaggio: nome ? 'Il vano ' + vano + ' ora si chiama ' + nome.trim() : conta(vani.length, 'vano etichettato', 'vani etichettati') };
  },
  *guida(ctx) {
    const vano = yield chiedi.testo('Nome del vano (Invio per tutti)', { facoltativo: true });
    if (!vano) return void ctx.esegui({});
    const nome = yield chiedi.testo('Nuovo nome (Invio per lasciarlo com\'è)', { facoltativo: true });
    ctx.esegui({ vano, ...(nome ? { nome } : {}) });
  }
});

// ---------- INSERISCI: un blocco della libreria o del disegno ----------
// libPosa(doc, punto, { angolo, muro, zoom }) -> { pos, angolo }: dove va il blocco. Un blocco da parete vicino a un muro ci si appoggia.
function libPosa(doc, punto, { angolo = 0, muro = false, zoom = 60 } = {}) {
  const preso = muro ? edilAggancioMuro(doc, punto, Math.min(1, Math.max(0.3, 30 / zoom))) : null;
  return preso ? { pos: preso.pos, angolo: aNorma(preso.angolo + angolo), muro: preso.muro } : { pos: punto, angolo: aNorma(angolo), muro: null };
}
// libInVano(doc, blocco, nomeVano, parete) -> { pos, angolo }: al centro del vano, oppure a metà di una sua parete per i blocchi da parete
function libInVano(doc, blocco, nomeVano, parete) {
  const v = edilVanoDi(doc, nomeVano);
  if (!blocco.muro && !parete) return { pos: v.centro, angolo: 0 };
  const candidate = v.pareti.filter(p => !parete || p.lato === parete);
  if (!candidate.length) throw erroreUtente('Il vano ' + v.nome + ' non ha una parete a ' + parete);
  const libere = candidate.filter(p => !p.aperture.length), scelta = (parete || !libere.length ? candidate : libere).reduce((a, b) => b.lunghezza > a.lunghezza ? b : a);
  return { pos: pMedio(scelta.da, scelta.a), angolo: pAngolo(scelta.da, scelta.a) };
}
comando({
  nome: 'inserisci', sigla: 'I', alias: ['INSERT'], titolo: 'Inserisci blocco', gruppo: 'blocchi', icona: 'blocco', ordine: 10,
  parametri: {
    blocco: { tipo: 'testo', descrizione: 'Il nome del blocco, della libreria o del disegno, per esempio LETTO-MATRIMONIALE. L\'elenco lo dà il comando libreria' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il punto d\'inserimento. Per i blocchi da parete è il punto di contatto con il muro' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'La rotazione. Un blocco da parete a 0 gradi ha il muro sotto di sé, lungo l\'asse X' },
    scala: { tipo: 'distanza', predefinito: 1, descrizione: 'Il fattore di scala: 1 lascia le misure reali' },
    specchio: { tipo: 'booleano', predefinito: false, descrizione: 'true ribalta il blocco da destra a sinistra' },
    aggancia: { tipo: 'booleano', predefinito: false, descrizione: 'true porta un blocco da parete sulla faccia del muro più vicino al punto e lo ruota di conseguenza' },
    vano: { tipo: 'testo', facoltativo: true, descrizione: 'In alternativa al punto: il nome di un vano. Il blocco va al centro, oppure contro una parete se è un blocco da parete' },
    parete: { tipo: 'scelta', valori: ['nord', 'est', 'sud', 'ovest'], facoltativo: true, descrizione: 'Con vano: contro quale parete appoggiarlo' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, quello consigliato dal blocco (ARREDI, IMPIANTI, VERDE, ...), creato se non c\'è' }
  },
  aiuto: {
    breve: 'Inserisce nel disegno un blocco della libreria (sanitari, cucina, arredi, impianti, verde, strade, spazi esterni, simboli) o un blocco salvato nel disegno.',
    passi: ['Scrivi il nome del blocco, oppure sceglilo dal pannello Libreria.', 'Indica il punto d\'inserimento: un blocco da parete vicino a un muro ci si appoggia e si gira da solo.'],
    opzioni: 'Ruota: gira il blocco di 90 gradi. Specchia: lo ribalta da destra a sinistra. Angolo: una rotazione qualsiasi. Fattore: un fattore di scala, 1 lascia le misure reali. Libero o Muro: spegne o accende l\'appoggio al muro.',
    esempio: 'I LETTO-MATRIMONIALE 2;3 Invio',
    attenzione: 'Il dettaglio del blocco segue la scala del disegno (comando SD): più è lontana e più il blocco è semplice, fino a diventare un segno o a sparire. I simboli degli impianti hanno una misura fissa sulla carta.'
  },
  esegui(ctx, { blocco, punto, angolo, scala, specchio, aggancia, vano, parete, lucido }) {
    const b = libTrova(ctx.doc, blocco);
    if (!b) throw erroreUtente('Il blocco ' + blocco + ' non c\'è, oppure il nome ne indica più di uno. L\'elenco lo dà il comando LIBRERIA', 'argomento');
    if (!punto && !vano) throw erroreUtente('Serve il punto d\'inserimento, oppure il nome di un vano', 'argomento');
    const posto = punto ? libPosa(ctx.doc, punto, { angolo, muro: aggancia && !!b.muro, zoom: 60 }) : libInVano(ctx.doc, b, vano, parete);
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
      const posa = p => libPosa(ctx.doc, p, { angolo, muro, zoom: ctx.vista.zoom });
      const r = yield chiedi.punto('Punto d\'inserimento di ' + b.nome, { opzioni: ['Ruota', 'Specchia', 'Angolo', 'Fattore', ...(b.muro ? [muro ? 'Libero' : 'Muro'] : [])],
        anteprima: p => { const posto = posa(p); return [{ tipo: 'inserimento', blocco: b.nome, pos: posto.pos, angolo: posto.angolo, scala, specchio }]; } });
      if (r.opzione === 'Ruota') angolo = aNorma(angolo + 90);
      else if (r.opzione === 'Specchia') specchio = !specchio;
      else if (r.opzione === 'Angolo') angolo = yield chiedi.angolo('Angolo di rotazione', { predefinito: angolo });
      else if (r.opzione === 'Fattore') scala = yield chiedi.distanza('Fattore di scala', { predefinito: scala });
      else if (r.opzione === 'Libero') muro = false;
      else if (r.opzione === 'Muro') muro = true;
      else { const posto = posa(r); return void ctx.esegui({ blocco: b.nome, punto: posto.pos, angolo: posto.angolo, scala, specchio }); }
    }
  }
});

// ---------- LIBRERIA: l'elenco dei blocchi, leggibile da una macchina ----------
comando({
  nome: 'libreria', sigla: 'LIB', alias: ['LIBRARY'], titolo: 'Libreria', gruppo: 'blocchi', ordine: 20, tavolozza: 'altri', solaLettura: true, subito: true,
  parametri: {
    categoria: { tipo: 'scelta', valori: LIB_CATEGORIE.map(c => c[0]), facoltativo: true, descrizione: 'Solo una categoria: ' + LIB_CATEGORIE.map(c => c[0] + ' (' + c[1].toLowerCase() + ')').join(', ') },
    cerca: { tipo: 'testo', facoltativo: true, descrizione: 'Solo i blocchi che hanno queste parole nel nome o nel titolo' }
  },
  aiuto: {
    breve: 'Elenca i blocchi che si possono inserire: quelli della libreria, per categoria, e quelli salvati nel disegno. Di ognuno dà nome, titolo, misure, lucido consigliato e se si appoggia a una parete.',
    passi: ['Scrivi LIB e Invio: il riassunto compare nella storia dei comandi.', 'Per sfogliare i blocchi con le miniature usa il pannello Libreria, a destra.'],
    esempio: 'LIB Invio',
    attenzione: 'I nomi dell\'elenco sono quelli da dare al comando Inserisci.'
  },
  esegui(ctx, { categoria, cerca }) {
    const blocchi = libElenco(ctx.doc, { categoria, cerca }), categorie = LIB_CATEGORIE.map(([id, titolo]) => ({ id, titolo, blocchi: blocchi.filter(b => b.categoria === id).length })).filter(c => c.blocchi);
    return { blocchi, categorie, livello: libLivello(ctx.doc.scala), messaggio: conta(blocchi.length, 'blocco', 'blocchi') + (categorie.length ? ': ' + categorie.map(c => c.titolo + ' ' + c.blocchi).join(', ') : '') };
  }
});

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
