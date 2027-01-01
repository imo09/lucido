// REVISIONE: le nuvole e le note che si lasciano su un disegno guardandolo, e i comandi che le scrivono, le elencano e le chiudono.
// Non tocca la pagina: si provano con node (prove/revisione.test.mjs). La barra al tocco e il pannello stanno in 73-revisione-schermo.js.
//   nuvola       il tipo: un contorno ad archi (dal terzo punto in su) oppure un punto con il suo richiamo; numero, nota, stato, data, autore
//   revElenco(doc)          le revisioni del disegno, in ordine di numero
//   revTrova(doc, '3')      una revisione, dal numero o dall'id
//   revContorno([a, b])     due angoli opposti -> i quattro vertici del riquadro

const REV_LUCIDO = 'REVISIONE';
// Ciò che la pagina mette al suo posto quando c'è: la firma scritta da chi usa l'app e l'apertura dell'elenco. Senza pagina non fanno nulla.
const REV = { firma: () => '', apri: () => {} };

// ---------- il tipo ----------
// Misure in millimetri di carta: nuvole e note si leggono uguali a ogni scala, come i testi delle quote.
const REV_CARTA = { arco: 5, bollo: 3, testo: 2, interlinea: 1.6, richiamo: 6, punto: 0.8, colonna: 32 };
const REV_GOBBA = 70;   // metà dell'angolo di ogni arco del contorno, in gradi: più è grande, più la nuvola è gonfia
const REV_ARCHI = 300;  // quanti archi al massimo, più o meno: su un contorno molto lungo si allargano

const revContorno = punti => punti.length === 2 ? rqAngoli(rqDaPunti(punti)) : punti;
const revAreaSegno = punti => punti.reduce((s, p, i) => { const q = punti[(i + 1) % punti.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

// revArchi(punti, lato) -> gli archi del contorno, tutti con la gobba verso l'esterno
function revArchi(punti, lato) {
  const giro = revAreaSegno(punti) < 0 ? [...punti].reverse() : punti, archi = [];
  const lungo = giro.reduce((s, p, i) => s + pDist(p, giro[(i + 1) % giro.length]), 0), corda = Math.max(lato, lungo / REV_ARCHI);
  giro.forEach((a, i) => {
    const b = giro[(i + 1) % giro.length], L = pDist(a, b);
    if (L < 1e-6) return;
    const n = Math.max(1, Math.round(L / corda)), verso = pAngolo(a, b), r = L / n / 2 / Math.sin(REV_GOBBA * Math.PI / 180);
    for (let k = 0; k < n; k++) {
      const medio = pPolare(a, L * (k + 0.5) / n, verso), c = pPolare(medio, r * Math.cos(REV_GOBBA * Math.PI / 180), verso + 90);
      archi.push({ p: 'arco', c, r, da: aNorma(verso + 270 - REV_GOBBA), a: aNorma(verso + 270 + REV_GOBBA) });
    }
  });
  return archi;
}
// revRighe('una nota lunga', 32) -> le righe, andando a capo fra le parole
function revRighe(testo, colonna = REV_CARTA.colonna) {
  return disRighe(testo).flatMap(riga => {
    const righe = [''];
    for (const parola of riga.trim().split(/\s+/)) {
      const ultima = righe[righe.length - 1];
      if (ultima && ultima.length + 1 + parola.length > colonna) righe.push(parola); else righe[righe.length - 1] = ultima ? ultima + ' ' + parola : parola;
    }
    return righe;
  });
}
function revPrimitive(o, doc) {
  const mm = (doc && doc.scala > 0 ? doc.scala : 100) / 1000, q = REV_CARTA, prim = [], punto = o.punti.length < 3;
  let bollo;
  if (punto) {
    const p = o.punti[0];
    bollo = [p[0] + q.richiamo * mm, p[1] + q.richiamo * mm];
    prim.push({ p: 'linea', chiusa: true, riempi: 'pieno', punti: Array.from({ length: 12 }, (_, i) => pPolare(p, q.punto * mm, i * 30)) },
      { p: 'linea', punti: [p, pPolare(p, Math.max(0, pDist(p, bollo) - (o.numero ? q.bollo * mm : 0)), 45)] });
  } else {
    const rq = rqDaPunti(o.punti);
    prim.push(...revArchi(o.punti, q.arco * mm));
    bollo = [rq.x2 + (q.bollo + 2) * mm, rq.y2];
  }
  if (o.numero) prim.push({ p: 'cerchio', c: bollo, r: q.bollo * mm }, { p: 'testo', pos: [bollo[0], bollo[1] - q.testo * mm / 2], testo: o.numero, h: (o.numero.length > 2 ? 1.6 : 2.2) * mm, angolo: 0, all: 'centro' });
  if (o.nota.trim()) revRighe(o.nota).forEach((testo, i) => prim.push({ p: 'testo', pos: [bollo[0] + (o.numero ? q.bollo + 1.5 : 1) * mm, bollo[1] - q.testo * mm / 2 - i * q.testo * q.interlinea * mm], testo, h: q.testo * mm, angolo: 0, all: 'sx' }));
  // una revisione chiusa resta sul disegno, più leggera
  return o.stato === 'chiusa' ? prim.map(x => ({ ...x, tenue: true, ...(x.p === 'testo' || x.riempi ? {} : { tipoLinea: 'puntinata' }) })) : prim;
}
tipoOggetto({
  nome: 'nuvola', titolo: 'Nuvola di revisione', plurale: 'nuvole di revisione', senzaAgganci: true, senzaLegenda: true,
  campi: {
    punti: { tipo: 'punti', titolo: 'Punti' }, numero: { tipo: 'testo', titolo: 'Numero', predefinito: '' }, nota: { tipo: 'testo', titolo: 'Nota', predefinito: '' },
    stato: { tipo: 'scelta', titolo: 'Stato', valori: ['aperta', 'chiusa'], predefinito: 'aperta' }, data: { tipo: 'testo', titolo: 'Data', predefinito: '' }, autore: { tipo: 'testo', titolo: 'Autore', predefinito: '' }
  },
  dipende: ['scala'], primitive: revPrimitive
});

// ---------- leggere le revisioni ----------
const revElenco = doc => doc.oggetti.filter(o => o.tipo === 'nuvola').sort((a, b) => (parseFloat(a.numero) || 0) - (parseFloat(b.numero) || 0));
const revProssimo = doc => String(revElenco(doc).reduce((m, o) => Math.max(m, parseInt(o.numero, 10) || 0), 0) + 1);
function revTrova(doc, chi) {
  const cercato = String(chi).trim(), o = revElenco(doc).find(o => o.numero === cercato) || docOggetto(doc, cercato);
  if (!o || o.tipo !== 'nuvola') throw erroreUtente('Non c\'è una revisione ' + cercato, 'argomento');
  return o;
}
const revNome = o => (o.punti.length < 3 ? 'Nota' : 'Nuvola') + (o.numero ? ' ' + o.numero : '');
const revCentro = o => rqCentro(rqDaPunti(o.punti));

// ---------- scrivere ----------
// revSu(ctx) -> l'id del lucido REVISIONE. Se manca nasce, se è nascosto si accende nello stesso passo; se è bloccato si dice.
function revSu(ctx) {
  const l = docLucido(ctx.doc, REV_LUCIDO);
  if (!l) return { id: ctx.t.lucido.aggiungi({ nome: REV_LUCIDO, colore: 'rosso', penna: 0.35 }), detto: '' };
  if (l.bloccato) throw erroreUtente('Il lucido REVISIONE è bloccato: va sbloccato dal pannello Lucidi, su un computer', 'bloccato');
  if (l.visibile) return { id: l.id, detto: '' };
  ctx.t.lucido.cambia(l.id, { visibile: true });
  return { id: l.id, detto: '. Il lucido REVISIONE era nascosto: ora si vede' };
}
function revScrivi(ctx, { punti, nota = '', autore }) {
  const su = revSu(ctx), f = ctx.proposta ? null : tavDentro(ctx.lavoro);
  const o = { tipo: 'nuvola', punti, nota: nota.trim(), numero: revProssimo(ctx.doc), stato: 'aperta', data: tavData(Date.now()), autore: (autore === undefined && ctx.fonte !== 'assistente' ? REV.firma() : autore || '').trim(), lucido: su.id };
  const id = ctx.t.aggiungi(o);
  return { creati: [id], numero: o.numero, messaggio: revNome(o) + ' sul lucido REVISIONE' + su.detto + (f && f.spenti.includes(su.id) ? '. In questa finestra il lucido è spento: si vede nel Modello' : '') };
}
const REV_AUTORE = { tipo: 'testo', facoltativo: true, descrizione: 'Chi scrive la revisione; se manca vale la firma scritta nel pannello Revisioni, se c\'è' };

comando({
  nome: 'nuvola', sigla: 'NV', alias: ['REVCLOUD'], titolo: 'Nuvola', gruppo: 'annota', icona: 'nuvola', tavolozza: 'altri', ordine: 60, tocco: true, foglio: 'finestra',
  parametri: {
    punti: { tipo: 'punti', min: 2, descrizione: 'Due angoli opposti di un riquadro, oppure almeno tre vertici di un contorno' },
    nota: { tipo: 'testo', facoltativo: true, descrizione: 'Che cosa c\'è da rivedere' },
    autore: REV_AUTORE
  },
  aiuto: {
    breve: 'Cerchia una parte del disegno da rivedere, con un numero e una nota, sul lucido REVISIONE.',
    passi: ['Indica il primo angolo del riquadro.', 'Indica l\'angolo opposto: la nuvola compare.', 'Scrivi la nota, oppure Invio per lasciarla senza.'],
    opzioni: 'Contorno: invece del riquadro si danno i vertici uno alla volta, e Invio per chiudere.',
    esempio: 'NV 2;1 5;3, poi la nota',
    attenzione: 'Nuvole e note si stampano e si esportano: per lasciarle fuori si nasconde il lucido REVISIONE.'
  },
  esegui(ctx, { punti, nota, autore }) {
    const giro = revContorno(punti);
    if (Math.abs(revAreaSegno(giro)) < 1e-9) throw erroreUtente('Nuvola: il contorno non racchiude niente. Indica un altro punto');
    return revScrivi(ctx, { punti: giro, nota, autore });
  },
  *guida(ctx) {
    const nuvola = punti => [{ tipo: 'nuvola', punti: revContorno(punti) }], primo = yield chiedi.punto('Primo angolo', { agganci: false, opzioni: ['Contorno'] });
    let fatta = null;
    if (primo.opzione) {
      const punti = [yield chiedi.punto('Primo punto', { agganci: false })];
      for (;;) {
        const r = yield chiedi.punto('Punto successivo', { agganci: false, facoltativo: punti.length >= 3, anteprima: p => (punti.length < 2 ? [{ tipo: 'linea', da: punti[0], a: p }] : nuvola([...punti, p])) });
        if (r) { punti.push(r); continue; }
        fatta = ctx.esegui({ punti });
        if (fatta) break;
      }
    } else while (!fatta) fatta = ctx.esegui({ punti: [primo, yield chiedi.punto('Angolo opposto', { agganci: false, anteprima: p => nuvola([primo, p]) })] });
    // la nuvola c'è già: chi qui preme Esc la tiene, senza nota
    const nota = yield chiedi.testo('Nota', { facoltativo: true });
    if (nota) { ctx.t.cambia(fatta.creati[0], { nota: nota.trim() }); ctx.di('Nuvola ' + fatta.numero + ': ' + nota.trim()); }
  }
});

comando({
  nome: 'nota', sigla: 'NT', titolo: 'Nota', gruppo: 'annota', icona: 'nota', tavolozza: 'altri', ordine: 65, tocco: true, foglio: 'finestra',
  parametri: {
    punto: { tipo: 'punto', descrizione: 'Il punto del disegno di cui parla la nota' },
    nota: { tipo: 'testo', descrizione: 'Che cosa c\'è da rivedere' },
    autore: REV_AUTORE
  },
  aiuto: {
    breve: 'Mette una nota di revisione su un punto del disegno, con un numero, sul lucido REVISIONE.',
    passi: ['Indica il punto.', 'Scrivi la nota.'],
    esempio: 'NT 4,40;2, poi la nota',
    attenzione: 'È un appunto per chi rivede il disegno. Per una scritta che resta nella tavola usa Testo o Direttrice.'
  },
  esegui: (ctx, { punto, nota, autore }) => revScrivi(ctx, { punti: [punto], nota, autore }),
  *guida(ctx) {
    const punto = yield chiedi.punto('Punto da annotare', { agganci: false });
    ctx.esegui({ punto, nota: yield chiedi.testo('Nota') });
  }
});

// ---------- elencare, andare, chiudere ----------
comando({
  nome: 'revisioni', sigla: 'RVS', titolo: 'Revisioni', gruppo: 'annota', icona: 'revisioni', tavolozza: 'altri', ordine: 66, solaLettura: true, tocco: true, subito: true, foglio: true,
  parametri: { stato: { tipo: 'scelta', valori: ['tutte', 'aperte', 'chiuse'], predefinito: 'tutte', descrizione: 'Quali revisioni elencare' } },
  aiuto: {
    breve: 'Apre l\'elenco delle nuvole e delle note, con la loro nota e il loro stato.',
    passi: ['Scrivi RVS e Invio: a destra si apre l\'elenco.', 'Tocca una revisione per vederla sul disegno.'],
    esempio: 'RVS Invio',
    attenzione: 'La data è quella del dispositivo quando la revisione è nata. L\'autore c\'è solo se scrivi la tua firma nel pannello.'
  },
  esegui(ctx, { stato }) {
    const tutte = revElenco(ctx.doc), scelte = tutte.filter(o => stato === 'tutte' || o.stato === stato.slice(0, -1) + 'a'), aperte = tutte.filter(o => o.stato === 'aperta').length;
    if (ctx.fonte !== 'assistente' && ctx.fonte !== 'codice') REV.apri(stato);
    return { revisioni: scelte.map(o => ({ id: o.id, numero: o.numero, genere: o.punti.length < 3 ? 'nota' : 'nuvola', stato: o.stato, nota: o.nota, data: o.data, autore: o.autore, centro: revCentro(o) })),
      messaggio: tutte.length ? conta(tutte.length, 'revisione', 'revisioni') + ', ' + conta(aperte, 'aperta', 'aperte') : 'Nessuna revisione in questo disegno' };
  }
});

const REV_QUALE = { tipo: 'testo', descrizione: 'Il numero della revisione, oppure il suo id' };
comando({
  nome: 'vairevisione', sigla: 'VR', titolo: 'Vai a una revisione', gruppo: 'annota', icona: 'vai', tavolozza: 'altri', ordine: 67, solaLettura: true, tocco: true, foglio: true,
  parametri: { revisione: { ...REV_QUALE, invito: 'Numero della revisione' } },
  aiuto: {
    breve: 'Porta la vista su una revisione e la seleziona.',
    passi: ['Scrivi il numero della revisione.'],
    esempio: 'VR 3',
    attenzione: 'Le revisioni stanno nel Modello: da una tavola si torna lì.'
  },
  esegui(ctx, { revisione }) {
    const l = ctx.lavoro, o = revTrova(ctx.doc, revisione), rq = rqDaPunti(o.punti), aria = Math.max((rq.x2 - rq.x1) / 2, (rq.y2 - rq.y1) / 2, 20 * ctx.doc.scala / 1000);   // intorno resta abbastanza disegno per capire dove si è
    if (l.tavola) tavVai(l, null);
    vistaInquadra(l.vista, rqUnisci(rqAllarga(rq, aria), l.doc === ctx.doc ? oggettoIngombro(ctx.doc, o) : rq));
    notizia('vista');
    const visibile = docLucido(ctx.doc, o.lucido).visibile;
    if (visibile && !ctx.proposta) l.selezione.solo([o.id]);
    return { revisione: o.id, messaggio: revNome(o) + ', ' + o.stato + (o.nota ? ': ' + o.nota : '') + (visibile ? '' : '. Il suo lucido è nascosto') };
  }
});

const REV_AZIONI = { Chiudi: 'chiudi', Riapri: 'riapri', Nota: 'nota', Elimina: 'elimina' };
comando({
  nome: 'cambiarevisione', sigla: 'CR', titolo: 'Cambia una revisione', gruppo: 'annota', icona: 'matita', tavolozza: 'altri', ordine: 68, tocco: true, foglio: 'finestra',
  parametri: {
    revisione: REV_QUALE,
    azione: { tipo: 'scelta', valori: Object.values(REV_AZIONI), descrizione: 'chiudi: è stata risolta, resta sul disegno più leggera; riapri; nota: cambia il testo; elimina: la toglie dal disegno' },
    nota: { tipo: 'testo', facoltativo: true, descrizione: 'Il testo nuovo, con azione nota. Vuoto: toglie la nota' }
  },
  aiuto: {
    breve: 'Segna chiusa una revisione, la riapre, ne cambia la nota o la elimina.',
    passi: ['Fai clic sulla nuvola o sulla nota.', 'Scegli che cosa fare.'],
    opzioni: 'Chiudi: la revisione resta, puntinata e più leggera. Riapri: torna com\'era. Nota: si riscrive il testo. Elimina: sparisce dal disegno.',
    esempio: 'CR e un clic sulla nuvola, poi Chiudi',
    attenzione: 'Le stesse cose si fanno dal pannello Revisioni. Se elimini l\'ultima, il suo numero torna libero.'
  },
  esegui(ctx, { revisione, azione, nota }) {
    const o = revTrova(ctx.doc, revisione), nome = revNome(o);
    if (azione === 'elimina') { ctx.t.togli(o.id); return { tolti: [o.id], messaggio: nome + ' eliminata' }; }
    if (azione === 'nota' && nota === undefined) throw erroreUtente('Cambia una revisione: manca il testo della nota', 'argomento');
    const campi = azione === 'nota' ? { nota: nota.trim() } : { stato: azione === 'chiudi' ? 'chiusa' : 'aperta' };
    if (azione !== 'nota' && o.stato === campi.stato) throw erroreUtente(nome + ' è già ' + o.stato, 'vuoto');
    ctx.t.cambia(o.id, campi);
    return { cambiati: [o.id], messaggio: nome + (azione === 'nota' ? (campi.nota ? ': ' + campi.nota : ' senza nota') : ' ' + campi.stato) };
  },
  *guida(ctx) {
    let o = null;
    while (!o) {
      const r = yield chiedi.oggetto('Nuvola o nota'), scelto = docOggetto(ctx.doc, r.id);
      if (scelto.tipo === 'nuvola') o = scelto; else ctx.di('Quella non è una revisione: scegli una nuvola o una nota');
    }
    const azione = REV_AZIONI[yield chiedi.opzione(revNome(o), o.stato === 'aperta' ? ['Chiudi', 'Nota', 'Elimina'] : ['Riapri', 'Nota', 'Elimina'], { predefinito: o.stato === 'aperta' ? 'Chiudi' : 'Riapri' })];
    ctx.esegui({ revisione: o.id, azione, ...(azione === 'nota' ? { nota: yield chiedi.testo('Nota nuova') } : {}) });
  }
});
