// COMANDI DELLE VISTE: sezione e vista. Non toccano la pagina: si provano con node (prove/viste.test.mjs). Gli oggetti sono in 37-viste-tipi.js.

// vstMetti(ctx, voci, punto, lucido) -> mette una vista per ogni voce { genere, ... }, in fila; gli id creati
function vstMetti(ctx, voci, punto, lucido) {
  const fatte = voci.map(v => ({ v: { tipo: 'vista', quote: v.genere !== 'assonometria', ...v }, c: vstCalcola(ctx.doc, { terra: 0, alzata: 30, ...v }) })), manca = fatte.find(x => !x.c);
  if (manca) throw erroreUtente(vstSolidi(ctx.doc).corpi.length ? 'Questa linea di sezione non taglia nessun piano' : 'Nel disegno non c\'è ancora un edificio: servono almeno dei muri', 'argomento');
  const posti = vstPosto(ctx.doc, fatte.map(x => x.c.rq), punto);
  return fatte.map((x, i) => ctx.t.aggiungi({ ...x.v, pos: posti[i], ...mdlSulLucido(ctx, lucido, 'VISTE') }));
}
const vstAvviso = doc => { const a = mdlAvvisi(doc); return a.length ? '. ' + a.join('. ') : ''; };
// il primo nome libero: A, B, ... Z, AA
function vstNome(doc) {
  const usati = new Set(doc.oggetti.filter(o => o.tipo === 'sezione').map(o => o.nome));
  for (let i = 0; ; i++) { const n = (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26); if (!usati.has(n)) return n; }
}
comando({
  nome: 'sezione', sigla: 'SZ', alias: ['SECTION'], titolo: 'Sezione', gruppo: 'edilizia', icona: 'sezione', ordine: 67,
  parametri: {
    da: { tipo: 'punto', descrizione: 'Un capo della linea di taglio, su una pianta' },
    a: { tipo: 'punto', descrizione: 'L\'altro capo' },
    guarda: { tipo: 'punto', facoltativo: true, descrizione: 'Un punto dalla parte guardata; se manca, a sinistra' },
    nome: { tipo: 'testo', facoltativo: true, descrizione: 'A, B; se manca, il primo libero' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Dove sta il disegno; se manca, sotto a tutto' }
  },
  aiuto: {
    breve: 'Taglia l\'edificio lungo una linea e ne disegna la sezione, che segue il modello.',
    passi: ['Indica i due capi della linea su una pianta.', 'Indica da che parte si guarda.', 'Indica dove mettere il disegno, oppure Invio.'],
    esempio: 'SZ 4;-1 4;9 8;4 Invio',
    attenzione: 'Il taglio passa per tutti i piani, anche se la linea sta su una pianta sola.'
  },
  esegui(ctx, { da, a, guarda, nome, punto }) {
    if (pDist(da, a) < 0.01) throw erroreUtente('I due capi della linea coincidono', 'argomento');
    const lato = guarda ? edilVettore(pMeno(a, da), pMeno(guarda, da)) : 1, n = (nome || '').trim() || vstNome(ctx.doc);
    if (ctx.doc.oggetti.some(o => o.tipo === 'sezione' && o.nome.toLowerCase() === n.toLowerCase())) throw erroreUtente('La sezione ' + n + ' c\'è già', 'argomento');
    const linea = ctx.t.aggiungi({ tipo: 'sezione', da, a, verso: lato < 0 ? 'destra' : 'sinistra', nome: n, altezzaCarta: 4, ...mdlSulLucido(ctx, undefined, 'VISTE') }), vista = vstMetti(ctx, [{ genere: 'sezione', sezione: linea }], punto);
    return { creati: [linea, ...vista], messaggio: 'Sezione ' + n + '-' + n + vstAvviso(ctx.doc) };
  },
  *guida(ctx) {
    const da = yield chiedi.punto('Primo capo della linea di taglio'), a = yield chiedi.punto('Secondo capo', { da, anteprima: p => [{ tipo: 'linea', da, a: p }] });
    const nome = vstNome(ctx.doc), guarda = yield chiedi.punto('Da che parte si guarda', { anteprima: p => [{ tipo: 'sezione', da, a, nome, altezzaCarta: 4, verso: edilVettore(pMeno(a, da), pMeno(p, da)) < 0 ? 'destra' : 'sinistra' }] });
    const punto = yield chiedi.punto('Dove sta il disegno: il suo angolo in basso a sinistra, o Invio per sotto a tutto', { facoltativo: true });
    ctx.esegui({ da, a, guarda, ...(punto ? { punto } : {}) });
  }
});
comando({
  nome: 'vista', sigla: 'VS', alias: ['PROSPETTO', 'ELEVATION'], titolo: 'Prospetti e viste', gruppo: 'edilizia', icona: 'vista', ordine: 68,
  parametri: {
    quale: { tipo: 'testo', predefinito: 'prospetti', descrizione: 'prospetti (quattro), sud, nord, est, ovest, assonometria, o il nome di una sezione' },
    direzione: { tipo: 'numero', facoltativo: true, descrizione: 'Gradi verso cui si guarda: 90 nord. Per un prospetto inclinato o un\'assonometria' },
    punto: { tipo: 'punto', facoltativo: true, descrizione: 'Dove sta; se manca, sotto a tutto' }
  },
  aiuto: {
    breve: 'Ricava dal modello i prospetti, un\'assonometria o una sezione già tracciata. Le viste si aggiornano quando cambia la pianta.',
    passi: ['Scegli quale vista.', 'Indica dove metterla, oppure Invio.'],
    opzioni: 'Prospetti: tutti e quattro, in fila. Sud, Ovest, Nord, Est: uno solo. Assonometria: da sud-ovest, dall\'alto.',
    esempio: 'VS P Invio',
    attenzione: 'Le sue linee non si modificano: si cambia la pianta. Scomposta, non si aggiorna più.'
  },
  esegui(ctx, { quale, direzione, punto }) {
    const q = String(quale || '').trim().toLowerCase(), s = ctx.doc.oggetti.find(o => o.tipo === 'sezione' && o.nome.toLowerCase() === q), lati = ['ovest', 'sud', 'est', 'nord'];
    const voci = s ? [{ genere: 'sezione', sezione: s.id }] : q === 'assonometria' ? [{ genere: 'assonometria', direzione: aNorma(direzione ?? 45), alzata: 30 }] : direzione !== undefined ? [{ genere: 'prospetto', direzione: aNorma(direzione) }] : (q === 'prospetti' ? lati : lati.filter(l => l === q)).map(l => ({ genere: 'prospetto', direzione: VST_LATI[l] }));
    if (!voci.length) throw erroreUtente('La vista "' + quale + '" non c\'è. Vale prospetti, sud, nord, est, ovest, assonometria' + ctx.doc.oggetti.filter(o => o.tipo === 'sezione').map(o => ', ' + o.nome).join(''), 'argomento');
    return { creati: vstMetti(ctx, voci, punto), messaggio: voci.map(v => vstTitolo(ctx.doc, v)).join(', ') + vstAvviso(ctx.doc) };
  },
  *guida(ctx) {
    const nomi = ctx.doc.oggetti.filter(o => o.tipo === 'sezione').map(o => 'Sezione ' + o.nome), scelta = yield chiedi.opzione('Quale vista', ['Prospetti', 'Sud', 'Ovest', 'Nord', 'Est', 'Assonometria', ...nomi], { predefinito: 'Prospetti' });
    const quale = scelta.replace(/^Sezione /, ''), punto = yield chiedi.punto('Dove sta: l\'angolo in basso a sinistra, o Invio per sotto a tutto', { facoltativo: true });
    ctx.esegui({ quale, ...(punto ? { punto } : {}) });
  }
});
