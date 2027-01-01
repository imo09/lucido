// COMANDI CHE CREANO I TIPI AGGIUNTI: testo su più righe, direttrice, ellisse, poligono, punto, retta di costruzione.
// Non toccano la pagina: si provano con node (prove/maniglie-comandi.test.mjs). I tipi stanno in 32-disegno-tipi.js.

const DIS_LUCIDO_TIPI = { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido su cui disegnare; se manca, quello corrente' };
const DIS_ULTIMI_TIPI = { paragrafo: null, lati: 6 };   // le ultime misure usate, proposte la volta dopo; paragrafo: in metri, null = sulla carta
const disCartaTipi = predefinita => ({ tipo: 'numero', min: 0.1, facoltativo: true, descrizione: 'L\'altezza delle maiuscole sulla carta, in millimetri: resta la stessa a ogni scala. Se mancano carta e altezza valgono ' + misura(predefinita) + ' mm' });
const DIS_ALTEZZA_TIPI = { tipo: 'distanza', facoltativo: true, descrizione: 'In alternativa a carta: l\'altezza nel disegno, in metri. 0.2 sono 2 mm sulla carta in scala 1:100, 4 mm in scala 1:50' };
// disChiediRighe(primo, altra) -> le righe scritte una alla volta, fino a un Invio a vuoto; ne serve almeno una
function* disChiediRighe(primo, altra) {
  const righe = [yield chiedi.testo(primo)];
  for (;;) { const r = yield chiedi.testo(altra, { facoltativo: true }); if (r === null) return righe.join('\n'); righe.push(r); }
}
const disPulito = testo => disRighe(testo).map(r => r.trimEnd()).join('\n').replace(/\n+$/, '');

// ---------- TESTO SU PIÙ RIGHE ----------
comando({
  nome: 'paragrafo', sigla: 'MT', alias: ['MTEXT'], titolo: 'Testo su più righe', gruppo: 'annota', icona: 'paragrafo', ordine: 15,
  parametri: {
    pos: { tipo: 'punto', descrizione: 'Il punto in cui comincia la prima riga, sulla linea di base' },
    testo: { tipo: 'testo', descrizione: 'Le righe, separate da un a capo (\\n)' },
    carta: disCartaTipi(2), altezza: DIS_ALTEZZA_TIPI,
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'L\'inclinazione delle righe' },
    all: { tipo: 'scelta', valori: ['sx', 'centro', 'dx'], predefinito: 'sx', descrizione: 'Da che parte del punto si stendono le righe: sx a destra del punto, centro a cavallo, dx a sinistra' },
    interlinea: { tipo: 'numero', predefinito: 1.6, min: 1, descrizione: 'La distanza fra una riga e l\'altra, in altezze del testo' },
    lucido: DIS_LUCIDO_TIPI
  },
  aiuto: {
    breve: 'Scrive un testo di più righe che resta un oggetto solo.',
    passi: ['Indica il punto in cui comincia la prima riga.', 'Invio per l\'altezza sulla carta proposta, oppure scrivi l\'altezza nel disegno, in metri.', 'Scrivi le righe, ognuna seguita da Invio.', 'Invio a vuoto per finire.'],
    opzioni: 'Carta: l\'altezza in millimetri sulla carta. Resta la stessa in ogni finestra di una tavola, a qualunque scala.',
    esempio: 'MT 1;1 Carta 2,50 Invio, poi le righe una alla volta e Invio a vuoto',
    attenzione: 'Le righe vanno a capo dove lo decidi tu: il testo non si adatta da solo a una larghezza. Allineamento, interlinea e angolo si cambiano dalle Proprietà; nel campo del testo Maiusc+Invio va a capo.'
  },
  esegui(ctx, { pos, testo, altezza, carta, angolo, all, interlinea, lucido }) {
    const pulito = disPulito(testo);
    if (!pulito.trim()) throw erroreUtente('Testo su più righe: non c\'è nulla da scrivere');
    const id = ctx.t.aggiungi({ tipo: 'paragrafo', pos, testo: pulito, ...disAltezza(ctx.doc, { altezza, carta }, 2), angolo, all, interlinea, ...disSu(lucido) });
    return { creati: [id], messaggio: 'Testo di ' + conta(disRighe(pulito).length, 'riga', 'righe') };
  },
  *guida(ctx) {
    const pos = yield chiedi.punto('Inizio della prima riga');
    let carta = null, altezza = yield (DIS_ULTIMI_TIPI.paragrafo ? chiedi.distanza('Altezza', { predefinito: DIS_ULTIMI_TIPI.paragrafo, opzioni: ['Carta'] })
      : chiedi.distanza('Altezza in metri, Invio per ' + misura(DIS_ULTIMI.carta) + ' mm sulla carta', { facoltativo: true, opzioni: ['Carta'] }));
    if (altezza === null) carta = DIS_ULTIMI.carta;
    else if (altezza.opzione) { altezza = null; carta = yield chiedi.numero('Altezza sulla carta, in millimetri', { predefinito: DIS_ULTIMI.carta, min: 0.1 }); }
    const testo = yield* disChiediRighe('Prima riga', 'Riga successiva, oppure Invio per finire');
    if (ctx.esegui({ pos, testo, altezza, carta })) { DIS_ULTIMI_TIPI.paragrafo = altezza; if (carta) DIS_ULTIMI.carta = carta; }
  }
});

// ---------- DIRETTRICE ----------
comando({
  nome: 'direttrice', sigla: 'LE', alias: ['LEADER', 'MLEADER'], titolo: 'Direttrice', gruppo: 'annota', icona: 'direttrice', ordine: 25,
  parametri: {
    punti: { tipo: 'punti', min: 2, descrizione: 'Dalla punta, sull\'oggetto da indicare, fino a dove comincia la nota' },
    testo: { tipo: 'testo', descrizione: 'La nota; le righe si separano con un a capo (\\n)' },
    carta: disCartaTipi(DIS_QUOTA_CARTA), altezza: DIS_ALTEZZA_TIPI,
    punta: { tipo: 'scelta', valori: ['freccia', 'punto', 'nessuna'], predefinito: 'freccia', descrizione: 'Come finisce la linea sull\'oggetto: punto si usa per indicare una superficie' },
    lucido: DIS_LUCIDO_TIPI
  },
  aiuto: {
    breve: 'Mette una nota con una freccia che indica un punto del disegno.',
    passi: ['Indica il punto a cui la freccia deve arrivare.', 'Indica dove passa la linea; Invio per finire la linea.', 'Scrivi la nota, una riga alla volta, e Invio a vuoto per finire.'],
    opzioni: 'Punta: freccia, punto oppure nessuna.',
    esempio: 'LE 1;1 2;2 Invio, poi la nota e Invio a vuoto',
    attenzione: 'La nota sta sempre in orizzontale, dalla parte verso cui va l\'ultimo tratto. La linea e il testo sono un oggetto solo, ma la freccia non segue l\'oggetto che indica se questo si sposta.'
  },
  esegui(ctx, { punti, testo, altezza, carta, punta, lucido }) {
    const vertici = modSenzaDoppi(punti), pulito = disPulito(testo);
    if (vertici.length < 2) throw erroreUtente('Direttrice: servono almeno due punti diversi');
    if (!pulito.trim()) throw erroreUtente('Direttrice: manca la nota');
    const id = ctx.t.aggiungi({ tipo: 'direttrice', punti: vertici, testo: pulito, ...disAltezza(ctx.doc, { altezza, carta }, DIS_QUOTA_CARTA), punta, ...disSu(lucido) });
    return { creati: [id], messaggio: 'Nota "' + disRighe(pulito)[0] + '"' };
  },
  *guida(ctx) {
    let punta = 'freccia', primo;
    for (;;) {
      primo = yield chiedi.punto('Punto da indicare', { opzioni: ['Punta'] });
      if (!primo.opzione) break;
      punta = (yield chiedi.opzione('Come finisce la linea', ['Freccia', 'Punto', 'Nessuna'], { predefinito: 'Freccia' })).toLowerCase();
    }
    const punti = [primo];
    for (;;) {
      const p = yield chiedi.punto(punti.length > 1 ? 'Punto successivo, oppure Invio per scrivere la nota' : 'Punto successivo', { da: punti[punti.length - 1], facoltativo: punti.length > 1, anteprima: q => [{ tipo: 'direttrice', punti: [...punti, q], testo: 'Nota', altezzaCarta: DIS_QUOTA_CARTA, punta }] });
      if (p === null) break;
      if (!pUguali(p, punti[punti.length - 1])) punti.push(p);
    }
    ctx.esegui({ punti, testo: yield* disChiediRighe('Nota', 'Riga successiva, oppure Invio per finire'), punta });
  }
});

// ---------- ELLISSE ----------
comando({
  nome: 'ellisse', sigla: 'EL', alias: ['ELLIPSE'], titolo: 'Ellisse', gruppo: 'disegna', icona: 'ellisse', ordine: 45, tavolozza: 'altri',
  parametri: {
    centro: { tipo: 'punto', descrizione: 'Il centro' },
    asse: { tipo: 'punto', descrizione: 'La fine del primo semiasse: ne dà lunghezza e direzione' },
    semiasse: { tipo: 'distanza', descrizione: 'La lunghezza del secondo semiasse, perpendicolare al primo' },
    lucido: DIS_LUCIDO_TIPI
  },
  aiuto: {
    breve: 'Disegna un\'ellisse dal centro e dai due semiassi.',
    passi: ['Indica il centro.', 'Indica la fine del primo semiasse.', 'Scrivi la lunghezza del secondo semiasse, o indicala con un clic: vale la distanza dal centro.'],
    esempio: 'EL 0;0 2;0 1',
    attenzione: 'Un\'ellisse non si taglia e non si copia in parallelo. In DXF e DWG esce come polilinea chiusa di ' + DIS_LATI_ELLISSE + ' lati.'
  },
  esegui(ctx, { centro, asse, semiasse, lucido }) {
    const lungo = pDist(centro, asse);
    if (lungo < MOD_FINE) throw erroreUtente('Ellisse: il primo semiasse ha lunghezza zero');
    const id = ctx.t.aggiungi({ tipo: 'ellisse', centro, semiasse1: lungo, semiasse2: semiasse, angolo: pAngolo(centro, asse), ...disSu(lucido) });
    return { creati: [id], messaggio: 'Ellisse di ' + misura(lungo * 2) + ' x ' + misura(semiasse * 2) + ' m' };
  },
  *guida(ctx) {
    const centro = yield chiedi.punto('Centro'), asse = yield chiedi.punto('Fine del primo semiasse', { da: centro });
    const semiasse = yield chiedi.distanza('Secondo semiasse', { da: centro, anteprima: p => (pUguali(p, centro) || pUguali(asse, centro) ? [] : [{ tipo: 'ellisse', centro, semiasse1: pDist(centro, asse), semiasse2: pDist(centro, p), angolo: pAngolo(centro, asse) }]) });
    ctx.esegui({ centro, asse, semiasse });
  }
});

// ---------- POLIGONO ----------
// disPoligono(centro, lati, punto, modo) -> i vertici. Con modo "vertice" il punto è un vertice, con "lato" è il punto di mezzo di un lato.
function disPoligono(centro, lati, punto, modo) {
  const mezzo = 180 / lati, r = pDist(centro, punto), a = pAngolo(centro, punto);
  return Array.from({ length: lati }, (_, i) => (modo === 'lato' ? pPolare(centro, r / Math.cos(mezzo * Math.PI / 180), a + mezzo + i * mezzo * 2) : pPolare(centro, r, a + i * mezzo * 2)));
}
comando({
  nome: 'poligono', sigla: 'POL', alias: ['POLYGON'], titolo: 'Poligono', gruppo: 'disegna', icona: 'poligono', ordine: 55, tavolozza: 'altri',
  parametri: {
    lati: { tipo: 'numero', min: 3, descrizione: 'Quanti lati, da 3 a 120' },
    centro: { tipo: 'punto', descrizione: 'Il centro' },
    punto: { tipo: 'punto', descrizione: 'Un vertice, oppure il punto di mezzo di un lato: vedi modo' },
    modo: { tipo: 'scelta', valori: ['vertice', 'lato'], predefinito: 'vertice', descrizione: 'vertice: il punto è un vertice; lato: il punto è a metà di un lato' },
    lucido: DIS_LUCIDO_TIPI
  },
  aiuto: {
    breve: 'Disegna un poligono regolare: nasce una polilinea chiusa.',
    passi: ['Scrivi quanti lati.', 'Indica il centro.', 'Indica un vertice, con un clic o con una misura nella direzione del cursore.'],
    opzioni: 'Lato: il punto indicato è a metà di un lato, invece che un vertice. Serve quando si conosce la distanza fra lati opposti.',
    esempio: 'POL 6 0;0 1;0'
  },
  esegui(ctx, { lati, centro, punto, modo, lucido }) {
    if (!Number.isInteger(lati) || lati < 3 || lati > 120) throw erroreUtente('Poligono: i lati sono un numero intero da 3 a 120');
    if (pUguali(centro, punto)) throw erroreUtente('Poligono: centro e punto coincidono');
    const punti = disPoligono(centro, lati, punto, modo), id = ctx.t.aggiungi({ tipo: 'polilinea', punti, chiusa: true, ...disSu(lucido) });
    return { creati: [id], messaggio: 'Poligono di ' + lati + ' lati lunghi ' + misura(pDist(punti[0], punti[1])) + ' m' };
  },
  *guida(ctx) {
    const lati = yield chiedi.numero('Quanti lati', { min: 3, predefinito: DIS_ULTIMI_TIPI.lati }), centro = yield chiedi.punto('Centro');
    for (let modo = 'vertice'; ;) {
      const p = yield chiedi.punto(modo === 'lato' ? 'Punto di mezzo di un lato' : 'Un vertice', { da: centro, opzioni: [modo === 'lato' ? 'Vertice' : 'Lato'],
        anteprima: q => (pUguali(q, centro) || !Number.isInteger(lati) || lati > 120 ? [] : [{ tipo: 'polilinea', chiusa: true, punti: disPoligono(centro, lati, q, modo) }]) });
      if (p.opzione) { modo = p.opzione.toLowerCase(); continue; }
      if (ctx.esegui({ lati, centro, punto: p, modo })) DIS_ULTIMI_TIPI.lati = lati;
      return;
    }
  }
});

// ---------- PUNTO ----------
comando({
  nome: 'punto', sigla: 'PT', alias: ['POINT'], titolo: 'Punto', gruppo: 'disegna', icona: 'punto', ordine: 70, tavolozza: 'altri',
  parametri: {
    punti: { tipo: 'punti', min: 1, descrizione: 'Dove mettere i punti' },
    segno: { tipo: 'distanza', predefinito: 0.1, descrizione: 'Quanto è larga la croce con cui si vede, in metri' },
    lucido: DIS_LUCIDO_TIPI
  },
  aiuto: {
    breve: 'Mette dei punti di riferimento, a cui poi ci si aggancia. Si vedono come piccole croci.',
    passi: ['Indica dove mettere il punto.', 'Continua con altri punti, oppure Invio per finire.'],
    esempio: 'PT 1;1 2;1 Invio',
    attenzione: 'La croce si stampa come il resto del disegno: per non stamparla, metti i punti su un lucido da nascondere. La sua larghezza è fra le Proprietà.'
  },
  esegui(ctx, { punti, segno, lucido }) {
    const creati = punti.map(pos => ctx.t.aggiungi({ tipo: 'punto', pos, segno, ...disSu(lucido) }));
    return { creati, messaggio: conta(creati.length, 'punto', 'punti') };
  },
  *guida(ctx) {
    for (let fatti = 0; ; fatti++) {
      const p = yield chiedi.punto(fatti ? 'Un altro punto' : 'Dove mettere il punto', { facoltativo: fatti > 0, anteprima: q => [{ tipo: 'punto', pos: q }] });
      if (p === null) return;
      ctx.esegui({ punti: [p] }, { zitto: true });
    }
  }
});

// ---------- RETTA DI COSTRUZIONE ----------
comando({
  nome: 'retta', sigla: 'XL', alias: ['XLINE'], titolo: 'Retta di costruzione', gruppo: 'disegna', icona: 'retta', ordine: 15, tavolozza: 'altri',
  parametri: {
    punto: { tipo: 'punto', descrizione: 'Un punto per cui passa' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'La direzione: 0 orizzontale, 90 verticale' },
    lucido: DIS_LUCIDO_TIPI
  },
  aiuto: {
    breve: 'Disegna una retta che attraversa tutto il disegno, da usare come guida.',
    passi: ['Indica un punto per cui deve passare.', 'Indica un secondo punto, o scrivi l\'angolo: la retta ne prende la direzione.', 'Continua con altre rette per lo stesso punto, oppure Invio per finire.'],
    opzioni: 'Orizzontale, Verticale: ogni punto indicato dà una retta in quella direzione, fino a Invio.',
    esempio: 'XL 0;0 90 Invio',
    attenzione: 'La retta è lunga quanto il resto del disegno più un margine, e si allunga da sola quando il disegno cresce. Si stampa come le altre linee: conviene tenerla su un lucido da nascondere. In DXF e DWG esce come linea.'
  },
  esegui(ctx, { punto, angolo, lucido }) {
    const id = ctx.t.aggiungi({ tipo: 'retta', pos: punto, angolo: aNorma(angolo), ...disSu(lucido) });
    return { creati: [id], messaggio: 'Retta di costruzione a ' + gradi(aNorma(angolo)) };
  },
  *guida(ctx) {
    const primo = yield chiedi.punto('Un punto della retta', { opzioni: ['Orizzontale', 'Verticale'] });
    if (primo.opzione) {
      const angolo = primo.opzione === 'Verticale' ? 90 : 0;
      for (let fatte = 0; ; fatte++) {
        const p = yield chiedi.punto('Dove passa', { facoltativo: fatte > 0, anteprima: q => [{ tipo: 'retta', pos: q, angolo }] });
        if (p === null) return;
        ctx.esegui({ punto: p, angolo });
      }
    }
    for (let fatte = 0; ; fatte++) {
      const angolo = yield chiedi.angolo(fatte ? 'Direzione di un\'altra retta' : 'Direzione', { da: primo, facoltativo: fatte > 0, anteprima: q => (pUguali(q, primo) ? [] : [{ tipo: 'retta', pos: primo, angolo: pAngolo(primo, q) }]) });
      if (angolo === null) return;
      ctx.esegui({ punto: primo, angolo });
    }
  }
});
