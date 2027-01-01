// COMANDI DELL'EDILIZIA: portafinestra e pilastro. Non toccano la pagina: si provano con node (prove/libreria-aperture.test.mjs).
// Il disegno e la geometria stanno in 37-edilizia-ante.js; ciò che le porte hanno in comune, in 67-edilizia-comandi.js.

const EDIL_ANTE_VETRATE = ['battente', 'doppia', 'scorrevole'];
comando({
  nome: 'portafinestra', sigla: 'PF', titolo: 'Portafinestra', gruppo: 'edilizia', icona: 'portafinestra', ordine: 35,
  parametri: {
    ...EDIL_POSTO,
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Il centro del vano con anta doppia, il cardine con battente, uno stipite con scorrevole' },
    larghezza: { tipo: 'distanza', predefinito: 1.2, descrizione: 'La luce del vano' },
    anta: { tipo: 'scelta', valori: EDIL_ANTE_VETRATE, predefinito: 'doppia', descrizione: 'doppia: due ante a battente; scorrevole: due ante, una dietro l\'altra' },
    altezza: EDIL_ALTEZZA,
    mano: { tipo: 'scelta', valori: ['sx', 'dx'], predefinito: 'sx', descrizione: 'Come nella porta. Con anta doppia non conta' },
    verso: { tipo: 'numero', predefinito: 1, descrizione: 'Come nella porta: 1 o -1' },
    lato: { tipo: 'punto', facoltativo: true, descrizione: 'Al posto di verso: un punto dalla parte in cui apre' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, APERTURE' }
  },
  aiuto: {
    breve: 'Mette una portafinestra in un muro: un vano fino a terra con ante vetrate.',
    passi: ['Se serve, scegli prima Larghezza e Anta.', 'Fai clic sul muro nel centro del vano; con un\'anta sola, nel punto del cardine.', 'Fai clic dalla parte in cui apre.'],
    opzioni: 'Larghezza: la luce, per esempio 0,90, 1,20 o 2,40. Anta: Doppia, Battente o Scorrevole.',
    esempio: 'PF L 1,40 Invio, poi un clic sul muro e uno dentro la stanza',
    attenzione: 'È una porta con il dato Vetrata, che si cambia da Proprietà.'
  },
  esegui: (ctx, argomenti) => edilMettiPorta(ctx, { ...argomenti, vetrata: true }),
  *guida(ctx) { yield* edilGuidaPorta(ctx, { cosa: 'portafinestra', domanda: 'Larghezza della portafinestra', ante: EDIL_ANTE_VETRATE, ricorda: 'antaVetrata', vetrata: true }); }
});

const EDIL_PILASTRO = { forma: 'rettangolare', larghezza: 0.3, profondita: 0.3, angolo: 0 };
const edilPilastroTesto = p => (p.forma === 'circolare' ? 'diametro ' + misura(p.larghezza) : misura(p.larghezza) + ' x ' + misura(p.profondita)) + ' m';
comando({
  nome: 'pilastro', sigla: 'PIL', alias: ['COLUMN'], titolo: 'Pilastro', gruppo: 'edilizia', icona: 'pilastro', ordine: 45,
  parametri: {
    punto: { tipo: 'punto', descrizione: 'Il centro del pilastro' },
    forma: { tipo: 'scelta', valori: ['rettangolare', 'circolare'], predefinito: 'rettangolare', descrizione: 'La sezione del pilastro' },
    larghezza: { tipo: 'distanza', predefinito: 0.3, descrizione: 'La larghezza; per un pilastro circolare, il diametro' },
    profondita: { tipo: 'distanza', facoltativo: true, descrizione: 'Se manca, uguale alla larghezza' },
    angolo: { tipo: 'angolo', predefinito: 0, descrizione: 'Di quanto è girato' },
    altezza: { tipo: 'distanza', facoltativo: true, descrizione: 'Un dato; se manca arriva al soffitto' },
    lucido: { tipo: 'lucido', facoltativo: true, descrizione: 'Il lucido; se manca, MURI' }
  },
  aiuto: {
    breve: 'Mette un pilastro, rettangolare o circolare. Dentro un muro ne copre i bordi; dentro un vano la sua superficie si toglie da quella netta.',
    passi: ['Se serve, scegli prima Rettangolare o Circolare, che chiedono le misure, e Angolo.', 'Indica il centro. Il comando continua con altri pilastri uguali: Invio per finire.'],
    opzioni: 'Rettangolare: chiede larghezza e profondità. Circolare: chiede il diametro. Angolo: di quanto è girato.',
    esempio: 'PIL R 0,30 0,50 4;2 Invio',
    attenzione: 'Un pilastro sta per conto suo: non segue un muro che si sposta.'
  },
  esegui(ctx, { punto, forma, larghezza, profondita, angolo, altezza, lucido }) {
    const o = { tipo: 'pilastro', pos: punto, forma, larghezza, profondita: forma === 'circolare' ? larghezza : profondita || larghezza, angolo, ...(altezza ? { altezza } : {}), ...edilSuLucido(ctx.doc, lucido, 'MURI') };
    return { creati: [ctx.t.aggiungi(o)], messaggio: edilNome(o) + ', ' + edilPilastroTesto(o) };
  },
  *guida(ctx) {
    const u = EDIL_PILASTRO;
    for (let messi = 0; ;) {
      const r = yield chiedi.punto('Centro del pilastro (' + edilPilastroTesto(u) + (u.angolo ? ', ' + gradi(u.angolo) : '') + ')', { facoltativo: messi > 0, opzioni: ['Rettangolare', 'Circolare', 'Angolo'], anteprima: p => [{ tipo: 'pilastro', pos: p, ...u }] });
      if (r === null) return;
      if (r.opzione === 'Rettangolare') { u.forma = 'rettangolare'; u.larghezza = yield chiedi.distanza('Larghezza', { predefinito: u.larghezza }); u.profondita = yield chiedi.distanza('Profondità', { predefinito: u.profondita }); }
      else if (r.opzione === 'Circolare') { u.forma = 'circolare'; u.larghezza = u.profondita = yield chiedi.distanza('Diametro', { predefinito: u.larghezza }); }
      else if (r.opzione === 'Angolo') u.angolo = yield chiedi.angolo('Angolo del pilastro', { predefinito: u.angolo });
      else if (ctx.esegui({ punto: r, ...u }, { zitto: true })) messi++;
    }
  }
});
