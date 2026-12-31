// COMANDI CHE INTERROGANO: misura di una distanza e area. Non toccano la pagina: si provano con node.
// Sono di sola lettura: non lasciano passi, passano sopra a un comando in corso e si possono usare anche da tablet e telefono.

// ---------- MISURA ----------
comando({
  nome: 'misura', sigla: 'DI', alias: ['DIST', 'DISTANZA'], titolo: 'Misura', gruppo: 'interroga', icona: 'misura', ordine: 10, solaLettura: true, tocco: true, foglio: 'finestra',
  parametri: {
    da: { tipo: 'punto', descrizione: 'Il primo punto' },
    a: { tipo: 'punto', descrizione: 'Il secondo punto' }
  },
  aiuto: {
    breve: 'Misura la distanza fra due punti, senza toccare il disegno.',
    passi: ['Indica il primo punto.', 'Indica il secondo punto: la misura compare nella storia dei comandi.'],
    esempio: 'DI 0;0 4,40;3',
    attenzione: 'Oltre alla distanza dà l\'angolo e le due parti, lungo X e lungo Y. Con AGGANCIO acceso i punti si prendono esatti sugli oggetti.'
  },
  esegui(ctx, { da, a }) {
    const distanza = pDist(da, a), dx = a[0] - da[0], dy = a[1] - da[1], angolo = distanza < EPS ? 0 : pAngolo(da, a);
    if (ctx.fonte !== 'assistente') ctx.lavoro.misurato = { punti: [da, a], chiusa: false, testo: misura(distanza) + ' m' };   // su tablet e telefono resta segnata (contratti, K2)
    return { distanza, dx, dy, angolo, messaggio: 'Distanza ' + misura(distanza) + ' m, angolo ' + gradi(angolo) + ', lungo X ' + misura(dx) + ' m, lungo Y ' + misura(dy) + ' m' };
  },
  *guida(ctx) {
    const da = yield chiedi.punto('Primo punto');
    const a = yield chiedi.punto('Secondo punto', { da });
    ctx.esegui({ da, a });
  }
});

// ---------- AREA ----------
comando({
  nome: 'area', sigla: 'AR', titolo: 'Area', gruppo: 'interroga', icona: 'area', ordine: 20, solaLettura: true, tocco: true, foglio: 'finestra',
  parametri: {
    punti: { tipo: 'punti', min: 3, facoltativo: true, descrizione: 'I vertici della figura da misurare' },
    oggetto: { tipo: 'oggetto', facoltativo: true, descrizione: 'In alternativa ai punti: un oggetto chiuso, per esempio una polilinea chiusa o un cerchio' }
  },
  aiuto: {
    breve: 'Misura area e perimetro di una figura, indicata con i suoi vertici o scegliendo un oggetto chiuso.',
    passi: ['Indica i vertici uno dopo l\'altro.', 'Invio per chiudere la figura: area e perimetro compaiono nella storia dei comandi.'],
    opzioni: 'Oggetto: invece dei vertici si fa clic su una polilinea chiusa, un cerchio o un tratteggio.',
    esempio: 'AR 0;0 4;0 4;3 0;3 Invio',
    attenzione: 'Non cambia il disegno. Di un oggetto aperto, come una linea, non si può dare l\'area.'
  },
  esegui(ctx, { punti, oggetto }) {
    if (!punti && !oggetto) throw erroreUtente('Area: servono i punti della figura oppure un oggetto chiuso', 'argomento');
    let area, perimetro, giroMisurato = punti;
    if (punti) { area = disArea(punti); perimetro = disPerimetro(punti); }
    else {
      const o = docOggetto(ctx.doc, oggetto), tipo = TIPI[o.tipo], misure = tipo && tipo.misure ? tipo.misure(o, ctx.doc) : [];
      const scritta = misure.find(m => m.unita === 'm²'), giro = misure.find(m => m.unita === 'm' && ['Perimetro', 'Circonferenza', 'Lunghezza'].includes(m.titolo));
      const contorno = scritta ? null : disContorni(ctx.doc, [oggetto]).contorni[0];
      if (!scritta && !contorno) throw erroreUtente('Area: ' + modTitolo(o) + ' non è una figura chiusa');
      area = scritta ? scritta.valore : disArea(contorno);
      perimetro = giro ? giro.valore : contorno ? disPerimetro(contorno) : null;
      giroMisurato = contorno || disContorni(ctx.doc, [oggetto]).contorni[0] || [rqCentro(oggettoIngombro(ctx.doc, o))];
    }
    if (ctx.fonte !== 'assistente') ctx.lavoro.misurato = { punti: giroMisurato, chiusa: true, testo: misura(area) + ' m²' };
    return { area, perimetro, messaggio: 'Area ' + misura(area) + ' m²' + (perimetro === null ? '' : ', perimetro ' + misura(perimetro) + ' m') };
  },
  *guida(ctx) {
    const primo = yield chiedi.punto('Primo punto', { opzioni: ['Oggetto'] });
    if (primo.opzione) return void ctx.esegui({ oggetto: (yield chiedi.oggetto('Oggetto chiuso')).id });
    const punti = [primo];
    for (;;) {
      const r = yield chiedi.punto('Punto successivo', { da: punti[punti.length - 1], facoltativo: punti.length >= 3, anteprima: p => [{ tipo: 'polilinea', chiusa: true, punti: [...punti, p] }] });
      if (r === null) break;
      punti.push(r);
    }
    ctx.esegui({ punti });
  }
});

// Misura e Area stanno anche fra gli strumenti a sinistra.
gruppoComandi({ id: 'interroga', tavolozza: true });
