// FONTI E INDICE DELLA LIBRERIA. Motore, senza pagina: si prova con node (prove/libreria-indice.test.mjs).
//   LIB_FONTI    i testi da cui vengono misure e schemi: ogni voce della libreria può dire da quale, e a che pagina. I disegni sono sempre propri
//   libFiltra    sceglie le voci per genere, fonte, vista, scala, stato e misure: la usano il pannello, a mano, e il comando LIBRERIA
// Contratti: docs/contratti.md, sezione M.

const LIB_FONTI = {
  propria: { breve: '{{NOME}}', titolo: 'Libreria di {{NOME}}', autore: '', edizione: '', anno: 0 },
  neufert: { breve: 'Neufert', titolo: 'Architects\' Data', autore: 'Ernst e Peter Neufert', edizione: 'quarta edizione inglese', anno: 2012 },
  allen: { breve: 'Allen e Rand', titolo: 'Architectural Detailing', autore: 'Edward Allen, Patrick Rand', edizione: 'terza edizione', anno: 2016 }
};
// Da che parte si guarda una voce. Se manca è la pianta.
const LIB_VISTE = { pianta: 'Pianta', prospetto: 'Prospetto', fianco: 'Fianco', sezione: 'Sezione' };
// Lo stato di un dato: se manca è confermato dalla sua fonte.
const LIB_STATI = { verificare: 'da verificare' };

// libFonti(['neufert', 130]) o libFonti([['neufert', 130], ['allen', '16-18']]) -> [{ testo, pagina }]; senza nulla, la fonte propria
function libFonti(fonte) {
  const elenco = !fonte || !fonte.length ? [['propria']] : Array.isArray(fonte[0]) ? fonte : [fonte];
  return elenco.map(([testo, pagina]) => { if (!LIB_FONTI[testo]) throw new Error('fonte della libreria sconosciuta: ' + testo); return pagina === undefined ? { testo } : { testo, pagina: String(pagina) }; });
}
// libFonteTesto(['neufert', 130]) -> 'Neufert, Architects\' Data, 2012, pag. 130'
const libFonteTesto = fonte => libFonti(fonte).map(({ testo, pagina }) => { const f = LIB_FONTI[testo];
  return testo === 'propria' ? f.titolo : f.breve + ', ' + f.titolo + ', ' + f.anno + (pagina ? ', pag. ' + pagina : ''); }).join('; ');

// ---------- che cosa si può cercare ----------
// Il genere di una voce: serve ai filtri del pannello e al comando LIBRERIA. Non si scrive nelle voci: si ricava.
const LIB_GENERI = { blocco: 'Blocchi', simbolo: 'Simboli', linea: 'Linee', stratigrafia: 'Stratigrafie', nodo: 'Nodi costruttivi', ambiente: 'Ambienti tipo', regola: 'Regole e misure' };
const LIB_GENERE_DI = { stratigrafie: 'stratigrafia', nodi: 'nodo', ambienti: 'ambiente', regole: 'regola' };
const libGenereDi = v => LIB_GENERE_DI[v.categoria] || (String(v.chiave || '').startsWith('linea:') ? 'linea' : v.simbolo ? 'simbolo' : 'blocco');
// libFiltra(voci, { cerca, categoria, genere, fonte, vista, scala, stato, larga, profonda }) -> quelle che passano tutti i filtri dati. Un filtro vuoto non conta.
//   fonte     l'id di un testo di LIB_FONTI       scala   1:n: solo ciò che a quella scala ha un disegno suo
//   stato     'verificare': solo i dati da verificare; 'confermato': gli altri
//   larga, profonda   il massimo ingombro, in metri: chi non ha misure vere (simboli, linee, regole) non passa
function libFiltra(voci, f = {}) {
  const ci = k => f[k] !== undefined && f[k] !== null && f[k] !== '', misura = (v, i, max) => !!v.misure && !v.simbolo && v.misure[i] <= max + 1e-9;
  return voci.filter(v => (!ci('categoria') || v.categoria === f.categoria) && (!ci('genere') || libGenereDi(v) === f.genere) && (!ci('fonte') || (v.fonte || [{ testo: 'propria' }]).some(x => x.testo === f.fonte))
    && (!ci('vista') || (v.vista || 'pianta') === f.vista) && (!ci('stato') || (v.stato === 'verificare') === (f.stato === 'verificare'))
    && (!ci('scala') || !v.scale || (f.scala >= v.scale[0] && f.scala <= v.scale[1])) && (!ci('larga') || misura(v, 0, f.larga)) && (!ci('profonda') || misura(v, 1, f.profonda)) && (!ci('cerca') || libCorrisponde(v, f.cerca)));
}
