// CONTROLLI: il comando CT, di sola lettura. Non tocca la pagina: i comandi si provano con node (prove/controlli.test.mjs). Il motore sta in 37-controlli-base.js e 37-controlli-regole.js.

// ctlTesto(esito) -> "Bagno: Davanti alla vasca: 0,40 m, ne servono 0,55 m [BAGNO-13, Neufert, ..., pag. 161]"; ctlBreve(esito) -> lo stesso, con il solo codice della regola
const ctlDove = e => e.stanza || 'Piano ' + e.piano;
const ctlBreve = e => ctlDove(e) + ': ' + e.testo + (e.regola ? ' [' + e.regola + ']' : '');
const ctlTesto = e => ctlDove(e) + ': ' + e.testo + (e.volte ? ' (' + e.volte + ' volte)' : '') + (e.regola ? ' [' + e.regola + ', ' + e.fonte + (e.daVerificare ? ', da verificare con la norma' : '') + ']' : '');
const CTL_DETTI = { errore: ['errore', 'errori'], avviso: ['avviso', 'avvisi'], consiglio: ['consiglio', 'consigli'] };
const ctlRiassunto = r => (r.esiti.length ? CTL_ESITI.filter(e => r.conta[e]).map(e => conta(r.conta[e], ...CTL_DETTI[e])).join(', ') : 'nessun difetto') + ' in ' + conta(r.controllate, 'locale', 'locali');
const CTL_PAGINA = { mostra: null };   // il pannello: lo mette 67-controlli-pannello.js. Senza pagina non c'è
comando({
  nome: 'controlli', sigla: 'CT', alias: ['CHECK'], titolo: 'Controlli', gruppo: 'interroga', icona: 'controlli', ordine: 46, solaLettura: true, subito: true,
  parametri: {
    vano: { tipo: 'testo', facoltativo: true, descrizione: 'Solo il locale con questo nome' },
    accessibile: { tipo: 'booleano', predefinito: false, descrizione: 'Anche le misure per chi usa la carrozzina' },
    casa: { tipo: 'booleano', predefinito: true, descrizione: 'false per le scale di un edificio che non è una casa' }
  },
  aiuto: {
    breve: 'Confronta la pianta con le regole di buona progettazione: porte bloccate, pezzi uno sull\'altro, passaggi, distanze, superfici, scale. Di ogni difetto dice la regola, dov\'è e quanto manca.',
    passi: ['Chiudi i locali con i muri e dà loro un nome (EV): dal nome si capisce a che cosa servono.', 'Scrivi CT e Invio: gli esiti compaiono nel pannello Controlli, e un clic mostra il punto.'],
    opzioni: 'Accessibile: aggiunge spazi di manovra, accostamento al vaso, porte e rampe.',
    esempio: 'CT Invio',
    attenzione: 'Sono buone prassi dei testi citati, non norme: un disegno senza difetti non è per questo in regola.'
  },
  accorcia: (r, limite) => ({ conta: r.conta, avvisi: r.avvisi, ...libAccorcia(r.esiti, e => e.esito + ' - ' + ctlTesto(e), limite - 400) }),
  esegui(ctx, { vano, accessibile, casa }) {
    const r = ctlProva(ctx.doc, { vano, accessibile, casa });
    if (ctx.fonte !== 'assistente' && CTL_PAGINA.mostra) CTL_PAGINA.mostra(accessibile);
    if (!r.controllate && !r.esiti.length) return { ...r, messaggio: 'Non c\'è nulla da controllare: servono locali chiusi dai muri' };
    return { ...r, messaggio: 'Controlli: ' + ctlRiassunto(r) + (r.esiti.length ? '. ' + r.esiti.slice(0, 3).map(ctlBreve).join('. ') + (r.esiti.length > 3 ? '. Gli altri nel pannello Controlli' : '') : '') };
  }
});
