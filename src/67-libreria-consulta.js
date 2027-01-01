// CONSULTARE LA LIBRERIA: i comandi LIBRERIA (le voci, con i filtri) e REGOLE (misure e regole, con la loro fonte). Non cambiano il disegno e non
// toccano la pagina: si provano con node (prove/libreria-indice.test.mjs). Sono anche il modo in cui l'assistente legge la libreria.

const LIB_FILTRI = {
  cerca: { tipo: 'testo', facoltativo: true, descrizione: 'Solo le voci che hanno queste parole nel nome, nel titolo o fra le parole chiave' },
  genere: { tipo: 'scelta', valori: Object.keys(LIB_GENERI).filter(g => g !== 'regola'), facoltativo: true, descrizione: 'Solo un genere di voci' },
  fonte: { tipo: 'scelta', valori: Object.keys(LIB_FONTI), facoltativo: true, descrizione: 'Solo le voci che vengono da quel testo; propria: quelle di {{NOME}}' },
  vista: { tipo: 'scelta', valori: Object.keys(LIB_VISTE), facoltativo: true, descrizione: 'Solo le voci disegnate da quella parte' },
  scala: { tipo: 'numero', facoltativo: true, descrizione: 'Solo le voci che a quella scala si disegnano: 20 vuol dire 1:20' },
  stato: { tipo: 'scelta', valori: ['confermato', 'verificare'], facoltativo: true, descrizione: 'verificare: solo le voci con misure da verificare con la norma in uso' },
  larga: { tipo: 'distanza', facoltativo: true, descrizione: 'Solo le voci larghe al massimo così, in metri' },
  profonda: { tipo: 'distanza', facoltativo: true, descrizione: 'Solo le voci profonde, o alte, al massimo così, in metri' }
};
// libAccorcia(voci, testo, limite) -> quante ne stanno nel limite, una per riga, e che cosa fare per le altre: un elenco intero non entra in una risposta
function libAccorcia(voci, testo, limite) {
  const righe = [];
  let lunga = 0;
  for (const v of voci) { const r = testo(v); if ((lunga += r.length + 3) > limite) break; righe.push(r); }
  return { totale: voci.length, mostrate: righe.length, nota: 'Elenco corto: ' + (righe.length < voci.length ? 'ne mancano ' + (voci.length - righe.length) + '. ' : '') + 'usa cerca e gli altri filtri per avere misure, fonte e dettagli', voci: righe };
}
comando({
  nome: 'libreria', sigla: 'LIB', alias: ['LIBRARY'], titolo: 'Libreria', gruppo: 'blocchi', ordine: 20, tavolozza: 'altri', solaLettura: true, subito: true,
  parametri: {
    categoria: { tipo: 'scelta', valori: LIB_CATEGORIE.map(c => c[0]), facoltativo: true, descrizione: 'Solo una categoria' },
    ...LIB_FILTRI
  },
  aiuto: {
    breve: 'Elenca ciò che si può inserire: blocchi, simboli, ambienti tipo, stratigrafie, nodi costruttivi, e i blocchi salvati nel disegno. Di ognuno dà nome, titolo, misure, fonte, e se le sue misure sono da verificare.',
    passi: ['Scrivi LIB e Invio: il riassunto compare nella storia dei comandi.', 'Per sfogliare le voci con le miniature e scegliere con i filtri usa il pannello Libreria, a destra.'],
    esempio: 'LIB Invio',
    attenzione: 'I nomi dell\'elenco sono quelli da dare al comando Inserisci. Misure e regole scritte stanno nel comando Regole.'
  },
  accorcia: ({ blocchi, categorie }, limite) => ({ categorie, ...libAccorcia(blocchi, v => v.nome + ': ' + v.titolo, limite - 1500) }),
  esegui(ctx, filtri) {
    const blocchi = libFiltra(libElenco(ctx.doc), filtri), categorie = LIB_CATEGORIE.map(([id, titolo]) => ({ id, titolo, blocchi: blocchi.filter(b => b.categoria === id).length })).filter(c => c.blocchi);
    return { blocchi, categorie, livello: libLivello(ctx.doc.scala), messaggio: conta(blocchi.length, 'voce', 'voci') + (categorie.length ? ': ' + categorie.map(c => c.titolo + ' ' + c.blocchi).join(', ') : '') };
  }
});

// ---------- regole e misure ----------
// LIB_REGOLE (37-libreria-regole.js): [id, tema, titolo, testo, { fonte, stato, nota, parole }]
const LIB_TEMI = [...new Set(LIB_REGOLE.map(r => r[1]))].sort();
const libRegola = ([id, tema, titolo, testo, altro = {}]) => ({ chiave: 'regola:' + id, nome: id, categoria: 'regole', tema, titolo, descrizione: testo, fonte: libFonti(altro.fonte), ...(altro.stato ? { stato: altro.stato } : {}), ...(altro.nota ? { nota: altro.nota } : {}), parole: [tema, testo, altro.parole || ''].join(' ') });
// libRegole({ cerca, tema, fonte, stato }) -> le regole che passano i filtri
const libRegole = ({ tema, ...f } = {}) => libFiltra(LIB_REGOLE.map(libRegola), f).filter(r => !tema || r.tema === tema);
comando({
  nome: 'regole', sigla: 'REG', titolo: 'Regole e misure', gruppo: 'blocchi', ordine: 25, tavolozza: 'altri', solaLettura: true, subito: true,
  parametri: {
    cerca: { tipo: 'testo', facoltativo: true, descrizione: 'Solo le regole che hanno queste parole' },
    tema: { tipo: 'testo', facoltativo: true, descrizione: 'Solo un tema: ' + LIB_TEMI.join(', ') },
    fonte: LIB_FILTRI.fonte, stato: LIB_FILTRI.stato
  },
  aiuto: {
    breve: 'Cerca fra le misure e le regole di buona costruzione della libreria: larghezze, altezze, spazi di manovra, pendenze. Ognuna ha la sua fonte, con la pagina.',
    passi: ['Scrivi REG, poi le parole da cercare come argomento, oppure usa il pannello Libreria, categoria Regole e misure.'],
    esempio: 'REG Invio',
    attenzione: 'Sono indicazioni dei testi citati, non norme. Quelle segnate da verificare vanno confrontate con la norma in uso.'
  },
  accorcia: ({ regole }, limite) => libAccorcia(regole, r => r.titolo + ': ' + r.testo + (r.stato ? ' (' + r.stato + ')' : ''), limite),
  esegui(ctx, { cerca, tema, fonte, stato }) {
    const regole = libRegole({ cerca, tema: tema && tema.trim().toLowerCase(), fonte, stato });
    return { regole: regole.map(({ nome, tema: t, titolo, descrizione, fonte: f, stato: s, nota }) => ({ nome, tema: t, titolo, testo: descrizione, fonte: libFonteTesto(f.map(x => [x.testo, x.pagina])), ...(nota ? { nota } : {}), ...(s ? { stato: LIB_STATI[s] } : {}) })),
      messaggio: conta(regole.length, 'regola', 'regole') + (regole.length && regole.length <= 3 ? ': ' + regole.map(r => r.titolo + ', ' + r.descrizione).join('; ') : '') };
  }
});
