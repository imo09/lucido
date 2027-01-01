// COMANDI DELLE SCALE: scala a gradini e rampa. Non toccano la pagina: si provano con node (prove/scale.test.mjs).
// La geometria e il disegno stanno in 37-scale.js, i blocchi pronti (ascensori, scale a pioli, parapetti) in 37-libreria-scale.js.

// I campi usuali vengono da Neufert, pag. 121: non sono una norma. Servono solo a dire quando conviene controllare
const SCA_USUALI = { alzata: [0.14, 0.2], pedata: [0.23, 0.37], somma: [0.59, 0.65] };
// scaProposta({ forma, altezza, alzate, pedata }) -> { alzate, pedata }: ciò che manca. Alzata vicina a 17 cm (20 nella chiocciola, che deve girare
// stretta) e pedata tale che due alzate più una pedata facciano 63 cm
function scaProposta({ forma, altezza, alzate, pedata }) {
  const n = Math.max(2, Math.round(alzate || altezza / (forma === 'chiocciola' ? 0.2 : 0.17)));
  return { alzate: n, pedata: pedata || edilTondo(Math.max(0.2, 0.63 - 2 * altezza / n)) };
}
// scaGiudizio(scala) -> 'alzata 16,67 cm, pedata 29,67 cm, due alzate più una pedata 63,00 cm', e che cosa esce dai campi usuali
function scaGiudizio(o) {
  const m = scaMisure(o), v = { alzata: m.alzata, pedata: o.pedata, somma: m.somma }, nomi = { alzata: 'alzata', pedata: 'pedata', somma: 'due alzate più una pedata' };
  const fuori = Object.keys(nomi).filter(k => v[k] < SCA_USUALI[k][0] - 1e-6 || v[k] > SCA_USUALI[k][1] + 1e-6);
  return Object.entries(nomi).map(([k, nome]) => nome + ' ' + scaCm(v[k]) + ' cm').join(', ') + (fuori.length ? '. Fuori dai campi usuali: ' + fuori.map(k => nomi[k] + ' (da ' + SCA_USUALI[k].map(scaCm).join(' a ') + ')').join(', ') + '. Da verificare con la norma in uso' : '');
}
// scaNuova(argomenti) -> i campi della scala, senza quelli che la sua forma non usa
function scaNuova({ forma, larghezza, altezza, alzate, pedata, prima, pozzo, svolta, piano }) {
  const campi = TIPI.scala.campi, o = { tipo: 'scala', forma, larghezza, altezza, ...scaProposta({ forma, altezza, alzate, pedata }), svolta, piano };
  if (prima && campi.prima.se(o)) o.prima = Math.round(prima);
  if (pozzo && campi.pozzo.se(o)) o.pozzo = pozzo;
  return o;
}

comando({
  nome: 'scalagradini', sigla: 'GRA', alias: ['STAIR', 'GRADINI'], titolo: 'Scala a gradini', gruppo: 'edilizia', icona: 'scalagradini', ordine: 50, tavolozza: 'altri',
  parametri: {
    punto: { tipo: 'punto', descrizione: 'Il mezzo della prima alzata; con chiocciola, il centro' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'La direzione in cui si sale; con chiocciola, dal centro alla prima alzata' },
    forma: { tipo: 'scelta', valori: SCA_FORME, predefinito: 'dritta', descrizione: 'elle e u hanno un ripiano nella svolta, con ventaglio i gradini girano' },
    larghezza: { tipo: 'distanza', predefinito: 1, descrizione: 'La larghezza della rampa' },
    altezza: { tipo: 'distanza', predefinito: 3, descrizione: 'Il dislivello da salire' },
    alzate: { tipo: 'numero', min: 2, facoltativo: true, descrizione: 'Se manca, quante ne servono con alzate di circa 0.17 (0.20 con chiocciola)' },
    pedata: { tipo: 'distanza', facoltativo: true, descrizione: 'Se manca, 0.63 meno due alzate' },
    prima: { tipo: 'numero', min: 1, facoltativo: true, descrizione: 'Le alzate prima della svolta o del ripiano; se manca, metà' },
    pozzo: { tipo: 'distanza', predefinito: 0.1, descrizione: 'Lo spazio fra le due rampe a U; con chiocciola il diametro del palo' },
    svolta: { tipo: 'scelta', valori: ['sx', 'dx'], predefinito: 'sx', descrizione: 'Da che parte gira salendo' },
    piano: { tipo: 'scelta', valori: SCA_PIANI, predefinito: 'partenza', descrizione: 'In quale pianta si vede: arrivo è senza linea di taglio' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, SCALE' }
  },
  aiuto: {
    breve: 'Disegna in pianta una scala a gradini: dritta, a L, a U, con ventaglio o a chiocciola. Dal dislivello propone alzate e pedata.',
    passi: ['Scegli la Forma e, se serve, Larghezza e Dislivello.', 'Indica il mezzo del primo gradino; per la chiocciola il centro.', 'Indica la direzione in cui si sale.'],
    opzioni: 'Forma: dritta, pianerottolo, elle, u, elle-ventaglio, u-ventaglio, chiocciola. Alzate e Pedata: 0 per lasciarle proporre. Pozzo: lo spazio fra le rampe a U, o il palo della chiocciola. Svolta: a sinistra o a destra, salendo. Vista: la pianta del piano di partenza, di uno intermedio o dell\'arrivo.',
    esempio: 'GRA F u 2;1 0',
    attenzione: 'Due alzate più una pedata fuori dai valori usuali si segnalano, non si impediscono: la norma in uso va verificata. Dopo, tutto si cambia da Proprietà.'
  },
  esegui(ctx, { punto, angolo, lucido, ...dati }) {
    const o = { ...scaNuova(dati), pos: punto, angolo }, g = scaGeo(o);
    if (g.giro && !g.ripiano && g.lungo < g.curva) throw erroreUtente('Le pedate sono troppo poche per girare: la svolta è lunga ' + misura(g.curva) + ' m, la linea di passo ' + misura(g.lungo) + ' m', 'argomento');
    return { creati: [ctx.t.aggiungi({ ...o, ...libSulLucido(ctx, lucido, 'SCALE') })], alzate: o.alzate, alzata: edilTondo(g.alzata), pedata: o.pedata, messaggio: 'Scala ' + SCA_TITOLI[o.forma] + ', ' + o.alzate + ' alzate: ' + scaGiudizio(o) + (g.interna ? '. Sul bordo interno la pedata più stretta è di ' + scaCm(g.interna) + ' cm' : '') };
  },
  *guida(ctx) {
    const u = SCA_ULTIMI.scala;
    let punto;
    for (;;) {
      const o = scaNuova(u), m = scaMisure(o);
      punto = yield chiedi.punto((o.forma === 'chiocciola' ? 'Centro della chiocciola (' : 'Mezzo del primo gradino (scala ' + SCA_TITOLI[o.forma] + ', ') + 'larga ' + misura(o.larghezza) + ', ' + o.alzate + ' alzate da ' + scaCm(m.alzata) + ' cm, pedata ' + scaCm(o.pedata) + ' cm)',
        { opzioni: ['Forma', 'Larghezza', 'Dislivello', 'Alzate', 'Pedata', 'Pozzo', 'Svolta', 'Vista'], anteprima: p => [{ ...o, pos: p, angolo: 0 }] });
      const s = punto.opzione;
      if (!s) break;
      if (s === 'Forma') u.forma = yield chiedi.opzione('Forma della scala', SCA_FORME);
      else if (s === 'Larghezza') u.larghezza = yield chiedi.distanza('Larghezza della rampa', { predefinito: u.larghezza });
      else if (s === 'Dislivello') { u.altezza = yield chiedi.distanza('Dislivello da salire', { predefinito: u.altezza }); u.alzate = 0; }
      else if (s === 'Alzate') u.alzate = yield chiedi.numero('Numero di alzate, 0 per proporle', { predefinito: o.alzate, min: 0 });
      else if (s === 'Pedata') u.pedata = yield chiedi.numero('Pedata in metri, 0 per proporla', { predefinito: o.pedata, min: 0 });
      else if (s === 'Pozzo') u.pozzo = yield chiedi.distanza('Spazio fra le rampe, o diametro del palo', { predefinito: u.pozzo });
      else if (s === 'Svolta') u.svolta = (yield chiedi.opzione('Salendo gira a', ['Sinistra', 'Destra'])) === 'Destra' ? 'dx' : 'sx';
      else u.piano = yield chiedi.opzione('Pianta del piano di', SCA_PIANI);
    }
    const o = scaNuova(u), angolo = yield chiedi.angolo(o.forma === 'chiocciola' ? 'Dove sta il primo gradino' : 'Direzione in cui si sale', { da: punto, predefinito: 0, anteprima: p => [{ ...o, pos: punto, angolo: pAngolo(punto, p) }] });
    const { tipo, ...dati } = o;
    ctx.esegui({ ...dati, punto, angolo });
  }
});

comando({
  nome: 'rampa', sigla: 'RAM', alias: ['RAMP'], titolo: 'Rampa', gruppo: 'edilizia', icona: 'rampa', ordine: 55, tavolozza: 'altri',
  parametri: {
    punto: { tipo: 'punto', descrizione: 'Il mezzo del lato basso' },
    a: { tipo: 'punto', facoltativo: true, descrizione: 'Il mezzo del lato alto: dà direzione e lunghezza' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'La direzione in cui si sale, se manca "a"' },
    lunghezza: { tipo: 'distanza', facoltativo: true, descrizione: 'In pianta, ripiani compresi, se manca "a"' },
    larghezza: { tipo: 'distanza', predefinito: 1.5, descrizione: 'La larghezza' },
    pendenza: { tipo: 'numero', predefinito: 8, descrizione: 'In percento' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'Il dislivello: se c\'è, la pendenza si ricava' },
    ripiani: { tipo: 'numero', min: 0, predefinito: 0, descrizione: 'Quanti ripiani in piano, lunghi 1.50' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, SCALE' }
  },
  aiuto: {
    breve: 'Disegna in pianta una rampa, con la freccia di salita, la pendenza e il dislivello che ne viene.',
    passi: ['Se serve, scegli prima Larghezza, Pendenza e Ripiani.', 'Indica il mezzo del lato basso.', 'Indica il mezzo del lato alto.'],
    opzioni: 'Pendenza: in percento. Altezza: il dislivello da superare, e la pendenza si ricava. Ripiani: quanti tratti in piano, lunghi 1,50 m.',
    esempio: 'RAM 0;0 6;0',
    attenzione: 'Pendenza, lunghezza dei tratti e ripiani dipendono dalla norma in uso: sono da verificare.'
  },
  esegui(ctx, { punto, a, angolo, lunghezza, larghezza, pendenza, altezza, ripiani, lucido }) {
    const L = a ? pDist(punto, a) : lunghezza;
    if (!(L > 0.01)) throw erroreUtente('Serve la lunghezza della rampa, oppure il punto del lato alto', 'argomento');
    const o = { tipo: 'rampa', pos: punto, angolo: a ? pAngolo(punto, a) : angolo, larghezza, lunghezza: L, pendenza, ripiani: Math.round(ripiani) }, g = scaRampa({ ...o, pendenza: 100 });
    if (o.ripiani > g.ripiani) throw erroreUtente('In ' + misura(L) + ' m non ci stanno ' + conta(o.ripiani, 'ripiano', 'ripiani') + ' da 1,50 m', 'argomento');
    if (altezza) o.pendenza = edilTondo(altezza / g.altezza * 100);
    if (!(o.pendenza > 0)) throw erroreUtente('La pendenza deve essere maggiore di zero', 'argomento');
    return { creati: [ctx.t.aggiungi({ ...o, ...libSulLucido(ctx, lucido, 'SCALE') })], pendenza: o.pendenza, dislivello: edilTondo(scaRampa(o).altezza),
      messaggio: 'Rampa di ' + misura(L) + ' m, pendenza ' + misura(o.pendenza) + ' %, dislivello ' + misura(scaRampa(o).altezza) + ' m' + (o.ripiani ? ', ' + conta(o.ripiani, 'ripiano', 'ripiani') : '') + '. Pendenza e ripiani da verificare con la norma in uso' };
  },
  *guida(ctx) {
    const u = SCA_ULTIMI.rampa;
    let punto;
    for (;;) {
      punto = yield chiedi.punto('Mezzo del lato basso (larga ' + misura(u.larghezza) + ', ' + (u.altezza ? 'dislivello ' + misura(u.altezza) + ' m' : misura(u.pendenza) + ' %') + (u.ripiani ? ', ' + conta(u.ripiani, 'ripiano', 'ripiani') : '') + ')', { opzioni: ['Larghezza', 'Pendenza', 'Altezza', 'Ripiani'] });
      const s = punto.opzione;
      if (!s) break;
      if (s === 'Larghezza') u.larghezza = yield chiedi.distanza('Larghezza', { predefinito: u.larghezza });
      else if (s === 'Pendenza') { u.pendenza = yield chiedi.numero('Pendenza in percento', { predefinito: u.pendenza, min: 0.1 }); u.altezza = 0; }
      else if (s === 'Altezza') u.altezza = yield chiedi.distanza('Dislivello da superare', { predefinito: u.altezza || 0.5 });
      else u.ripiani = Math.round(yield chiedi.numero('Quanti ripiani', { predefinito: u.ripiani, min: 0 }));
    }
    const dati = { ...u, altezza: u.altezza || undefined }, a = yield chiedi.punto('Mezzo del lato alto', { da: punto, anteprima: p => {
      const o = { tipo: 'rampa', pos: punto, angolo: pAngolo(punto, p), lunghezza: Math.max(0.01, pDist(punto, p)), larghezza: u.larghezza, pendenza: u.pendenza, ripiani: u.ripiani };
      return [u.altezza ? { ...o, pendenza: u.altezza / scaRampa({ ...o, pendenza: 100 }).altezza * 100 } : o]; } });
    ctx.esegui({ ...dati, punto, a });
  }
});
// ciò che i comandi guidati ricordano fra una volta e l'altra, finché l'app resta aperta. alzate e pedata a 0: si propongono
const SCA_ULTIMI = { scala: { forma: 'dritta', larghezza: 1, altezza: 3, alzate: 0, pedata: 0, pozzo: 0.1, svolta: 'sx', piano: 'partenza' }, rampa: { larghezza: 1.5, pendenza: 8, altezza: 0, ripiani: 0 } };
