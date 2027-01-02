// ABACO: la tabella dei pezzi usati in un disegno, porte, finestre, muri, pilastri, scale e blocchi per categoria. Nucleo, senza pagina (prove/abaco.test.mjs).
// Come la legenda, l'oggetto tiene solo le impostazioni e ciò che è scritto a mano; le righe si leggono dal disegno ogni volta che cambia.
// Il nome del file lo mette dopo 37-legende.js, di cui usa misure, testi e il modo di guardare un disegno o una finestra di tavola.
// Un abaco non conta mai se stesso, gli altri abachi, le legende e i blocchi che ne contengono. Pezzi e dati: docs/moduli/abaco.md.

// ---------- generi e colonne ----------
// un genere è un tipo di oggetto oppure una categoria di blocchi (LIB_CATEGORIE)
const ABA_OGGETTI = { porta: 'porte', finestra: 'finestre', muro: 'muri', pilastro: 'pilastri', scala: 'scale', rampa: 'scale' };
const ABA_FISSI = [['porte', 'Porte'], ['finestre', 'Finestre'], ['muri', 'Muri'], ['pilastri', 'Pilastri'], ['scale', 'Scale']];
const ABA_GENERI = [...ABA_FISSI, ...LIB_CATEGORIE.filter(c => c[0] !== 'scale')];
const ABA_DI_PARTENZA = ['porte', 'finestre', 'muri', 'pilastri', 'scale', 'sanitari', 'cucina', 'arredi'];
const ABA_CON_CODICE = ['porte', 'finestre', 'muri', 'pilastri'];   // quelli che possono avere una tipologia
const abaGeneriDi = o => (Array.isArray(o.generi) ? o.generi.filter(g => ABA_GENERI.some(x => x[0] === g)) : ABA_DI_PARTENZA);
// abaGenere(doc, oggetto) -> in quale genere si elenca, o null. Un vano senza serramento non è una porta
function abaGenere(doc, o) {
  if (o.tipo === 'inserimento') return doc.blocchi[o.blocco] && !LEG_SENZA_VOCE.includes(o.blocco) ? datiVoce(doc, o).categoria : null;
  return o.anta === 'nessuna' ? null : ABA_OGGETTI[o.tipo] || null;
}
// le colonne, in fila: nome -> titolo, in quali generi ha senso, in quali si vede se nessuno sceglie
const ABA_COLONNE = {
  figura: ['Figura'], codice: ['Codice', null, ABA_CON_CODICE], descrizione: ['Descrizione'], misure: ['Misure'], quantita: ['Quantità', null, g => g !== 'muri'],
  superficie: ['Superficie', ['porte', 'finestre', 'muri'], ['finestre', 'muri']], lunghezza: ['Lunghezza', ['muri']], lucido: ['Lucido', null, []], note: ['Note']
};
const abaVuole = (chi, g) => (!chi ? true : typeof chi === 'function' ? chi(g) : chi.includes(g));
const ABA_PIENA = { codice: r => r.codice, superficie: r => r.superficie !== undefined, note: r => r.note, figura: () => true, misure: r => r.misure };
// abaColonne(abaco, genere) -> i nomi delle colonne che si vedono. Una colonna che nessuna riga riempie c'è solo se la si chiede
function abaColonne(o, { genere, righe }) {
  const scelte = o.colonne || {}, viste = Object.keys(ABA_COLONNE).filter(c => abaVuole(ABA_COLONNE[c][1], genere) && (scelte[c] ?? abaVuole(ABA_COLONNE[c][2], genere)) && (scelte[c] || !ABA_PIENA[c] || righe.some(ABA_PIENA[c])));
  return viste.length ? viste : ['descrizione'];
}

// ---------- che cosa conta ----------
const abaDentro = (doc, nome, livello = 0) => { const b = doc.blocchi[nome]; return !!b && livello <= 8 && b.oggetti.some(o => o.tipo === 'legenda' || o.tipo === 'abaco' || (o.tipo === 'inserimento' && abaDentro(doc, o.blocco, livello + 1))); };
let abaLegge = false;   // vero mentre un abaco guarda una finestra: per sapere che cosa si vede lì si chiede l'ingombro di tutto, e gli abachi in quel momento non si disegnano
// abaOggetti(doc, abaco) -> { doc, oggetti, manca }: i pezzi sui lucidi accesi, anche se alla scala del disegno non si vedono
function abaOggetti(doc, o) {
  const era = abaLegge;
  abaLegge = true;
  try {
    const visto = legGuarda(doc, o), vede = visto.doc, da = o.da || {}, lucidi = Array.isArray(da.lucidi) && da.lucidi.length ? da.lucidi : null, zona = Array.isArray(da.zona) && da.zona.length === 2 && da.zona.every(ePunto) ? rqDaPunti(da.zona) : null;
    const accesi = new Set(vede.lucidi.filter(l => l.visibile && (!lucidi || lucidi.includes(l.id))).map(l => l.id)), fuori = new Map(), contiene = nome => { if (!fuori.has(nome)) fuori.set(nome, abaDentro(vede, nome)); return fuori.get(nome); };
    const tocca = x => oggettoTocca(vede, x, zona) || (!!x.pos && !oggettoPrimitive(vede, x).length && rqContienePunto(zona, x.pos));
    return { doc: vede, manca: !!visto.manca, oggetti: visto.oggetti.filter(x => (x.tipo === 'inserimento' || ABA_OGGETTI[x.tipo]) && accesi.has(x.lucido) && !(x.tipo === 'inserimento' && contiene(x.blocco)) && (!zona || tocca(x))) };
  } finally { abaLegge = era; }
}
// abaMano(porta) -> 'dx' o 'sx': dove sono le cerniere per chi sta dalla parte in cui l'anta si apre
const abaMano = o => ((o.mano === 'dx') === (o.verso < 0) ? 'dx' : 'sx');
// abaPezzo(doc, oggetto, genere) -> { chiave, codice, diverso, descrizione, misure, largo, alto, ... }: con quale riga si elenca. Pezzi con la stessa chiave stanno insieme.
// La chiave è stabile: a lei si legano note e correzioni. Comincia con il genere; il colore dell'oggetto non conta
function abaPezzo(doc, o, genere) {
  const d = datiVoce(doc, o.colore ? { ...o, colore: undefined } : o), mm = v => (v === undefined || v === null ? '' : Math.round(v * 1000));
  if (o.tipo === 'inserimento') {
    const b = doc.blocchi[o.blocco], k = o.scala === undefined ? 1 : o.scala, suo = k === 1 ? '' : '|' + mm(k), m = b.simbolo ? null : b.misure || abaIngombro(doc, o.blocco);
    return { chiave: d.chiave + suo, codice: b.codice || '', nome: o.blocco, descrizione: d.titolo, misure: m ? m.map(v => misura(v * k)).join(' x ') : '', largo: m ? m[0] * k : 0, alto: m ? m[1] * k : 0, dati: m ? { larghezza: m[0] * k, profondita: m[1] * k } : {} };
  }
  if (!TPL_CAMPI[o.tipo]) return { chiave: d.chiave, codice: '', descrizione: d.titolo + (o.alzate ? ', ' + o.alzate + ' alzate' : ', pendenza ' + misura(o.pendenza) + ' %'), misure: misura(o.larghezza), largo: o.larghezza, alto: 0, dati: { larghezza: o.larghezza } };
  const sua = tplDi(doc, o.tipologia), t = sua && tplOggetto(sua.di) === o.tipo ? sua : undefined, segue = !!t && !!tplDelPezzo(doc, o), campi = o.tipo === 'muro' ? { spessore: o.spessore } : tplCampi(o);
  // ciò che distingue due pezzi oltre alla voce di legenda: le misure in altezza, e con una tipologia quelle che lei non dice
  const oltre = (segue && o.tipo !== 'muro' ? ['altezza', 'davanzale'].filter(k => t.campi[k] === undefined) : o.tipo === 'muro' ? [] : ['altezza', 'davanzale']).filter(k => campi[k] !== undefined).map(k => '|' + k[0] + mm(campi[k])).join('');
  const testo = t && [t.titolo, tplDatiTesto(t.dati)].filter(Boolean).join(', ');
  return { chiave: segue ? 'tipologia:' + t.id + oltre : (t ? 'tipologia:' + t.id + '|' : '') + d.chiave + oltre, codice: t ? t.codice : '', diverso: !!t && !segue, descrizione: segue ? testo : o.tipo === 'muro' ? (t ? t.titolo : d.titolo) : [edilNome(o), t && tplDatiTesto(t.dati)].filter(Boolean).join(', '),
    strati: segue && t.strati ? t.strati.map(detStratoTesto) : [], misure: o.tipo === 'muro' ? misura(o.spessore * 100) : tplMisure(campi), sotto: campi.davanzale === undefined ? '' : 'davanzale ' + misura(campi.davanzale), largo: o.spessore && o.tipo === 'muro' ? o.spessore : o.larghezza, alto: campi.altezza || campi.profondita || 0, dati: campi, note: t && t.dati && t.dati.note !== undefined ? String(t.dati.note) : '', altri: (t && t.dati) || {} };
}
// l'ingombro di un blocco del disegno che non dice le sue misure
function abaIngombro(doc, nome) { const r = abaRiquadro(TIPI.inserimento.primitive({ tipo: 'inserimento', blocco: nome, pos: [0, 0], angolo: 0, scala: 1 }, { ...doc, scala: 50 })); return rqEVuoto(r) ? null : [r.x2 - r.x1, r.y2 - r.y1]; }
const abaRiquadro = prim => prim.reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto());

// abaTabelle(doc, abaco, { nascoste }) -> { doc, manca, tabelle: [{ genere, titolo, righe, senza }] }: le righe come si vedono, nell'ordine scelto.
// Di ogni riga: chiave, codice, diverso, descrizione, letta (prima delle correzioni), misure, quantita, superficie, lunghezza, lucidi, note, mano, o (il primo pezzo).
// senza: quanti pezzi visibili non hanno codice. Con nascoste: true ci sono anche le righe nascoste a mano
function abaTabelle(doc, o, { nascoste = false } = {}) {
  const visto = abaOggetti(doc, o), voluti = abaGeneriDi(o), per = new Map(voluti.map(g => [g, new Map()])), correzioni = o.correzioni || {};
  for (const x of visto.oggetti) {
    const g = abaGenere(visto.doc, x), righe = per.get(g);
    if (!righe) continue;
    const p = abaPezzo(visto.doc, x, g);
    if (!righe.has(p.chiave)) righe.set(p.chiave, { ...p, o: x, pezzi: [] });
    righe.get(p.chiave).pezzi.push(x);
  }
  const tabelle = [...per].map(([genere, righe]) => {
    const fatte = [...righe.values()].map(({ pezzi, ...r }) => {
      const c = correzioni[r.chiave] || {}, alte = pezzi.every(x => x.altezza > 0), muro = genere === 'muri', mani = genere === 'porte' && (r.o.anta || 'battente') === 'battente' ? pezzi.map(abaMano) : [];
      return { ...r, letta: r.descrizione, descrizione: c.descrizione || r.descrizione, note: c.note !== undefined ? c.note : r.note || '', nascosta: c.nascosta === true, quantita: pezzi.length,
        ...(muro ? { lunghezza: legSomma(pezzi, x => legLunghezza(visto.doc, x)) } : {}), ...(ABA_COLONNE.superficie[1].includes(genere) && alte ? { superficie: legSomma(pezzi, x => (muro ? legLunghezza(visto.doc, x) : x.larghezza) * x.altezza) } : {}),
        mano: ['dx', 'sx'].map(m => [m, mani.filter(x => x === m).length]).filter(([, n]) => n).map(([m, n]) => n + ' ' + m).join(', '), versoMano: mani.filter(x => x === 'dx').length * 2 > mani.length ? 'dx' : 'sx',
        lucidi: [...new Set(pezzi.map(x => x.lucido))].map(id => docLucido(visto.doc, id).nome) };
    }).filter(r => nascoste || !r.nascosta);
    const testo = (a, b) => a.localeCompare(b, 'it', { numeric: true }), conCodice = ABA_CON_CODICE.includes(genere), misure = (a, b) => a.largo - b.largo || a.alto - b.alto;
    fatte.sort(o.ordina === 'misura' ? (a, b) => misure(a, b) || testo(a.letta, b.letta) : (a, b) => (conCodice ? (b.codice ? 1 : 0) - (a.codice ? 1 : 0) || testo(a.codice, b.codice) || (a.diverso ? 1 : 0) - (b.diverso ? 1 : 0) : 0) || testo(a.letta, b.letta) || misure(a, b));
    return { genere, titolo: ABA_GENERI.find(x => x[0] === genere)[1], righe: fatte, senza: conCodice ? legSomma(fatte.filter(r => !r.codice && !r.nascosta), r => r.quantita) : 0 };
  });
  return { doc: visto.doc, manca: visto.manca, tabelle: tabelle.filter(t => t.righe.length) };
}

// ---------- figure ----------
// Una figura è in millimetri di carta, con l'origine in basso a sinistra: { prim, largo, alto, netto: [largo, alto] senza le quote }.
const ABA_SCALE = [5, 10, 20, 25, 50, 100, 200, 500, 1000];
const abaMossi = (prim, k, p) => libPrimMosse(prim, 1, k, 0, p).map(x => (x.isole ? { ...x, isole: x.isole.map(i => ({ ...i, punti: i.punti.map(q => [p[0] + q[0] * k, p[1] + q[1] * k]) })) } : x));
const abaLinea = (penna, ...c) => ({ p: 'linea', punti: libCoppie(c), penna });
const abaRett = (x, y, w, h, penna) => ({ p: 'linea', chiusa: true, punti: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], penna });
// una quota: da a a b in orizzontale (sotto) o in verticale (a sinistra), con i tratti obliqui
function abaQuota(da, a, fuori, testo, h, verticale) {
  const q = (s, d) => (verticale ? [d, s] : [s, d]), t = h * 0.35, linea = (p, q) => ({ p: 'linea', punti: [p, q], penna: 0.13 }), m = (da + a) / 2;
  return [linea(q(da - t, fuori), q(a + t, fuori)), ...[da, a].flatMap(s => [linea(q(s, fuori - t), q(s, fuori + h)), { p: 'linea', punti: [[q(s, fuori)[0] - t, q(s, fuori)[1] - t], [q(s, fuori)[0] + t, q(s, fuori)[1] + t]], penna: 0.25 }]),
    verticale ? { p: 'testo', pos: [fuori - h * 0.4, m], testo, h, angolo: 90, all: 'centro' } : { p: 'testo', pos: [m, fuori - h * 1.45], testo, h, angolo: 0, all: 'centro' }];
}
// abaAnta: un'anta in prospetto fra x1 e x2. Le linee dell'apertura hanno la base sulle cerniere; continue: si apre verso chi guarda
function abaAnta(x1, x2, y1, y2, { apre, cerniere = 'sx', vetro = 0, maniglia }) {
  const m = (x1 + x2) / 2, n = (y1 + y2) / 2, v = vetro, a = [x1 + v, x2 - v, y1 + v, y2 - v], [c, d] = cerniere === 'dx' ? [a[1], a[0]] : [a[0], a[1]], freccia = (x2 - x1) * 0.28, verso = cerniere === 'dx' ? 1 : -1, prim = [abaRett(x1, y1, x2 - x1, y2 - y1, 0.18)];
  if (v && x2 - x1 > 3 * v) prim.push(abaRett(x1 + v, y1 + v, x2 - x1 - 2 * v, y2 - y1 - 2 * v, 0.13));
  if (/scorr|scompar/.test(apre)) prim.push(abaLinea(0.18, m - freccia * verso, n, m + freccia * verso, n), abaLinea(0.18, m + (freccia - 1) * verso, n + 0.6, m + freccia * verso, n, m + (freccia - 1) * verso, n - 0.6));
  else if (/fiss/.test(apre)) prim.push(abaLinea(0.18, m - 1, n, m + 1, n), abaLinea(0.18, m, n - 1, m, n + 1));
  else {
    if (!/vasist/.test(apre)) prim.push(abaLinea(0.13, c, a[2], d, n, c, a[3]));
    if (/vasist|ribalt/.test(apre)) prim.push(abaLinea(0.13, a[0], a[2], m, a[3], a[1], a[2]));
    if (maniglia) { const x = (cerniere === 'dx' ? x1 : x2) + (cerniere === 'dx' ? 0.8 : -0.8); prim.push(abaLinea(0.25, x, maniglia, x + (cerniere === 'dx' ? 1 : -1), maniglia)); }
  }
  return prim;
}
// abaQuanteAnte(apertura, dati liberi della tipologia) -> quante ante ha: quelle scritte, o quelle che il disegno ricava dalla larghezza
function abaQuanteAnte(o, altri = {}) {
  const scritte = Math.round(Number(String(altri.ante || '').replace(',', '.'))), anta = o.anta || 'battente';
  return o.tipo === 'finestra' ? (scritte >= 1 && scritte <= 12 ? scritte : o.larghezza <= 0.9 ? 1 : o.larghezza <= 2.4 ? 2 : Math.ceil(o.larghezza / 1.2)) : anta === 'doppia' || (anta === 'scorrevole' && o.vetrata) ? 2 : 1;
}
// abaProspetto(pezzo, scala, mano) -> i segni di una porta o di una finestra vista dalla parte in cui si apre. I dati liberi "ante" e "apertura" della
// tipologia di una finestra (scorrevole, fissa, vasistas, anta a ribalta) vincono sul numero di ante che il disegno ricava dalla larghezza
function abaProspetto({ o, altri = {} }, S, mano) {
  const k = 1000 / S, L = o.larghezza * k, H = o.altezza * k, finestra = o.tipo === 'finestra', e = Math.min(0.05 * k, L / 8), vetro = finestra || o.vetrata ? Math.min(0.07 * k, L / 8) : 0;
  const anta = finestra ? String(altri.apertura || 'battente').toLowerCase() : o.anta || 'battente', ante = abaQuanteAnte(o, altri);
  const prim = [abaRett(0, 0, L, H, 0.35)], larga = (L - 2 * e) / ante, y = finestra ? e : 0;
  for (let i = 0; i < ante; i++) prim.push(...abaAnta(e + larga * i, e + larga * (i + 1), y, H - e, { apre: anta, vetro, cerniere: ante === 1 ? mano : i * 2 < ante ? 'sx' : 'dx', maniglia: finestra ? y + (H - e - y) / 2 : i ? 0 : Math.min(1.05 * k, H * 0.6) }));
  if (!finestra) prim.push(abaLinea(0.35, -2, 0, L + 2, 0));
  return prim;
}
// la pianta in un pezzo del suo muro: l'anta si apre verso il basso, cioè verso chi guarda il prospetto
function abaPianta(doc, { o }, S, mano) {
  const L = o.larghezza, suo = edilOspite(doc, o).muro, t = o.tipo === 'finestra' ? o.spessore : Math.min(0.6, suo ? suo.t : 0.1), lato = o.tipo === 'porta' && ['scorrevole', 'scomparsa'].includes(o.anta) && !(o.vetrata && o.anta === 'scorrevole') ? L + 0.08 : 0, [a, b] = mano === 'dx' ? [0.15, Math.max(0.15, lato)] : [Math.max(0.15, lato), 0.15];
  const pezzi = [{ id: 'm', tipo: 'muro', lucido: o.lucido, da: [-a, 0], a: [L + b, 0], spessore: t, filo: 'asse' }, { ...o, id: 'o', angolo: 0, muro: 'm', pos: [mano === 'dx' ? L : 0, 0], ...(o.tipo === 'porta' ? { mano, verso: -1 } : { pos: [0, 0] }) }];
  const finto = { ...doc, scala: S, oggetti: pezzi };
  return pezzi.flatMap((x, i) => TIPI[x.tipo].primitive(x, finto).map(p => (i ? p : { ...p, penna: 0.25 })));
}
// abaFigura(doc, riga, genere, scala, quanto, h) -> la figura di una riga, null se non c'è niente da disegnare. quanto: l'altezza massima chiesta, h: l'altezza delle quote
function abaFigura(doc, r, genere, S, quanto, h) {
  const { o } = r, k = 1000 / S, finto = { ...doc, scala: S };
  let prim;
  if (o.tipo === 'porta' || o.tipo === 'finestra') {
    const mano = o.tipo === 'porta' && !['battente', 'doppia', undefined].includes(o.anta) ? 'sx' : r.versoMano, pianta = abaMossi(abaPianta(doc, r, S, mano), k, [0, 0]), q = abaRiquadro(pianta), L = o.larghezza * k, fuori = h * 1.3;
    if (!(o.altezza > 0)) { const sotto = q.y1 - fuori; prim = [...pianta, ...abaQuota(0, L, sotto, misura(o.larghezza), h)]; return abaMessa(prim, [q.x2 - q.x1, q.y2 - q.y1]); }
    const H = o.altezza * k, x = L + 3.5 - q.x1, tutte = [...abaProspetto(r, S, mano), ...abaQuota(0, L, -fuori, misura(o.larghezza), h), ...abaQuota(0, H, -fuori - (o.tipo === 'porta' ? 1 : 0), misura(o.altezza), h, true), ...abaMossi(pianta, 1, [x, H / 2 - (q.y1 + q.y2) / 2])];
    return abaMessa(tutte, [x + q.x2, Math.max(H, q.y2 - q.y1)]);
  }
  if (o.tipo === 'muro') { const m = { ...o, id: 'm', da: [0, 0], a: [quanto * 1.3 / k, 0], filo: 'asse', arco: undefined, rovescio: undefined }; prim = TIPI.muro.primitive(m, { ...finto, oggetti: [m] }).map(p => (p.riempi || p.penna ? p : { ...p, penna: 0.25 })); }
  else prim = TIPI[o.tipo].primitive({ ...o, pos: [0, 0], angolo: 0, ...(o.specchio ? { specchio: undefined } : {}) }, finto);
  if (!prim.length) return null;
  const fatta = abaMessa(abaMossi(prim, k, [0, 0]));
  return { ...fatta, netto: [fatta.largo, o.tipo === 'muro' ? fatta.alto * 1.1 : fatta.alto] };
}
// porta una figura con l'angolo in basso a sinistra in 0, 0
function abaMessa(prim, netto) { const r = abaRiquadro(prim); return { prim: abaMossi(prim, 1, [-r.x1, -r.y1]), largo: r.x2 - r.x1, alto: r.y2 - r.y1, netto: netto || [r.x2 - r.x1, r.y2 - r.y1] }; }
// abaFigure(doc, tabella, quanto, h) -> { scala, figure }: tutte alla stessa scala, la più grande che le fa stare
function abaFigure(doc, { genere, righe }, quanto, h) {
  let figure = [], S;
  for (S of ABA_SCALE) { figure = []; if (righe.every(r => { const f = abaFigura(doc, r, genere, S, quanto, h); figure.push(f); return !f || (f.netto[1] <= quanto + 0.01 && f.netto[0] <= quanto * 2 + 0.01); })) break; }
  return { scala: S, figure: righe.map((r, i) => (figure.length === righe.length ? figure[i] : abaFigura(doc, r, genere, S, quanto, h))) };
}

// ---------- disegno ----------
const ABA_TITOLO_MISURE = { porte: 'L x H, m', finestre: 'L x H, m', muri: 'Spess., cm', pilastri: 'Sezione, m' };
const abaTestata = (c, genere, scala) => ({ figura: '1:' + scala, misure: ABA_TITOLO_MISURE[genere] || 'Misure, m', quantita: 'N.', superficie: 'Sup., m²', lunghezza: 'Lungh., m' }[c] || ABA_COLONNE[c][0]);
// abaCella(colonna, riga) -> i testi di una cella, uno per capoverso
const abaCella = (c, r) => ({ codice: () => [(r.codice || r.nome || '') + (r.diverso ? ' *' : '')], descrizione: () => [r.descrizione, ...(r.strati || []), r.mano && 'Mano: ' + r.mano], misure: () => [r.misure, r.sotto], quantita: () => [String(r.quantita)],
  superficie: () => [r.superficie === undefined ? '' : misura(r.superficie)], lunghezza: () => [misura(r.lunghezza)], lucido: () => [r.lucidi.join(', ')], note: () => [r.note] }[c] || (() => []))().filter(Boolean);
const ABA_NUMERI = ['quantita', 'superficie', 'lunghezza'];
// abaPiede(abaco, tabelle) -> le righe sotto la tabella: come si leggono i prospetti, che cosa vuol dire l'asterisco, quanti pezzi non hanno codice
function abaPiede(o, tabelle) {
  const si = (c, fn) => tabelle.some(t => fn(t) && abaColonne(o, t).includes(c)), righe = [], senza = tabelle.filter(t => t.senza);
  if (si('figura', t => ['porte', 'finestre'].includes(t.genere) && t.righe.some(r => r.o.altezza > 0))) righe.push('Prospetti visti dalla parte in cui l\'anta si apre');
  if (si('descrizione', t => t.righe.some(r => r.mano))) righe.push('Mano dx: cerniere a destra, stando dalla parte in cui l\'anta si apre');
  if (si('codice', t => t.righe.some(r => r.diverso))) righe.push('* Modificato a mano: misure diverse da quelle della sua tipologia');
  if (senza.length) righe.push('Senza codice: ' + senza.map(t => tplConta(Object.keys(ABA_OGGETTI).find(k => ABA_OGGETTI[k] === t.genere), t.senza)).join(', '));
  return righe;
}
// abaDisegno(doc, abaco) -> le primitive. Come nella legenda il conto è in millimetri di carta con l'origine in alto a sinistra
function abaDisegno(doc, o) {
  if (abaLegge) return [];
  const mm = legMm(doc, 1), metti = (x, y) => [o.pos[0] + x * mm, o.pos[1] - y * mm], h = o.testo, aria = h * 0.75, passo = h * 1.55, alta = h * 2.3, prim = [];
  const scrivi = (testo, x, y, alto = h, all = 'sx') => prim.push({ p: 'testo', pos: metti(x, y), testo, h: alto * mm, angolo: 0, all });   // y: la linea di base
  const linea = (penna, x1, y1, x2, y2) => prim.push({ p: 'linea', punti: [metti(x1, y1), metti(x2, y2)], penna, tipoLinea: 'continua' }), { doc: vede, tabelle, manca } = abaTabelle(doc, o);
  // le colonne con lo stesso nome sono larghe uguali in tutte le tabelle; ciò che avanza va alla descrizione
  const MASSIMI = { descrizione: h * 28, note: h * 18, lucido: h * 14 }, larghe = {}, fatte = tabelle.map(t => {
    const colonne = abaColonne(o, t), f = colonne.includes('figura') ? abaFigure(vede, t, o.figura, h * 0.8) : null;
    for (const c of colonne) {
      const quanto = c === 'figura' ? Math.max(...f.figure.map(x => (x ? x.largo : 0))) : Math.min(MASSIMI[c] || Infinity, Math.max(0, ...t.righe.flatMap(r => abaCella(c, r)).map(x => carLargo(x, h)), ABA_NUMERI.includes(c) ? carLargo(misura(legSomma(t.righe, r => r[c] || 0), c === 'quantita' ? 0 : 2), h) : 0));
      larghe[c] = Math.max(larghe[c] || 0, quanto + aria * 2, carLargo(abaTestata(c, t.genere, f ? f.scala : 0), h * 0.85) + aria * 2);
    }
    return { ...t, colonne, f };
  });
  const somma = colonne => legSomma(colonne, c => larghe[c]), flessibile = colonne => (colonne.includes('descrizione') ? 'descrizione' : colonne.includes('note') ? 'note' : colonne[colonne.length - 1]);
  const serve = Math.max(0, ...fatte.map(t => somma(t.colonne))), minima = Math.max(0, ...fatte.map(t => { const x = flessibile(t.colonne); return somma(t.colonne) - larghe[x] + Math.min(larghe[x], h * 10); }));
  const tutta = fatte.length ? (o.larghezza > 0 ? Math.max(minima, o.larghezza) : serve) : h * 30;
  let y = 0;
  if (o.titolo) { for (const riga of legRighe(o.titolo, h * 1.6, tutta)) { scrivi(riga, 0, y + h * 1.6, h * 1.6); y += h * 2.5; } y += h * 0.7; }
  if (!fatte.length) scrivi(manca ? 'La finestra da leggere non c\'è più' : 'Nessun pezzo nel disegno', 0, y + h);
  fatte.forEach((t, n) => {
    if (n) y += h * 2;
    const flette = flessibile(t.colonne), largo = c => larghe[c] + (c === flette ? tutta - somma(t.colonne) : 0), posti = [];
    t.colonne.reduce((x, c) => { posti.push([c, x, largo(c)]); return x + largo(c); }, 0);
    const cima = y, testo = (c, x, l, scritto, base, alto = h) => (ABA_NUMERI.includes(c) ? scrivi(scritto, x + l - aria, base, alto, 'dx') : c === 'figura' ? scrivi(scritto, x + l / 2, base, alto, 'centro') : scrivi(scritto, x + aria, base, alto));
    prim.push({ p: 'linea', chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna', punti: [metti(0, y), metti(tutta, y), metti(tutta, y + h * 2.7), metti(0, y + h * 2.7)] });
    scrivi(t.titolo, aria, y + h * 1.95, h * 1.2);
    y += h * 2.7; linea(0.25, 0, y, tutta, y);
    const testa = y;
    for (const [c, x, l] of posti) testo(c, x, l, abaTestata(c, t.genere, t.f ? t.f.scala : 0), y + alta / 2 + h * 0.43, h * 0.85);
    y += alta; linea(0.25, 0, y, tutta, y);
    t.righe.forEach((r, i) => {
      const celle = posti.map(([c, x, l]) => [c, x, l, c === 'figura' ? [] : abaCella(c, r).flatMap(s => (ABA_NUMERI.includes(c) ? [s] : legRighe(s, h, l - aria * 2)))]), f = t.f && t.f.figure[i];
      const corpo = Math.max(f ? f.alto + aria * 2 : 0, ...celle.map(([, , , righe]) => (righe.length - 1) * passo + h + aria * 2.2)), mezzo = y + corpo / 2;
      for (const [c, x, l, righe] of celle) {
        if (c === 'figura' && f) { const s = oggettoStile(vede, r.o), p = metti(x + (l - f.largo) / 2, mezzo + f.alto / 2); for (const q of abaMossi(f.prim, mm, p)) prim.push(q.p === 'testo' ? q : { ...q, penna: q.penna || Math.min(0.35, s.penna), colore: q.colore || s.colore }); }
        righe.forEach((s, j) => testo(c, x, l, s, mezzo - (righe.length - 1) * passo / 2 + h / 2 + j * passo));
      }
      y += corpo;
      if (i + 1 < t.righe.length) linea(0.13, 0, y, tutta, y);
    });
    const numeri = posti.filter(([c]) => ABA_NUMERI.includes(c) && t.righe.some(r => r[c] !== undefined));
    if (o.totali && t.righe.length > 1 && numeri.length) {
      linea(0.25, 0, y, tutta, y);
      const base = y + alta / 2 + h / 2, prima = posti.find(([c]) => c !== 'figura' && !ABA_NUMERI.includes(c));
      if (prima) scrivi('Totale', prima[1] + aria, base);
      for (const [c, x, l] of numeri) testo(c, x, l, misura(legSomma(t.righe, r => r[c] || 0), c === 'quantita' ? 0 : 2), base);
      y += alta;
    }
    for (const [, x] of posti.slice(1)) linea(0.13, x, testa, x, y);
    prim.push({ p: 'linea', chiusa: true, punti: [metti(0, cima), metti(tutta, cima), metti(tutta, y), metti(0, y)], penna: 0.35, tipoLinea: 'continua' });
  });
  if (fatte.length) y += h * 0.9;
  for (const riga of abaPiede(o, fatte).flatMap(r => legRighe(r, h * 0.85, tutta))) { scrivi(riga, 0, y + h * 0.85, h * 0.85); y += h * 1.5; }
  return prim;
}

tipoOggetto({
  nome: 'abaco', titolo: 'Abaco', plurale: 'Abachi', senzaLegenda: true,
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, titolo: { tipo: 'testo', titolo: 'Titolo', predefinito: 'Abaco' }, ordina: { tipo: 'testo', titolo: 'Ordine', predefinito: 'codice', scelte: () => ABA_ORDINI }, totali: { tipo: 'booleano', titolo: 'Totali', predefinito: true },
    testo: { tipo: 'numero', titolo: 'Testi (mm carta)', predefinito: 2 }, figura: { tipo: 'numero', titolo: 'Figure (mm carta)', predefinito: 24 }, larghezza: { tipo: 'numero', titolo: 'Larghezza (mm carta), 0 quanto serve', predefinito: 0 } },
  // legge tutto il disegno: non dichiara "dipende". Misure impossibili si riportano entro limiti che si possono disegnare
  primitive: (o, doc) => (doc ? abaDisegno(doc, { ...o, testo: legFra(o.testo, 0.5, 50), figura: legFra(o.figura, 5, 200), larghezza: legFra(o.larghezza, 0, 2000) }) : []),
  agganci: o => [{ tipo: 'inserimento', p: o.pos }]
});
const ABA_ORDINI = ['codice', 'misura'];
// ciò che spiega il disegno non lo delimita e non lo taglia, come la legenda
if (typeof DIS_NON_CONTORNO !== 'undefined') { DIS_NON_CONTORNO.push('abaco'); MOD_NON_LIMITI.push('abaco'); AGG_MUTI.push('abaco'); }

// ---------- CSV per il foglio di calcolo italiano ----------
// abaCsv(doc, abaco) -> il testo del file: punto e virgola, virgola decimale, UTF-8 con la sua firma. Una riga per pezzo, tutte le colonne, senza totali
// perché non si sommino due volte. Le righe nascoste restano fuori
const ABA_CSV = ['Genere', 'Codice', 'Diverso dalla tipologia', 'Descrizione', 'Larghezza (m)', 'Altezza (m)', 'Profondità (m)', 'Spessore (cm)', 'Davanzale (m)', 'Mano', 'Quantità', 'Superficie (m²)', 'Lunghezza (m)', 'Lucido', 'Note'];
function abaCsv(doc, o) {
  const testo = s => { const t = String(s || '').replace(/^(?=[=+@-])/, '\''); return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }, n = v => (v === undefined ? '' : misura(v));   // un apice davanti a ciò che il foglio leggerebbe come formula
  const righe = abaTabelle(doc, o).tabelle.flatMap(t => t.righe.map(r => [testo(t.titolo), testo(r.codice || r.nome), r.diverso ? 'sì' : '', testo([r.descrizione, ...(r.strati || [])].join('; ')), n(r.dati.larghezza), n(r.dati.altezza), n(r.dati.profondita), n(r.dati.spessore === undefined ? undefined : r.dati.spessore * 100), n(r.dati.davanzale), testo(r.mano), r.quantita, n(r.superficie), n(r.lunghezza), testo(r.lucidi.join(', ')), testo(r.note)]));
  return '\uFEFF' + [ABA_CSV, ...righe].map(r => r.join(';')).join('\r\n') + '\r\n';
}
