// STRATIGRAFIE PRONTE: una tabella, senza conti. Ogni riga è una tipologia: serve ai muri (comando MURO, argomento tipologia) e come sezione da inserire.
//   id: [titolo, di, strati, { fonte, stato, nota, parole }]
//     di       'muro', 'tramezzo', 'solaio', 'tetto', 'terra' (a contatto con il terreno), 'controsoffitto'
//     strati   [materiale (37-libreria-materiali.js), spessore in metri, titolo se non basta quello del materiale]
//              muri e tramezzi: dall'esterno all'interno, o da una faccia all'altra; solai, tetti e pavimenti: dall'alto in basso
// Gli spessori sono indicativi: ogni stratigrafia si copia nel disegno e lì si cambia. Chi fa i conti: 37-tipologie.js.
const TPL_PRONTE = {
  'M-CAPPOTTO-LATERIZIO': ['Blocchi di laterizio con cappotto', 'muro', [['INTONACO', 0.008, 'Intonaco sottile armato'], ['EPS', 0.14], ['BLOCCHI-LATERIZIO', 0.25], ['INTONACO', 0.015]], { fonte: ['neufert', 471], parole: 'isolamento esterno' }],
  'S-INTERPIANO-PIGNATTE': ['Interpiano a pignatte con pavimento', 'solaio', [['PIASTRELLE', 0.012], ['MASSETTO', 0.05], ['SEPARATORE', 0], ['ANTICALPESTIO', 0.01], ['CLS-LEGGERO', 0.08], ['PIGNATTE', 0.24, 'Solaio a pignatte e soletta'], ['INTONACO', 0.015]], { parole: 'divisorio piani' }]
};
// tplVoceBlocco('M-CAPPOTTO-LATERIZIO') -> la riga del catalogo dei blocchi (37-libreria.js) con la sezione di quella tipologia
function tplVoceBlocco(id) {
  const [titolo, di, strati, altro = {}] = TPL_PRONTE[id], s = strati.reduce((n, x) => n + x[1], 0), piedi = di === 'muro' || di === 'tramezzo';
  return [id, titolo, 'stratigrafie', piedi ? s : 0.8, piedi ? 0.5 : s, 'DETTAGLI', 'dettaglio', l => tplSezione(tplPronta(id), l), { vista: 'sezione', tipologia: id, ...altro, parole: [altro.parole || '', di, ...strati.map(x => x[0] + ' ' + (LIB_MATERIALI[x[0]] || ['', ''])[0])].join(' ') }];
}
