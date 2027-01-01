// MODELLO DELL'EDIFICIO, TERZA PARTE: la descrizione, un JSON breve in metri che dice un edificio intero. Motore, senza pagina (prove/modello.test.mjs).
//   mdlTraduci(descrizione) -> { comandi, dove, errori }   l'elenco di comandi che lo disegna (contratti, H6), e per ognuno da che punto della descrizione viene
// La descrizione usa le misure dell'edificio, le stesse per ogni piano: la traduzione mette le piante una accanto all'altra e dà a ogni piano zona e origine.
// Il perimetro è sul filo esterno; i muri interni sono sull'asse. Ciò che non si riconosce è un errore, mai un silenzio.

// le chiavi ammesse, con ciò che vogliono dire: è anche il testo che il motore da terminale dà a chi scrive (motore/istruzioni.js)
const MDL_FORMA = {
  '': { nome: 'come si chiama il disegno', scalaDisegno: 'la scala delle piante: 50 o 100', muri: 'esterno, interno e solaio: uno spessore, oppure il nome di una stratigrafia della libreria', pianta: '[larghezza, profondità] di un rettangolo da 0;0, oppure i punti del filo esterno', piani: 'dal basso in alto', scale: 'le scale fra un piano e quello sopra', tetto: 'uno, o un elenco', viste: 'i disegni da ricavare, in fila sotto alle piante: ["prospetti", "assonometria"], oppure "sud", "nord", "est", "ovest"', sezioni: 'le linee di taglio; ognuna dà il suo disegno' },
  muri: { esterno: '0.35', interno: '0.10', solaio: '0.30' },
  piani: { nome: 'Piano terra', codice: 'PT, P1, S1: se manca lo sceglie il programma', quota: 'pavimento finito; se manca, sopra il piano di sotto', altezza: 'netta, da pavimento a soffitto; 2.70 se manca', come: 'nome o codice di un piano precedente: prende da lui tutto ciò che qui non c\'è scritto',
    pianta: 'se diversa da quella dell\'edificio', interni: 'i muri interni: ognuno un elenco di punti sull\'asse, oppure { punti, spessore, altezza }', aperture: 'porte e finestre', pilastri: '{ a, larghezza, profondita, forma, angolo, altezza }', travi: '{ da, a, larghezza, altezza, quota }',
    vani: '{ "Soggiorno": [x, y] } con il punto in cui va la scritta, oppure [{ nome, a }] se due hanno lo stesso nome', arredi: 'blocchi della libreria', fori: 'vuoti nel solaio su cui si cammina: elenchi di punti. Quelli delle scale si aprono da soli', solaio: 'false se il piano non ha un pavimento suo', comandi: 'altri comandi di un elenco, per esempio le quote, con i punti nelle misure dell\'edificio' },
  aperture: { muro: '"sud", "est", "nord" o "ovest" per il perimetro; "lato 3" per il terzo lato della pianta; un numero per un muro interno, da 0; [0, 1] per il secondo tratto del primo muro interno', a: 'distanza del bordo più vicino: da ovest per sud e nord, da sud per est e ovest, altrimenti dal primo punto del muro', larghezza: '', altezza: '', davanzale: 'solo finestre',
    tipo: 'finestra, porta, portafinestra o vano', anta: 'battente, doppia, scorrevole, scomparsa', mano: 'sx o dx', lato: 'un punto dalla parte in cui apre', tipologia: 'un codice del disegno' },
  arredi: { blocco: 'nome nella libreria', a: '[x, y]', angolo: 'un blocco da parete a 0 ha il muro a sud, a 90 a est, a 180 a nord, a 270 a ovest', aggancia: 'true lo appoggia al muro più vicino e lo gira da solo', specchio: '' },
  scale: { piano: 'da quale piano parte', a: 'il mezzo della prima alzata; per la chiocciola il centro', angolo: 'dove si sale', forma: 'dritta, pianerottolo, elle, u, elle-ventaglio, u-ventaglio, chiocciola', larghezza: '', altezza: 'se manca, fino al pavimento di sopra', alzate: '', pedata: '', prima: 'alzate prima della svolta', pozzo: '', svolta: 'sx o dx' },
  sezioni: { da: '[x, y] di un capo della linea, fuori dai muri', a: '[x, y] dell\'altro capo', guarda: 'un punto dalla parte verso cui si guarda', nome: 'A, B: se manca, il primo libero' },
  tetto: { forma: 'piano o falde', pendenza: 'in percento', timpani: 'corti per due falde, o nord, est, sud, ovest', sporto: '', spessore: '', parapetto: 'quanto sale', muretto: 'quanto è spesso', quota: '', pianta: 'se diversa', piano: 'se non è l\'ultimo' }
};
const MDL_ESEMPIO = { nome: 'Casa di prova', muri: { esterno: 0.35, interno: 0.1, solaio: 0.3 }, pianta: [10, 8],
  piani: [
    { nome: 'Piano terra', altezza: 2.7, interni: [[[6, 0], [6, 8]], [[6, 3], [10, 3]]],
      aperture: [{ muro: 'sud', a: 2.9, larghezza: 2.4, altezza: 2.2, tipo: 'portafinestra' }, { muro: 'nord', a: 2, larghezza: 1.4, altezza: 1.4, davanzale: 0.9 }, { muro: 'est', a: 1, larghezza: 1.2, altezza: 1.4, davanzale: 0.9 }, { muro: 0, a: 1, larghezza: 0.8, altezza: 2.1, tipo: 'porta', lato: [7, 1.4] }, { muro: 0, a: 6, larghezza: 0.9, tipo: 'vano', altezza: 2.1 }],
      vani: { Soggiorno: [3, 4], Studio: [8, 1.5], Scala: [8, 7.25] } },
    { nome: 'Piano primo', come: 'Piano terra', aperture: [{ muro: 'sud', a: 2, larghezza: 1.4, altezza: 1.4, davanzale: 0.9 }, { muro: 0, a: 1, larghezza: 0.8, altezza: 2.1, tipo: 'porta', lato: [7, 1.4] }, { muro: 0, a: 6, larghezza: 0.8, altezza: 2.1, tipo: 'porta', lato: [5, 6.4] }], vani: { Camera: [3, 4], Bagno: [8, 1.5], Disimpegno: [8, 7.25] } }
  ],
  scale: [{ piano: 'Piano terra', a: [6.75, 3.9], angolo: 90, forma: 'u', larghezza: 1, pedata: 0.27, svolta: 'dx' }],
  tetto: { forma: 'falde', pendenza: 35, timpani: 'corti', sporto: 0.5 },
  viste: ['prospetti'], sezioni: [{ da: [-1, 4.5], a: [11, 4.5], guarda: [5, 8] }] };

const mdlOggettoPiano = v => !!v && typeof v === 'object' && !Array.isArray(v);
const mdlEDescrizione = dati => mdlOggettoPiano(dati) && Array.isArray(dati.piani);
const MDL_BORDO = 3;   // quanto la zona di un piano va oltre la pianta: ci stanno le quote
function mdlTraduci(d) {
  const comandi = [], dove = [], errori = [], sbaglia = (qui, testo) => errori.push({ n: 0, nome: '', comando: '', dove: qui, testo });
  const metti = (qui, comando, argomenti, nome) => { comandi.push({ ...(nome ? { nome } : {}), comando, argomenti: Object.fromEntries(Object.entries(argomenti).filter(([, v]) => v !== undefined)) }); dove.push(qui); };
  const numero = Number.isFinite, punto = ePunto;
  // chiavi(oggetto, forma, dove): ogni chiave che la forma non conosce è un errore
  const chiavi = (o, forma, qui) => { if (!mdlOggettoPiano(o)) { sbaglia(qui, 'deve essere un oggetto { ... }'); return false; } for (const k of Object.keys(o)) if (!Object.hasOwn(MDL_FORMA[forma], k)) sbaglia(qui, '"' + k + '" non si conosce. Vanno: ' + Object.keys(MDL_FORMA[forma]).join(', ')); return true; };
  const elenco = (v, qui) => { if (v === undefined || v === null) return []; if (Array.isArray(v)) return v; sbaglia(qui, 'deve essere un elenco [ ... ]'); return []; };
  const pianta = (v, qui) => {
    const giro = Array.isArray(v) && v.length === 2 && v.every(n => numero(n) && n > 0) ? [[0, 0], [v[0], 0], [v[0], v[1]], [0, v[1]]] : v;
    if (!Array.isArray(giro) || giro.length < 3 || !giro.every(punto) || mdlArea(giro) < 0.01) { sbaglia(qui, 'serve [larghezza, profondità], oppure almeno tre punti [[x, y], ...]'); return null; }
    return giro;
  };
  const fine = () => ({ comandi, dove, errori });
  chiavi(d, '', 'descrizione');
  const muri = { esterno: 0.35, interno: 0.1, solaio: MDL_SOLAIO, ...(mdlOggettoPiano(d.muri) ? d.muri : {}) };
  if (d.muri !== undefined) chiavi(d.muri, 'muri', 'muri');
  // spesso('esterno') -> la misura; di(...) -> gli argomenti del comando: spessore oppure tipologia
  const spesso = k => { const v = muri[k]; if (numero(v) && v > 0) return v; const c = typeof v === 'string' && libChiave(v), p = c && Object.hasOwn(TPL_PRONTE, c) && tplPronta(c); if (p) return tplSpessore(p); sbaglia('muri, ' + k, 'serve uno spessore in metri, o il nome di una stratigrafia della libreria'); return 0.3; };
  const misure = { esterno: spesso('esterno'), interno: spesso('interno'), solaio: spesso('solaio') }, di = k => (typeof muri[k] === 'string' ? { tipologia: muri[k] } : { spessore: muri[k] });
  if (!d.piani.length) sbaglia('piani', 'serve almeno un piano');
  const base = d.pianta !== undefined ? pianta(d.pianta, 'pianta') : null, piani = [];
  // prima i piani con ciò che ereditano, le quote e le piante: la zona è la stessa per tutti
  d.piani.forEach((p, i) => {
    const qui = 'piani ' + (i + 1) + (p && p.nome ? ' (' + p.nome + ')' : '');
    if (!chiavi(p, 'piani', qui)) return;
    const prima = piani[piani.length - 1], modello = p.come === undefined ? null : piani.find(x => [x.nome, x.codice].some(n => n && libChiave(n) === libChiave(String(p.come))));
    if (p.come !== undefined && !modello) sbaglia(qui + ', come', 'nessun piano precedente si chiama "' + p.come + '"');
    const { nome: _n, codice: _c, quota: _q, qui: _d, giro: _g, ...eredita } = modello || {}, x = { ...eredita, ...p, qui };
    for (const k of ['quota', 'altezza']) if (x[k] !== undefined && (!numero(x[k]) || (k === 'altezza' && !(x[k] > 0)))) { sbaglia(qui + ', ' + k, 'serve un numero in metri'); delete x[k]; }
    x.altezza = x.altezza || MDL_ALTEZZA;
    if (x.quota === undefined) x.quota = prima ? edilTondo(prima.quota + prima.altezza + misure.solaio) : 0;
    x.codice = p.codice || mdlCodice(piani, x.quota); x.nome = p.nome || mdlTitolo(x.codice) || x.codice;
    if (prima && x.quota < prima.quota + 0.01) sbaglia(qui + ', quota', 'i piani vanno dal basso in alto: ' + misura(x.quota) + ' non sta sopra ' + misura(prima.quota));
    x.giro = x.pianta !== undefined ? pianta(x.pianta, qui + ', pianta') : base;
    if (!x.giro && !(d.pianta !== undefined || x.pianta !== undefined)) sbaglia(qui, 'manca la pianta: [larghezza, profondità] o i punti del filo esterno');
    if (x.giro) piani.push(x);
  });
  if (!piani.length) return fine();
  const rq = rqDaPunti(piani.flatMap(p => p.giro)), passo = rq.x2 - rq.x1 + 2 * MDL_BORDO + 1, trova = nome => piani.find(x => [x.nome, x.codice].some(n => libChiave(n) === libChiave(String(nome))));
  piani.forEach((p, i) => { p.o = [edilTondo(passo * i), 0]; });
  piani.forEach((p, i) => mdlTraduciPiano(p, i, { rq, misure, di, metti, sbaglia, chiavi, elenco, scale: d.scale }));
  // le scale, e il foro nel solaio a cui arrivano
  elenco(d.scale, 'scale').forEach((s, i) => {
    const qui = 'scale ' + (i + 1);
    if (!chiavi(s, 'scale', qui)) return;
    const da = s.piano === undefined ? piani[0] : trova(s.piano), sopra = da && piani[piani.indexOf(da) + 1];
    if (!da) return sbaglia(qui + ', piano', 'nessun piano si chiama "' + s.piano + '"');
    if (!punto(s.a)) return sbaglia(qui + ', a', 'serve il punto [x, y] della prima alzata');
    if (!sopra && s.altezza === undefined) return sbaglia(qui, 'sopra ' + da.nome + ' non c\'è un piano: serve l\'altezza da salire');
    const { piano: _p, a, ...resto } = s;
    metti(qui, 'scalagradini', { ...resto, punto: pSomma(a, da.o), altezza: s.altezza === undefined ? edilTondo(sopra.quota - da.quota) : s.altezza }, 'scala' + i);
    if (sopra && sopra.solaio !== false) metti(qui + ', foro nel solaio di ' + sopra.nome, 'solaio', { azione: 'foro', solaio: '$solaio' + piani.indexOf(sopra) + '.0', scala: '$scala' + i + '.0' });
  });
  (Array.isArray(d.tetto) ? d.tetto : d.tetto ? [d.tetto] : []).forEach((t, i) => {
    const qui = 'tetto' + (Array.isArray(d.tetto) ? ' ' + (i + 1) : '');
    if (!chiavi(t, 'tetto', qui)) return;
    const su = t.piano === undefined ? piani[piani.length - 1] : trova(t.piano), giro = t.pianta !== undefined ? pianta(t.pianta, qui + ', pianta') : su && su.giro, { piano: _p, pianta: _g, ...resto } = t;
    if (!su) return sbaglia(qui + ', piano', 'nessun piano si chiama "' + t.piano + '"');
    if (!giro) return;
    metti(qui, 'tetto', { forma: 'piano', ...(t.spessore === undefined ? { spessore: misure.solaio } : {}), ...(t.parapetto && t.muretto === undefined ? { muretto: misure.esterno } : {}), ...resto, punti: giro.map(p => pSomma(p, su.o)) });
  });
  // le viste per ultime: guardano l'edificio finito
  elenco(d.viste, 'viste').forEach((v, i) => (['prospetti', 'assonometria', ...EDIL_LATI].includes(v) ? metti('viste ' + (i + 1), 'vista', { quale: v }) : sbaglia('viste ' + (i + 1), '"' + v + '" non si conosce. Vale prospetti, sud, nord, est, ovest, assonometria')));
  elenco(d.sezioni, 'sezioni').forEach((s, i) => {
    const qui = 'sezioni ' + (i + 1);
    if (!chiavi(s, 'sezioni', qui)) return;
    if (!punto(s.da) || !punto(s.a) || (s.guarda !== undefined && !punto(s.guarda))) return sbaglia(qui, 'servono i punti "da" e "a", e "guarda" se c\'è è un punto: [x, y]');
    metti(qui, 'sezione', { nome: s.nome, da: pSomma(s.da, piani[0].o), a: pSomma(s.a, piani[0].o), guarda: s.guarda && pSomma(s.guarda, piani[0].o) });
  });
  return fine();
}
// mdlTraduciPiano: un piano solo. cx è ciò che mdlTraduci tiene per tutti
function mdlTraduciPiano(p, i, cx) {
  const { rq, misure, di, metti, sbaglia, chiavi, elenco } = cx, { qui, giro, o } = p, in_ = q => pSomma(q, o), antiorario = disAreaGiro(disGiro(giro, null, true)) > 0, n = giro.length, e = misure.esterno;
  metti(qui, 'piano', { azione: 'nuovo', codice: p.codice, titolo: p.nome, quota: p.quota, altezza: p.altezza, origine: o, zona: [[rq.x1 - MDL_BORDO, rq.y1 - MDL_BORDO], [rq.x2 + MDL_BORDO, rq.y2 + MDL_BORDO]].map(in_) });
  // il perimetro gira in senso antiorario sul filo esterno; i lati restano quelli scritti
  const punti = antiorario ? giro : giro.slice().reverse(), lati = punti.map((a, k) => { const b = punti[(k + 1) % n], lato = EDIL_LATI[Math.round(aNorma(pAngolo(a, b) - 90) / 90) % 4]; return { rif: '$esterni' + i + '.' + k, da: a, a: b, L: pDist(a, b), lato, scritto: antiorario ? k : (2 * n - 2 - k) % n }; });
  metti(qui + ', pianta', 'muro', { punti: punti.map(in_), chiudi: true, filo: 'destra', ...di('esterno') }, 'esterni' + i);
  if (p.solaio !== false) metti(qui + ', solaio', 'solaio', { punti: punti.map(in_), ...di('solaio') }, 'solaio' + i);
  // i muri interni, sull'asse: un capo che cade nello spessore del perimetro si ferma sulla sua faccia interna
  const interni = elenco(p.interni, qui + ', interni').map((m, k) => {
    const suo = qui + ', interni ' + (k + 1), v = Array.isArray(m) ? { punti: m } : m || {}, noto = ['punti', 'spessore', 'altezza', 'tipologia'], strana = mdlOggettoPiano(v) ? Object.keys(v).find(c => !noto.includes(c)) : undefined;
    if (strana) sbaglia(suo, '"' + strana + '" non si conosce. Vanno: ' + noto.join(', '));
    if (!Array.isArray(v.punti) || v.punti.length < 2 || !v.punti.every(ePunto)) return void sbaglia(suo, 'servono almeno due punti [[x, y], [x, y]]');
    const fuori = v.punti.find(q => !poligonoContiene(giro, q) && !lati.some(l => segDistanza(q, l.da, l.a) < 0.005));
    if (fuori) return void sbaglia(suo, 'il punto ' + coppia(fuori) + ' sta fuori dalla pianta');
    const capo = (q, altro) => {   // quanto si accorcia
      const u = pPer(pMeno(altro, q), 1 / (pDist(altro, q) || 1));
      return Math.max(0, ...lati.map(l => { const d = pPer(pMeno(l.a, l.da), 1 / l.L), nn = [-d[1], d[0]], s = segDistanza(q, l.da, l.a), va = edilScalare(u, nn); return s < e - 1e-6 && va > 0.05 ? (e - s) / va : 0; }));
    };
    const P = v.punti.slice(), ultimo = P.length - 1, d0 = capo(P[0], P[1]), d1 = capo(P[ultimo], P[ultimo - 1]), sposta = (q, verso, d) => pSomma(q, pPer(pMeno(verso, q), d / pDist(verso, q)));
    if (d0 + d1 >= (ultimo === 1 ? pDist(P[0], P[1]) : Infinity)) return void sbaglia(suo, 'il muro sta tutto dentro il perimetro');
    const veri = P.map((q, j) => (j === 0 && d0 ? sposta(q, P[1], d0) : j === ultimo && d1 ? sposta(q, P[ultimo - 1], d1) : q).map(edilTondo));
    metti(suo, 'muro', { punti: veri.map(in_), altezza: v.altezza, ...(v.tipologia ? { tipologia: v.tipologia } : v.spessore ? { spessore: v.spessore } : di('interno')) }, 'interni' + i + '-' + k);
    return P.slice(1).map((b, j) => ({ rif: '$interni' + i + '-' + k + '.' + j, da: P[j], a: b, L: pDist(P[j], b), tolto: j === 0 ? d0 : 0 }));
  });
  // muroDi(apertura) -> il muro con quanto della misura "a" va tolto, o girato, per contarla dal suo primo punto
  const muroDi = (v, suo) => {
    if (typeof v === 'string') {
      const r = /^lato\s*(\d+)$/i.exec(v.trim()), c = v.trim().toLowerCase(), trovati = r ? lati.filter(l => l.scritto === r[1] - 1) : lati.filter(l => l.lato === c);
      if (r && !trovati.length) return void sbaglia(suo, 'la pianta ha ' + n + ' lati: "' + v + '" non c\'è');
      if (!r && !EDIL_LATI.includes(c)) return void sbaglia(suo, '"' + v + '" non si conosce: vale sud, est, nord, ovest, "lato 3", oppure il numero di un muro interno');
      if (trovati.length !== 1) return void sbaglia(suo, trovati.length ? 'a ' + c + ' guardano più lati: scrivi ' + trovati.map(l => '"lato ' + (l.scritto + 1) + '"').join(' o ') : 'nessun lato guarda a ' + c);
      const l = trovati[0];
      return { ...l, tolto: 0, gira: r ? !antiorario : c === 'nord' || c === 'ovest' };
    }
    const [k, j = 0] = Array.isArray(v) ? v : [v];
    if (!Number.isInteger(k) || !Number.isInteger(j)) return void sbaglia(suo, 'serve il muro: sud, est, nord, ovest, "lato 3", oppure il numero di un muro interno, da 0');
    if (k < 0 || k >= interni.length) return void sbaglia(suo, 'il muro interno ' + k + ' non c\'è: ce ne sono ' + interni.length + ', contati da 0');
    if (!interni[k]) return;   // il muro ha già il suo errore
    if (!interni[k][j]) return void sbaglia(suo, 'il muro interno ' + k + ' ha ' + conta(interni[k].length, 'tratto', 'tratti') + ', contati da 0');
    return interni[k][j];
  };
  elenco(p.aperture, qui + ', aperture').forEach((a, k) => {
    const suo = qui + ', aperture ' + (k + 1);
    if (!chiavi(a, 'aperture', suo)) return;
    const { muro, a: da, tipo = 'finestra', lato, ...resto } = a, comando = { finestra: 'finestra', porta: 'porta', portafinestra: 'portafinestra', vano: 'aprimuro' }[tipo], largo = a.larghezza ?? { finestra: 1.2, porta: 0.8, portafinestra: 1.2, vano: 0.9 }[tipo];
    if (!comando) return sbaglia(suo + ', tipo', '"' + tipo + '" non si conosce: vale finestra, porta, portafinestra, vano');
    if (!Number.isFinite(da)) return sbaglia(suo + ', a', 'serve la distanza dell\'apertura, in metri');
    if (!(largo > 0)) return sbaglia(suo + ', larghezza', 'serve una misura in metri');
    const m = muroDi(muro, suo + ', muro');
    if (!m) return;
    if (da < -1e-6 || da + largo > m.L + 1e-6) return sbaglia(suo, 'da ' + misura(da) + ' a ' + misura(da + largo) + ' m non sta nel muro, che è lungo ' + misura(m.L) + ' m');
    const distanza = edilTondo((m.gira ? m.L - da - largo : da) - m.tolto);
    if (distanza < 0) return sbaglia(suo, 'comincia dentro lo spessore del muro perimetrale: spostala di almeno ' + misura(-distanza) + ' m');
    metti(suo, comando, { ...resto, muro: m.rif, distanza, ...(lato !== undefined ? { lato: ePunto(lato) ? in_(lato) : lato } : {}) });
  });
  for (const [campo, comando] of [['pilastri', 'pilastro'], ['travi', 'trave']]) elenco(p[campo], qui + ', ' + campo).forEach((v, k) => {
    const suo = qui + ', ' + campo + ' ' + (k + 1);
    if (!mdlOggettoPiano(v)) return sbaglia(suo, 'deve essere un oggetto { ... }');
    const { a, da, ...resto } = v;
    if (!ePunto(a) || (campo === 'travi' && !ePunto(da))) return sbaglia(suo, campo === 'travi' ? 'servono i due capi, "da" e "a"' : 'serve il punto "a": [x, y]');
    metti(suo, comando, { ...resto, ...(campo === 'travi' ? { da: in_(da), a: in_(a) } : { punto: in_(a) }) });
  });
  elenco(p.fori, qui + ', fori').forEach((f, k) => (Array.isArray(f) && f.length >= 3 && f.every(ePunto) ? metti(qui + ', fori ' + (k + 1), 'solaio', { azione: 'foro', solaio: '$solaio' + i + '.0', punti: f.map(in_) }) : sbaglia(qui + ', fori ' + (k + 1), 'servono almeno tre punti')));
  const vani = Array.isArray(p.vani) ? p.vani.map(v => [v && v.nome, v && v.a]) : mdlOggettoPiano(p.vani) ? Object.entries(p.vani) : [];
  for (const [nome, a] of vani) if (ePunto(a) && typeof nome === 'string' && nome.trim()) metti(qui + ', vani, ' + nome, 'etichettavani', { punto: in_(a), nome, qui: true }); else sbaglia(qui + ', vani, ' + nome, 'serve un punto dentro il locale: [x, y]');
  elenco(p.arredi, qui + ', arredi').forEach((v, k) => {
    const suo = qui + ', arredi ' + (k + 1) + (v && v.blocco ? ' (' + v.blocco + ')' : '');
    if (!chiavi(v, 'arredi', suo)) return;
    const { a, ...resto } = v;
    if (!ePunto(a)) return sbaglia(suo, 'serve il punto "a": [x, y]');
    metti(suo, 'inserisci', { ...resto, punto: in_(a) });
  });
  // comandi sciolti: i loro punti sono nelle misure dell'edificio
  elenco(p.comandi, qui + ', comandi').forEach((v, k) => {
    const suo = qui + ', comandi ' + (k + 1), def = v && typeof v.comando === 'string' && comandoTrova(v.comando);
    if (!def || !elcAmmesso(def)) return sbaglia(suo, def ? 'il comando ' + v.comando + ' non si può usare in un elenco' : 'il comando ' + ((v && v.comando) || '') + ' non esiste');
    metti(suo, v.comando, Object.fromEntries(Object.entries(v.argomenti || {}).map(([c, x]) => { const t = (def.parametri[c] || {}).tipo; return [c, t === 'punto' && ePunto(x) ? in_(x) : t === 'punti' && Array.isArray(x) && x.every(ePunto) ? x.map(in_) : x]; })), v.nome);
  });
}
