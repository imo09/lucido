// DXF: lettura e scrittura del formato di scambio dei CAD, scritte qui senza librerie. Nucleo, senza pagina: si prova con node.
//   dxfLeggi(contenuto, { unita })  -> { doc, avvisi, rapporto }   contenuto: testo, ArrayBuffer o Uint8Array. DXF in testo, da R12 a 2018
//   dxfScrivi(doc, { versione })    -> { testo, avvisi }           DXF in testo, formato AutoCAD 2004 (oppure 2000, per il passaggio a DWG)
// Lo stesso lettore serve al DWG: LibreDWG traduce il DWG in DXF e il DXF passa da qui (35-dwg.js).
//
// Che cosa si legge: LINE, LWPOLYLINE e POLYLINE (con archi), CIRCLE, ARC, ELLIPSE e SPLINE (come polilinee approssimate), TEXT, MTEXT,
// ATTRIB, INSERT con i blocchi, DIMENSION, HATCH, SOLID, LEADER; lucidi con colore, tipo di linea, penna, visibile e bloccato; unità.
// Ciò che non si riconosce non si butta in silenzio: si conta e si dice negli avvisi ("3 oggetti non letti: 2 POINT, 1 IMAGE").
// I tipi quota e tratteggio sono di un altro modulo: se nell'app ci sono si usano, altrimenti quote e tratteggi entrano come disegno
// semplice (linee, testi, contorni) e l'avviso lo dice.

const DXF_VERSIONI = { AC1006: 'R10', AC1009: 'R12', AC1012: 'R13', AC1014: 'R14', AC1015: '2000', AC1018: '2004', AC1021: '2007', AC1024: '2010', AC1027: '2013', AC1032: '2018' };
// $INSUNITS: quanti metri vale un'unità del file, e come si chiama
const DXF_UNITA = { 1: [0.0254, 'pollici'], 2: [0.3048, 'piedi'], 4: [0.001, 'millimetri'], 5: [0.01, 'centimetri'], 6: [1, 'metri'], 7: [1000, 'chilometri'], 14: [0.1, 'decimetri'] };
const DXF_UNITA_SCELTE = { m: [1, 'metri'], cm: [0.01, 'centimetri'], mm: [0.001, 'millimetri'] };
// Gli inchiostri e i numeri di colore di AutoCAD (ACI) che li rappresentano nei file
const DXF_INCHIOSTRI = { nero: 7, grigio: 8, piombo: 9, rosso: 1, arancio: 30, giallo: 2, verde: 3, acqua: 4, azzurro: 150, blu: 5, magenta: 6, marrone: 32 };
const DXF_TIPI_LINEA = { continua: 'CONTINUOUS', tratteggiata: 'DASHED', puntinata: 'DOT', 'tratto-punto': 'DASHDOT' };
const DXF_PASSO_ARCO = 5;   // gradi fra un punto e l'altro quando una curva diventa una spezzata

// ---------- colori ----------
// dxfAciRgb(30) -> [255, 127, 0]: la tavolozza a 255 colori di AutoCAD, calcolata (da 10 a 249 è una ruota di tinte a passi di 15 gradi)
function dxfAciRgb(i) {
  if (i >= 1 && i <= 9) return [[255, 0, 0], [255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255], [255, 255, 255], [128, 128, 128], [192, 192, 192]][i - 1];
  if (i >= 250) return Array(3).fill([51, 80, 105, 130, 190, 255][Math.min(i, 255) - 250]);
  const tinta = Math.floor((i - 10) / 10) * 15, j = i % 10, v = [1, 0.8, 0.6, 0.5, 0.3][j >> 1], s = j % 2 ? 0.5 : 1;
  const f = n => { const k = (n + tinta / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}
const dxfEsa = rgb => '#' + rgb.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const dxfRgb = esa => [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16));
// dxfColore(aci, vero) -> un inchiostro, un colore '#rrggbb', oppure null (come il lucido)
function dxfColore(aci, vero) {
  if (Number.isFinite(vero)) {
    const rgb = [(vero >> 16) & 255, (vero >> 8) & 255, vero & 255];
    return rgb.every(x => x < 24) || rgb.every(x => x > 232) ? 'nero' : dxfEsa(rgb);
  }
  if (!Number.isFinite(aci) || aci === 0 || aci === 256) return null;
  const n = Math.abs(aci), nome = Object.keys(DXF_INCHIOSTRI).find(k => DXF_INCHIOSTRI[k] === n);
  return nome || (n >= 1 && n <= 255 ? dxfEsa(dxfAciRgb(n)) : null);
}
// dxfAci('rosso') -> 1; per un colore scritto in esadecimale, il numero più vicino della tavolozza
function dxfAci(colore) {
  if (DXF_INCHIOSTRI[colore]) return DXF_INCHIOSTRI[colore];
  const [r, g, b] = dxfRgb(colore);
  let scelto = 7, minima = Infinity;
  for (let i = 1; i <= 255; i++) { const c = dxfAciRgb(i), d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; if (d < minima) { minima = d; scelto = i; } }
  return scelto;
}
// dxfTipoLinea('HIDDEN2') -> 'tratteggiata'; null per "come il lucido"; undefined se il nome non si riconosce
function dxfTipoLinea(nome) {
  const n = String(nome || '').toUpperCase();
  if (!n || n === 'BYLAYER' || n === 'BYBLOCK') return null;
  if (/^(CONTINUOUS|CONTINUA)/.test(n)) return 'continua';
  for (const [nostro, t] of Object.entries(LIB_TRATTI)) if (t.leggi.test(n)) return nostro;   // quelli aggiunti dalla libreria (37-libreria-segni.js)
  if (/^(DASHDOT|CENTER|DIVIDE|PHANTOM|BORDER|ACAD_ISO(04|05|06|08|09|10|11|12|13|14|15)|TRATTO)/.test(n)) return 'tratto-punto';
  if (/^(DASHED|HIDDEN|ACAD_ISO0[23]|TRATTEGG)/.test(n)) return 'tratteggiata';
  if (/^(DOT|ACAD_ISO07|PUNTIN)/.test(n)) return 'puntinata';
  return undefined;
}
// dxfPenna(35) -> 0.35: lo spessore del file, in centesimi di millimetro, portato alla penna più vicina
const dxfPenna = centesimi => centesimi > 0 ? PENNE.reduce((a, b) => Math.abs(b - centesimi / 100) < Math.abs(a - centesimi / 100) ? b : a) : centesimi === 0 ? PENNE[0] : null;

// ---------- dal file alle coppie ----------
// dxfTesto(contenuto) -> il testo del file. I DXF fino al 2004 sono scritti nella tabella di caratteri di Windows, quelli dal 2007 in UTF-8.
function dxfTesto(contenuto) {
  if (typeof contenuto === 'string') return contenuto;
  const dati = ArrayBuffer.isView(contenuto) ? new Uint8Array(contenuto.buffer, contenuto.byteOffset, contenuto.byteLength) : new Uint8Array(contenuto);
  if (dati.length > 18 && String.fromCharCode(...dati.subarray(0, 18)) === 'AutoCAD Binary DXF') throw erroreUtente('Questo è un DXF binario: salvalo dal tuo CAD come DXF in testo (ASCII) e riprova', 'illeggibile');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(dati); }
  catch (e) { try { return new TextDecoder('windows-1252').decode(dati); } catch (e2) { return new TextDecoder('latin1').decode(dati); } }
}
// dxfCoppie(testo) -> [[codice, valore], ...]: un DXF è una fila di coppie di righe, il codice e poi il valore
function dxfCoppie(testo) {
  const righe = testo.split(/\r\n|\r|\n/), coppie = [];
  for (let i = 0; i + 1 < righe.length; i += 2) {
    const codice = parseInt(righe[i], 10);
    if (!Number.isFinite(codice)) { if (righe[i].trim() === '') { i--; continue; } throw erroreUtente('Questo file non si legge come DXF: alla riga ' + (i + 1) + ' manca un codice', 'illeggibile'); }
    coppie.push([codice, righe[i + 1]]);
  }
  return coppie;
}
// Una voce (un oggetto, un lucido, un blocco) è { tipo, c: [[codice, valore], ...] }. Per leggerla:
const dxfUni = t => t.includes('\\U+') ? t.replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, esa) => String.fromCharCode(parseInt(esa, 16))) : t;   // i caratteri scritti come \U+00E0, anche nei nomi
const dxfS = (v, codice, senza = '') => { const t = v.c.find(x => x[0] === codice); return t ? dxfUni(t[1].trim()) : senza; };
const dxfN = (v, codice, senza = 0) => { const t = v.c.find(x => x[0] === codice), n = t ? parseFloat(t[1]) : NaN; return Number.isFinite(n) ? n : senza; };
const dxfTutti = (v, codice) => v.c.filter(x => x[0] === codice).map(x => parseFloat(x[1]));

// dxfStruttura(coppie) -> { testata: { $NOME: voce }, tabelle: { LAYER: [voci], ... }, blocchi: [{ nome, voce, oggetti: [voci] }], oggetti: [voci] }
function dxfStruttura(coppie) {
  const s = { testata: {}, tabelle: {}, blocchi: [], oggetti: [] };
  let i = 0;
  const voci = fine => {   // le voci in fila fino a "0 fine"
    const elenco = [];
    while (i < coppie.length && !(coppie[i][0] === 0 && fine.includes(coppie[i][1].trim()))) {
      if (coppie[i][0] !== 0) { i++; continue; }
      const voce = { tipo: coppie[i][1].trim().toUpperCase(), c: [] };
      for (i++; i < coppie.length && coppie[i][0] !== 0; i++) voce.c.push(coppie[i]);
      elenco.push(voce);
    }
    return elenco;
  };
  while (i < coppie.length) {
    if (!(coppie[i][0] === 0 && coppie[i][1].trim() === 'SECTION')) { i++; continue; }
    const nome = coppie[i + 1] && coppie[i + 1][0] === 2 ? coppie[i + 1][1].trim().toUpperCase() : '';
    i += 2;
    if (nome === 'HEADER') {
      let voce = null;
      for (; i < coppie.length && coppie[i][0] !== 0; i++) { if (coppie[i][0] === 9) s.testata[coppie[i][1].trim().toUpperCase()] = voce = { tipo: 'VAR', c: [] }; else if (voce) voce.c.push(coppie[i]); }
    } else if (nome === 'TABLES') {
      let tabella = null;
      for (const v of voci(['ENDSEC'])) { if (v.tipo === 'TABLE') tabella = s.tabelle[dxfS(v, 2).toUpperCase()] = []; else if (v.tipo === 'ENDTAB') tabella = null; else if (tabella) tabella.push(v); }
    } else if (nome === 'BLOCKS') {
      let blocco = null;
      for (const v of voci(['ENDSEC'])) { if (v.tipo === 'BLOCK') s.blocchi.push(blocco = { nome: dxfS(v, 2), voce: v, oggetti: [] }); else if (v.tipo === 'ENDBLK') blocco = null; else if (blocco) blocco.oggetti.push(v); }
    } else if (nome === 'ENTITIES') s.oggetti = voci(['ENDSEC']);
    else voci(['ENDSEC']);
  }
  return s;
}

// ---------- testi ----------
// dxfScritta('%%c 20 \\U+00E8 m%%178') -> '⌀ 20 è m²': i segni speciali dei testi di AutoCAD
const dxfScritta = t => String(t).replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, esa) => String.fromCharCode(parseInt(esa, 16))).replace(/%%(\d{3})/g, (_, n) => String.fromCharCode(Number(n))).replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[cC]/g, '⌀').replace(/%%[uUoOkK]/g, '').replace(/%%%/g, '%');
// dxfRighe(testo di un MTEXT) -> le righe, senza i codici di formato (carattere, altezza, colore, frazioni)
function dxfRighe(t) {
  const pulito = dxfScritta(t).replace(/\\\\/g, '\u0001').replace(/\\[Pp]|\r?\n|\^[JM]/g, '\n').replace(/\\[fFHhCcTtQqWwAa][^;\\]*;/g, '').replace(/\\S([^;]*);/g, (_, f) => f.replace(/[#^]/g, '/'))
    .replace(/\\[LlOoKkNX]/g, '').replace(/\\~/g, ' ').replace(/\\([{}])/g, '\u0002$1').replace(/(?<!\u0002)[{}]/g, '').replace(/\u0002/g, '').replace(/\u0001/g, '\\').replace(/\^I/g, ' ');
  return pulito.split('\n').map(r => r.trim()).filter((r, i, tutte) => r || (i > 0 && i < tutte.length - 1));
}

// ---------- spostare ciò che si è letto ----------
// dxfMuovi(oggetto, matrice) -> elenco di oggetti: l'oggetto portato dalla matrice. Serve ai blocchi inseriti con scale diverse sui due
// assi e agli oggetti disegnati "da sotto" (asse Z rovesciato). Conosce i tipi che questo file produce, anche se nell'app
// non sono registrati; con una scala diversa sui due assi cerchi e archi diventano polilinee.
function dxfMuovi(o, m) {
  const sx = Math.hypot(m[0], m[1]), sy = Math.hypot(m[2], m[3]), uniforme = Math.abs(sx - sy) <= 1e-9 * Math.max(sx, sy, 1) && Math.abs(m[0] * m[2] + m[1] * m[3]) <= 1e-9 * Math.max(sx * sy, 1e-12);
  const specchio = matRibalta(m), p = q => matPunto(m, q), k = Math.sqrt(sx * sy), ang = a => matAngolo(m, a);
  switch (o.tipo) {
    case 'linea': return [{ ...o, da: p(o.da), a: p(o.a) }];
    case 'polilinea': {
      if (!disArchi(o.punti, o.archi)) return [{ ...o, punti: o.punti.map(p) }];
      if (uniforme) return [{ ...o, punti: o.punti.map(p), archi: specchio ? o.archi.map(b => (b ? -b : 0)) : o.archi }];
      const { archi, ...dritta } = o, punti = disSpezzata(disGiro(o.punti, archi, o.chiusa), DXF_PASSO_ARCO);   // con due scale diverse un arco non è più un arco
      return [{ ...dritta, punti: (o.chiusa ? punti.slice(0, -1) : punti).map(p) }];
    }
    case 'tratteggio': {
      const { archi, isole, ...resto } = o, giro = (punti, a) => {
        if (!disArchi(punti, a)) return { punti: punti.map(p) };
        return uniforme ? { punti: punti.map(p), archi: specchio ? a.map(b => (b ? -b : 0)) : a } : { punti: disSpezzata(disGiro(punti, a, true), DXF_PASSO_ARCO).slice(0, -1).map(p) };
      }, fuori = giro(o.contorno, archi);
      return [{ ...resto, contorno: fuori.punti, ...(fuori.archi ? { archi: fuori.archi } : {}), ...(isole ? { isole: isole.map(x => giro(x.punti, x.archi)) } : {}), passo: o.passo * k, angolo: ang(o.angolo), ...(o.partenza ? { partenza: p(o.partenza) } : {}), ...(o.texture ? { fattore: (o.fattore || 1) * k, ...(specchio ? { specchiata: !o.specchiata } : {}) } : {}) }];
    }
    case 'quota': return [{ ...o, da: p(o.da), a: p(o.a), linea: p(o.linea), ...(o.testoIn ? { testoIn: p(o.testoIn) } : {}), altezza: o.altezza * k, modo: uniforme && !specchio && Math.abs(m[1]) < 1e-9 && m[0] > 0 ? o.modo : 'allineata' }];
    case 'quota-angolare': return [{ ...o, vertice: p(o.vertice), da: p(o.da), a: p(o.a), linea: p(o.linea), ...(o.testoIn ? { testoIn: p(o.testoIn) } : {}), altezza: o.altezza * k }];
    case 'quota-raggiale': return uniforme ? [{ ...o, centro: p(o.centro), raggio: o.raggio * sx, linea: p(o.linea), altezza: o.altezza * k }] : [];   // con due scale diverse il cerchio non c'è più
    case 'cerchio': return uniforme ? [{ ...o, centro: p(o.centro), raggio: o.raggio * sx }] : [{ tipo: 'polilinea', lucido: o.lucido, ...dxfSuo(o), chiusa: true, punti: arcoSpezzata(o.centro, o.raggio, 0, 360, DXF_PASSO_ARCO).slice(0, -1).map(p) }];
    case 'arco': {
      if (!uniforme) return [{ tipo: 'polilinea', lucido: o.lucido, ...dxfSuo(o), chiusa: false, punti: arcoSpezzata(o.centro, o.raggio, o.da, o.a, DXF_PASSO_ARCO).map(p) }];
      const da = ang(o.da), a = ang(o.a);
      return [{ ...o, centro: p(o.centro), raggio: o.raggio * sx, da: specchio ? a : da, a: specchio ? da : a }];
    }
    case 'testo': {
      const angolo = ang(o.angolo);
      return [{ ...o, pos: p(o.pos), altezza: o.altezza * sy, ...(specchio ? { angolo: aNorma(angolo + 180), all: { sx: 'dx', dx: 'sx', centro: 'centro' }[o.all] } : { angolo }) }];
    }
    // l'asse Y del blocco dà la rotazione, con lo specchio e senza; null: va aperto da chi chiama
    case 'inserimento': { if (!uniforme) return null; const { specchio: suo, ...resto } = o; return [{ ...resto, pos: p(o.pos), angolo: aNorma(ang(o.angolo + 90) - 90), scala: o.scala * sx, ...(!!suo !== specchio ? { specchio: true } : {}) }]; }
    default: return [o];
  }
}
const dxfSuo = o => Object.fromEntries(['colore', 'tipoLinea', 'penna'].filter(c => o[c] != null).map(c => [c, o[c]]));

// ---------- lettura ----------
// dxfLeggi(contenuto, { unita: 'auto' | 'm' | 'cm' | 'mm', origine: 'DXF' }) -> { doc, avvisi, rapporto }
function dxfLeggi(contenuto, opzioni = {}) {
  const s = dxfStruttura(dxfCoppie(dxfTesto(contenuto)));
  if (!s.oggetti.length && !s.blocchi.length && !Object.keys(s.tabelle).length && !Object.keys(s.testata).length) throw erroreUtente('Questo file non si legge come DXF: non ha le sue sezioni', 'illeggibile');
  const variabile = (nome, codice, senza) => s.testata[nome] ? (codice >= 10 && codice < 60 || codice === 70 || codice === 40 ? dxfN(s.testata[nome], codice, senza) : dxfS(s.testata[nome], codice, senza)) : senza;
  const sigla = variabile('$ACADVER', 1, ''), dichiarata = variabile('$INSUNITS', 70, 0);
  const [k, nomeUnita] = DXF_UNITA_SCELTE[opzioni.unita] || DXF_UNITA[dichiarata] || [1, ''];
  const cx = { k, texture: texLettore(), lucidi: new Map(), elenco: [], prossimo: 1, nonLetti: {}, conti: {}, xref: new Set(), tipiLinea: new Set(), sorgenti: new Map(), quoteLibere: new Set(), pronti: new Map(), inCorso: new Set(), usati: new Set(),
    dimtxt: variabile('$DIMTXT', 40, 0) * (variabile('$DIMSCALE', 40, 1) || 1) * k, stili: dxfDimLettore(s, k, opzioni.origine === 'DWG') };
  const conta1 = (dove, chiave, n = 1) => { dove[chiave] = (dove[chiave] || 0) + n; };

  // lucidi: quelli della tabella, poi quelli nominati solo dagli oggetti
  const lucido = nome => {
    const chiave = String(nome || '0').toLowerCase();
    if (!cx.lucidi.has(chiave)) { const l = { id: 'l' + cx.prossimo++, nome: String(nome || '0'), colore: 'nero', tipoLinea: 'continua', penna: 0.25, visibile: true, bloccato: false }; cx.lucidi.set(chiave, l); cx.elenco.push(l); }
    return cx.lucidi.get(chiave);
  };
  const tipoLinea = nome => { const t = dxfTipoLinea(nome); if (t === undefined) { cx.tipiLinea.add(String(nome)); return 'continua'; } return t; };
  lucido('0');
  for (const v of s.tabelle.LAYER || []) {
    if (v.tipo !== 'LAYER' || !dxfS(v, 2)) continue;
    const l = lucido(dxfS(v, 2)), aci = dxfN(v, 62, 7), vero = v.c.some(x => x[0] === 420) ? dxfN(v, 420) : NaN, bandiere = dxfN(v, 70, 0);
    Object.assign(l, { colore: dxfColore(aci, vero) || 'nero', tipoLinea: tipoLinea(dxfS(v, 6)) || 'continua', penna: dxfPenna(dxfN(v, 370, -3)) || 0.25, visibile: aci >= 0 && !(bandiere & 1), bloccato: !!(bandiere & 4) });
  }
  for (const b of s.blocchi) cx.sorgenti.set(b.nome.toLowerCase(), b);

  // ciò che ogni oggetto dice di suo: lucido, colore, tipo di linea, penna
  const comune = v => {
    const o = { lucido: lucido(dxfS(v, 8, '0')).id }, colore = dxfColore(v.c.some(x => x[0] === 62) ? dxfN(v, 62) : NaN, v.c.some(x => x[0] === 420) ? dxfN(v, 420) : NaN);
    const tl = v.c.some(x => x[0] === 6) ? tipoLinea(dxfS(v, 6)) : null, penna = dxfPenna(dxfN(v, 370, -1));
    if (colore) o.colore = colore;
    if (tl) o.tipoLinea = tl;
    if (penna) o.penna = penna;
    return o;
  };
  const P = (v, cx10 = 10) => [dxfN(v, cx10) * k, dxfN(v, cx10 + 10) * k];
  const rovescio = v => dxfN(v, 230, 1) < 0;   // disegnato su un piano visto da sotto: le X vanno ribaltate
  const girati = (v, oggetti) => rovescio(v) ? oggetti.flatMap(o => dxfMuovi(o, [-1, 0, 0, 1, 0, 0]) || aperto(o.blocco, matComponi(matScala(o.scala), matRuota(o.angolo), matTrasla(o.pos[0], o.pos[1]), [-1, 0, 0, 1, 0, 0]), o.lucido)) : oggetti;

  // una polilinea con i suoi archi: il "bulge" del formato è lo stesso numero di "archi" (21-geometria-archi.js)
  const daVertici = (base, vertici, chiusa) => {
    const g = disGiroPulito(disGiro(vertici.map(v => v.p), vertici.map(v => v.b || 0), chiusa && vertici.length > 1), 1e-9), giro = chiusa && (g.archi.length > 2 || (g.archi.length === 2 && g.archi.some(b => b)));
    if (!g.archi.length) return [];
    const { punti, archi } = disDaGiro(chiusa && !giro ? { punti: g.punti.slice(0, 2), archi: g.archi.slice(0, 1) } : g, giro);
    return [{ tipo: 'polilinea', ...base, punti, ...(archi ? { archi } : {}), chiusa: giro }];
  };
  // una curva data per punti
  const spezzata = (base, punti, chiusa) => { conta1(cx.conti, 'curve'); const p = punti.filter((q, i) => i === 0 || !pUguali(q, punti[i - 1])); return p.length < 2 ? [] : [{ tipo: 'polilinea', ...base, punti: chiusa && p.length > 2 && pUguali(p[0], p[p.length - 1], 1e-9) ? p.slice(0, -1) : p, chiusa: chiusa && p.length > 2 }]; };
  // un testo: 72 e 73 dicono a che cosa è allineato il punto 11
  const scritta = (v, base) => {
    const testo = dxfScritta(dxfS(v, 1)), h = dxfN(v, 40) * k, orizz = dxfN(v, 72, 0), vert = dxfN(v, v.tipo === 'TEXT' ? 73 : 74, 0), angolo = aNorma(dxfN(v, 50, 0));
    if (!testo.trim() || !(h > 0)) return [];
    let pos = (orizz || vert) && v.c.some(x => x[0] === 11) ? P(v, 11) : P(v);
    if (vert === 2 || orizz === 4) pos = pPolare(pos, h / 2, angolo - 90); else if (vert === 3) pos = pPolare(pos, h, angolo - 90);
    return [{ tipo: 'testo', ...base, pos, testo, altezza: h, angolo, all: orizz === 1 || orizz === 4 ? 'centro' : orizz === 2 ? 'dx' : 'sx' }];
  };
  const testoLungo = (v, base) => {
    const righe = dxfRighe([...v.c.filter(x => x[0] === 3), ...v.c.filter(x => x[0] === 1)].map(x => x[1]).join('')), h = dxfN(v, 40) * k, attacco = dxfN(v, 71, 1), passo = h * 5 / 3;
    if (!righe.length || !(h > 0)) return [];
    const angolo = aNorma(v.c.some(x => x[0] === 11) ? pAngolo([0, 0], [dxfN(v, 11), dxfN(v, 21)]) : dxfN(v, 50, 0)), punto = P(v), riga = Math.ceil(attacco / 3);
    const alto = h + (righe.length - 1) * passo, prima = riga === 1 ? -h : riga === 2 ? alto / 2 - h : alto - h;   // dove sta la base della prima riga rispetto al punto
    return righe.map((testo, i) => testo ? { tipo: 'testo', ...base, pos: pPolare(punto, prima - i * passo, angolo + 90), testo, altezza: h, angolo, all: ['sx', 'centro', 'dx'][(attacco - 1) % 3] } : null).filter(Boolean);
  };
  // contorni di un tratteggio: ognuno un giro chiuso (21-geometria-archi.js), con gli archi esatti; ellissi e spline approssimate
  const contorni = v => {
    const c = v.c, elenco = [];
    let i = c.findIndex(x => x[0] === 91);
    if (i < 0) return elenco;
    const quanti = parseInt(c[i][1], 10), num = j => parseFloat(c[j][1]);
    i++;
    for (let n = 0; n < quanti && i < c.length; n++) {
      while (i < c.length && c[i][0] !== 92) i++;
      if (i >= c.length) break;
      const bandiere = parseInt(c[i][1], 10), punti = [], archi = [];   // archi[j]: il lato che parte da punti[j]
      const metti = (p, b = 0) => { if (punti.length && !archi[punti.length - 1] && pUguali(p, punti[punti.length - 1], 1e-9)) archi[punti.length - 1] = b; else { punti.push(p); archi.push(b); } };
      const fila = altri => altri.forEach(p => metti(p));
      i++;
      if (bandiere & 2) {
        for (; i < c.length && c[i][0] !== 97 && c[i][0] !== 92 && c[i][0] !== 75; i++) {
          if (c[i][0] === 10) { punti.push([num(i) * k, 0]); archi.push(0); } else if (c[i][0] === 20 && punti.length) punti[punti.length - 1][1] = num(i) * k; else if (c[i][0] === 42 && punti.length) archi[archi.length - 1] = num(i);
        }
      } else {
        const lati = c[i] && c[i][0] === 93 ? parseInt(c[i][1], 10) : 0;
        i++;
        for (let l = 0; l < lati && i < c.length; l++) {
          while (i < c.length && c[i][0] !== 72) i++;
          if (i >= c.length) break;
          const genere = parseInt(c[i][1], 10), d = {};
          for (i++; i < c.length && c[i][0] !== 72 && c[i][0] !== 97 && c[i][0] !== 92; i++) (d[c[i][0]] || (d[c[i][0]] = [])).push(num(i));
          const g = (codice, j = 0) => (d[codice] || [])[j] || 0, antiorario = g(73) !== 0 || !d[73];
          if (genere === 1) fila([[g(10) * k, g(20) * k], [g(11) * k, g(21) * k]]);
          else if (genere === 2) {   // in senso orario gli angoli sono contati al contrario; un giro intero si divide in quattro
            const centro = [g(10) * k, g(20) * k], r = g(40) * k, verso = antiorario ? 1 : -1, ampia = arcoAmpiezza(g(50), g(51)), parti = ampia > 270 ? 4 : 1;
            for (let q = 0; q < parti; q++) metti(pPolare(centro, r, verso * (g(50) + ampia * q / parti)), disPiega(verso * ampia / parti));
            metti(pPolare(centro, r, verso * (g(50) + ampia)));
          } else if (genere === 3) { const ell = dxfEllisse([g(10) * k, g(20) * k], [g(11) * k, g(21) * k], g(40), g(50) * Math.PI / 180, g(51) * Math.PI / 180); fila(antiorario ? ell : ell.reverse()); }
          else if (genere === 4 && d[10]) fila(d[10].map((x, j) => [x * k, g(20, j) * k]));
        }
      }
      while (punti.length > 1 && !archi[punti.length - 1] && pUguali(punti[0], punti[punti.length - 1], 1e-9)) { punti.pop(); archi.pop(); }
      const giro = disGiroPulito(disGiro(punti, archi, true));
      if (giro.archi.length > 2 || (giro.archi.length === 2 && giro.archi.some(b => b))) elenco.push(giro);
    }
    return elenco;
  };
  const tratteggio = (v, base) => {
    const tutti = disNidi(contorni(v)).map(x => [x.giro, ...x.isole].map(g => { const { punti, archi } = disDaGiro(g, true); return { punti, ...(archi ? { archi } : {}) }; }));   // il contorno e poi le isole
    if (!tutti.length) return null;
    const pieno = dxfN(v, 70, 0) === 1 || dxfS(v, 2).toUpperCase() === 'SOLID', angoli = dxfTutti(v, 53), nome = dxfS(v, 2).toUpperCase();
    const incrociato = !pieno && (angoli.length >= 2 && angoli.some(a => Math.abs(aNorma(a - angoli[0]) % 180 - 90) < 1) || dxfN(v, 77, 0) === 1 || /^(ANSI37|NET|CROSS|SQUARE|ANGLE)/.test(nome));
    const nostro = Object.keys(LIB_MOTIVI).find(m => nome === 'LUCIDO_' + m.toUpperCase());
    const dx = dxfN(v, 45, 0), dy = dxfN(v, 46, 0), passo = Math.hypot(dx, dy) * k || 0.1;
    const rette = pieno || nostro || !TIPI.tratteggio ? [] : texRetteFile(v.c, k).filter(r => Math.hypot(...r.salto) > 1e-12);
    // un motivo che non è di sole linee parallele entra come texture, con le sue rette (37-texture-file.js)
    if (rette.length && (/^LUCIDO_T[VC]_/.test(nome) || !texSemplice(rette))) { let campi = null; try { campi = cx.texture.leggi({ nome, scala: dxfN(v, 41, 1), angolo: dxfN(v, 52, 0), rette }); } catch (e) { conta1(cx.conti, 'motiviSemplici'); } if (campi) return tutti.map(([e, ...isole]) => ({ tipo: 'tratteggio', ...base, contorno: e.punti, ...(e.archi ? { archi: e.archi } : {}), ...(isole.length ? { isole } : {}), ...campi })); }
    if (!TIPI.tratteggio) { conta1(cx.conti, 'tratteggiSemplici'); return tutti.map(([e]) => ({ tipo: 'polilinea', ...base, ...e, chiusa: true })); }
    // da dove partono le rette: si tiene solo se il disegno ne esce spostato
    const parte = attesa => { const q = dxfTutti(v, 43).length ? [dxfN(v, 43, 0) * k - attesa[0], dxfN(v, 44, 0) * k - attesa[1]] : [0, 0], a = disRad(angoli[0] || 0), fase = (q[1] * Math.cos(a) - q[0] * Math.sin(a)) / passo, spostata = nostro || incrociato ? Math.hypot(...q) > 1e-6 * passo : Math.abs(fase - Math.round(fase)) > 1e-4; return spostata ? { partenza: q } : {}; };
    if (nostro) return tutti.map(([e, ...isole]) => ({ tipo: 'tratteggio', ...base, contorno: e.punti, ...(e.archi ? { archi: e.archi } : {}), ...(isole.length ? { isole } : {}), motivo: nostro, passo: dxfN(v, 41, 0.1) * k, angolo: aNorma(dxfN(v, 52, 0)), ...parte(libMotivoRette(nostro, dxfN(v, 41, 0.1) * k, aNorma(dxfN(v, 52, 0)))[0].base) }));
    return tutti.map(([e, ...isole]) => ({ tipo: 'tratteggio', ...base, contorno: e.punti, ...(e.archi ? { archi: e.archi } : {}), ...(isole.length ? { isole } : {}), motivo: pieno ? 'pieno' : incrociato ? 'incrociato' : 'linee', passo, angolo: pieno ? 0 : aNorma(angoli.length ? angoli[0] : dxfN(v, 52, 45)), ...(pieno ? {} : parte([0, 0])) }));
  };

  // blocco(nome) -> { nome, base, oggetti } già convertito, o null. I blocchi si convertono la prima volta che servono.
  const blocco = nome => {
    const chiave = String(nome).toLowerCase();
    if (cx.pronti.has(chiave)) return cx.pronti.get(chiave);
    const sorgente = cx.sorgenti.get(chiave);
    if (!sorgente || cx.inCorso.has(chiave)) return null;
    if (dxfN(sorgente.voce, 70, 0) & 4) { cx.xref.add(sorgente.nome); cx.pronti.set(chiave, null); return null; }
    cx.inCorso.add(chiave);
    const pronto = { nome: sorgente.nome, base: P(sorgente.voce), oggetti: converti(sorgente.oggetti, true) };
    cx.inCorso.delete(chiave);
    cx.pronti.set(chiave, pronto);
    return pronto;
  };
  // aperto(nome, matrice, lucidoDiChiInserisce) -> gli oggetti del blocco messi nel disegno uno per uno
  const aperto = (nome, m, idLucido, livello = 0) => {
    const b = blocco(nome), zero = lucido('0').id;
    if (!b || livello > 8) return [];
    const mb = matComponi(matTrasla(-b.base[0], -b.base[1]), m);
    return b.oggetti.flatMap(o => {
      const suo = o.lucido === zero && idLucido ? { ...o, lucido: idLucido } : o, mosso = dxfMuovi(suo, mb);
      if (mosso) { if (suo.tipo === 'inserimento') cx.usati.add(suo.blocco); return mosso; }
      const interno = matComponi(matScala(suo.scala), suo.specchio ? [-1, 0, 0, 1, 0, 0] : matIdentita(), matRuota(suo.angolo), matTrasla(suo.pos[0], suo.pos[1]), mb);   // un blocco dentro il blocco: si apre anche lui
      return aperto(suo.blocco, interno, suo.lucido, livello + 1);
    });
  };
  const inserimento = (v, base, seguito) => {
    const nome = dxfS(v, 2), b = blocco(nome), sx = dxfN(v, 41, 1), sy = dxfN(v, 42, 1), angolo = dxfN(v, 50, 0);
    const attributi = seguito.filter(a => a.tipo === 'ATTRIB' && !(dxfN(a, 70, 0) & 1)).flatMap(a => girati(a, scritta(a, comune(a))));
    if (!b) { if (cx.xref.has(nome) || [...cx.xref].some(x => x.toLowerCase() === nome.toLowerCase())) conta1(cx.conti, 'xref'); else conta1(cx.nonLetti, 'INSERT senza blocco'); return attributi; }
    const colonne = Math.max(1, dxfN(v, 70, 1)), file = Math.max(1, dxfN(v, 71, 1)), copie = [];
    for (let r = 0; r < file && copie.length < 10000; r++) for (let c = 0; c < colonne && copie.length < 10000; c++) copie.push(matPunto(matRuota(angolo), [c * dxfN(v, 44, 0) * k, r * dxfN(v, 45, 0) * k]));
    const fuori = [];
    for (const sposta of copie) {
      const pos = pSomma(P(v), sposta);
      // scale uguali ma di segno contrario: il blocco è specchiato. Con la Y negativa è anche girato di 180 gradi.
      if (sx && Math.abs(Math.abs(sx) - Math.abs(sy)) <= 1e-9 * Math.abs(sx)) { cx.usati.add(b.nome); fuori.push({ tipo: 'inserimento', ...base, blocco: b.nome, pos, angolo: aNorma(angolo + (sy < 0 ? 180 : 0)), scala: Math.abs(sx), ...(sx * sy < 0 ? { specchio: true } : {}) }); }
      else { conta1(cx.conti, 'blocchiAperti'); fuori.push(...aperto(nome, matComponi([sx, 0, 0, sy, 0, 0], matRuota(angolo), matTrasla(pos[0], pos[1])), base.lucido)); }
    }
    return [...fuori, ...attributi];
  };
  const quota = (v, base) => {
    const genere = dxfN(v, 70, 0) & 7, da = P(v, 13), a = P(v, 14), linea = P(v), nomeBlocco = dxfS(v, 2), sorgente = cx.sorgenti.get(nomeBlocco.toLowerCase());
    const disegno = () => { const o = aperto(nomeBlocco, matIdentita(), base.lucido); if (!o.length) return null; conta1(cx.conti, 'quoteAperte'); return o; };
    const testoBlocco = sorgente && sorgente.oggetti.find(x => x.tipo === 'MTEXT' || x.tipo === 'TEXT'), stile = cx.stili.di(dxfS(v, 3)), scala = cx.stili.scala || 100;
    const altezza = (testoBlocco && dxfN(testoBlocco, 40) * k) || (stile && stile.altezzaCarta * scala / 1000) || cx.dimtxt || 0.2, docQuota = stile ? { scala, stiliQuota: [stile] } : undefined;
    // la quota porta il suo stile; un'altezza del testo diversa da quella dello stile resta sua
    if (stile) { const suaCarta = Math.round(altezza * 1e7 / scala) / 1e4; base = { ...base, stile: stile.nome, ...(Math.abs(suaCarta / stile.altezzaCarta - 1) > 0.01 ? { altezzaCarta: suaCarta } : {}) }; }
    // il testo scritto a mano: <> sta per la misura; da solo è la misura e basta
    const scritto = valore => dxfRighe(dxfS(v, 1).replace(/<>/g, (_, dove, intero) => (intero.trim() === '<>' ? '' : valore()))).join(' ');
    // 11 è il centro del testo; il segno 128 dice che qualcuno l'ha messo lì. Senza, decide lucido: le file si mettono in ordine alla fine
    const conPosto = o => { if (dxfN(v, 70, 0) & 128 && v.c.some(x => x[0] === 11)) return Object.fromEntries(Object.entries({ ...o, ...disPostoLetto(o, P(v, 11), testoBlocco && testoBlocco.tipo === 'TEXT' ? dxfRighe(dxfS(testoBlocco, 1)).join(' ') : '', docQuota) }).filter(([, x]) => x !== undefined)); if (o.tipo === 'quota') cx.quoteLibere.add(o); return o; };
    if ((genere === 2 || genere === 5) && TIPI['quota-angolare']) {   // fra due lati (13 e 14, 15 e 10, l'arco in 16) o da tre punti (13, 14, il vertice in 15, l'arco in 10)
      const arco = genere === 5 ? P(v) : P(v, 16), punti = genere === 5 ? { vertice: P(v, 15), da, a } : pUguali(da, a) || pUguali(P(v, 15), P(v)) ? null : disLatiAngolo([da, a], [P(v, 15), P(v)], arco);
      if (!punti || pUguali(punti.vertice, punti.da) || pUguali(punti.vertice, punti.a) || pUguali(punti.vertice, arco)) return disegno();
      const o = { ...punti, linea: arco };
      return [conPosto({ tipo: 'quota-angolare', ...base, ...o, altezza, testo: scritto(() => gradi(disAngolare(o).valore)) })];
    }
    if ((genere === 3 || genere === 4) && TIPI['quota-raggiale']) {   // diametro: 10 e 15 sono i due estremi; raggio: 10 è il centro
      const bordo = P(v, 15), centro = genere === 4 ? P(v) : pMedio(P(v), bordo), raggio = pDist(centro, bordo), sta = P(v, 11);
      if (!(raggio > EPS)) return disegno();
      const o = { centro, raggio, diametro: genere === 3, linea: sta, testo: scritto(() => misura(raggio * (genere === 3 ? 2 : 1) / k)), altezza };
      // 11 è il centro del testo: fuori dal cerchio la linea arriva mezzo testo più in là; dentro conta solo la direzione
      if (v.c.some(x => x[0] === 11) && pDist(centro, sta) > raggio) o.linea = pPolare(centro, pDist(centro, sta) + disRaggialeTesto({ ...base, ...o }, docQuota).largo / 2, pAngolo(centro, sta)); else o.linea = pPolare(centro, raggio / 2, pAngolo(centro, bordo));
      return [{ tipo: 'quota-raggiale', ...base, ...o }];
    }
    if (!TIPI.quota || (genere !== 0 && genere !== 1) || pUguali(da, a)) return disegno();
    const ang = aNorma(dxfN(v, 50, 0)), lungo = pAngolo(da, a), para = (x, y) => Math.abs(Math.sin((x - y) * Math.PI / 180)) < 1e-6;
    const modo = genere === 1 || para(ang, lungo) && !para(ang, 0) && !para(ang, 90) ? 'allineata' : para(ang, 0) ? 'orizzontale' : para(ang, 90) ? 'verticale' : null;
    if (!modo) return disegno();
    return [conPosto({ tipo: 'quota', ...base, da, a, linea, modo, altezza, testo: scritto(() => misura(dxfQuotaDisegno({ da, a, linea, modo, altezza: 1, testo: '' }).valore / k)) })];
  };

  // converti(voci, inBlocco) -> gli oggetti del documento (senza id)
  function converti(voci, inBlocco) {
    const fuori = [];
    for (let i = 0; i < voci.length; i++) {
      const v = voci[i], seguito = [];
      // POLYLINE e INSERT con attributi portano con sé le voci che seguono, fino a SEQEND
      if (v.tipo === 'POLYLINE' || (v.tipo === 'INSERT' && dxfN(v, 66, 0) === 1)) { while (i + 1 < voci.length && (voci[i + 1].tipo === 'VERTEX' || voci[i + 1].tipo === 'ATTRIB')) seguito.push(voci[++i]); if (voci[i + 1] && voci[i + 1].tipo === 'SEQEND') i++; }
      if (v.tipo === 'SEQEND' || v.tipo === 'ATTDEF' || v.tipo === 'VERTEX' || v.tipo === 'ENDBLK') continue;
      if (!inBlocco && dxfN(v, 67, 0) === 1) { conta1(cx.conti, 'carta'); continue; }
      if (dxfN(v, 60, 0) === 1) { conta1(cx.conti, 'invisibili'); continue; }
      let nuovi = null;
      try {
        const base = comune(v);
        switch (v.tipo) {
          case 'LINE': nuovi = [{ tipo: 'linea', ...base, da: P(v), a: P(v, 11) }]; break;
          case 'CIRCLE': nuovi = dxfN(v, 40) > 0 ? girati(v, [{ tipo: 'cerchio', ...base, centro: P(v), raggio: dxfN(v, 40) * k }]) : []; break;
          case 'ARC': nuovi = dxfN(v, 40) > 0 ? girati(v, [{ tipo: 'arco', ...base, centro: P(v), raggio: dxfN(v, 40) * k, da: aNorma(dxfN(v, 50)), a: aNorma(dxfN(v, 51)) }]) : []; break;
          case 'LWPOLYLINE': {
            const vertici = [];
            for (const [codice, valore] of v.c) { if (codice === 10) vertici.push({ p: [parseFloat(valore) * k, 0], b: 0 }); else if (codice === 20 && vertici.length) vertici[vertici.length - 1].p[1] = parseFloat(valore) * k; else if (codice === 42 && vertici.length) vertici[vertici.length - 1].b = parseFloat(valore) || 0; }
            nuovi = girati(v, daVertici(base, vertici, !!(dxfN(v, 70, 0) & 1)));
            break;
          }
          case 'POLYLINE': {
            const bandiere = dxfN(v, 70, 0);
            if (bandiere & (16 | 64)) break;   // maglie e solidi a facce: non sono disegno in due dimensioni
            nuovi = girati(v, daVertici(base, seguito.filter(x => x.tipo === 'VERTEX' && !(dxfN(x, 70, 0) & 16)).map(x => ({ p: P(x), b: bandiere & 8 ? 0 : dxfN(x, 42, 0) })), !!(bandiere & 1)));
            break;
          }
          case 'ELLIPSE': { const da = dxfN(v, 41, 0), a = dxfN(v, 42, Math.PI * 2), intera = Math.abs(a - da - Math.PI * 2) < 1e-6 || Math.abs(a - da) < 1e-9; nuovi = spezzata(base, dxfEllisse(P(v), P(v, 11), dxfN(v, 40, 1), da, a), intera); break; }
          case 'SPLINE': { const punti = dxfSpline(v, k); nuovi = punti.length > 1 ? spezzata(base, punti, !!(dxfN(v, 70, 0) & 1)) : null; break; }
          case 'TEXT': nuovi = girati(v, scritta(v, base)); break;
          case 'MTEXT': nuovi = testoLungo(v, base); break;
          case 'ATTRIB': nuovi = girati(v, scritta(v, base)); break;
          case 'INSERT': nuovi = girati(v, inserimento(v, base, seguito)); break;
          case 'DIMENSION': nuovi = quota(v, base); break;
          case 'HATCH': nuovi = tratteggio(v, base); if (nuovi) nuovi = girati(v, nuovi); break;
          case 'SOLID': case 'TRACE': {
            const punti = [P(v), P(v, 11), P(v, 13), P(v, 12)].filter((p, j, tutti) => tutti.findIndex(q => pUguali(p, q)) === j);
            nuovi = punti.length < 3 ? [] : girati(v, [TIPI.tratteggio ? { tipo: 'tratteggio', ...base, contorno: punti, motivo: 'pieno', passo: 0.1, angolo: 0 } : { tipo: 'polilinea', ...base, punti, chiusa: true }]);
            break;
          }
          case 'LEADER': { const punti = dxfTutti(v, 10).map((x, j) => [x * k, dxfTutti(v, 20)[j] * k]); nuovi = punti.length > 1 ? [{ tipo: 'polilinea', ...base, punti, chiusa: false }] : []; break; }
        }
        // un oggetto che il suo tipo non accetta (una forma cambiata in un altro modulo) non deve far fallire tutto il file
        if (nuovi) nuovi = nuovi.filter(o => { try { oggettoControlla(o); return true; } catch (e) { conta1(cx.nonLetti, v.tipo); return false; } });
      } catch (e) { if (e.utente) throw e; nuovi = null; }
      if (nuovi) fuori.push(...nuovi); else conta1(cx.nonLetti, v.tipo);
    }
    return fuori;
  }

  const grezzi = converti(s.oggetti, false), oggetti = grezzi.map(o => ({ id: 'o' + cx.prossimo++, ...o }));
  // i blocchi: quelli con un nome vero ci sono tutti (sono la libreria del file), quelli senza nome solo se qualcuno li usa
  for (const b of s.blocchi) if (!/^\*/.test(b.nome) && b.nome && !dxfEUnSegno(b.nome)) blocco(b.nome);
  const blocchi = {};
  const tieni = nome => { const b = cx.pronti.get(nome.toLowerCase()); if (!b || blocchi[b.nome]) return; blocchi[b.nome] = { nome: b.nome, base: b.base, oggetti: b.oggetti, titolo: b.nome, descrizione: 'Blocco letto da un file ' + (opzioni.origine || 'DXF') + ', ' + conta(b.oggetti.length, 'oggetto', 'oggetti'), categoria: 'disegno' }; for (const o of b.oggetti) if (o.tipo === 'inserimento') tieni(o.blocco); };
  for (const [, b] of cx.pronti) if (b && (!/^\*/.test(b.nome) || cx.usati.has(b.nome))) tieni(b.nome);

  // ---------- il rapporto: che cosa è entrato, che cosa no ----------
  const doc = { oggetti, lucidi: cx.elenco, blocchi, ...(Object.keys(cx.texture.texture).length ? { texture: cx.texture.texture } : {}), corrente: lucido(variabile('$CLAYER', 8, '0')).id, prossimo: cx.prossimo };
  const stiliQuota = TIPI.quota ? cx.stili.stili() : [], usuale = stiliQuota.find(x => x.nome.toLowerCase() === String(variabile('$DIMSTYLE', 2, '')).toLowerCase());
  if (stiliQuota.length) Object.assign(doc, { stiliQuota, ...(cx.stili.scala ? { scala: cx.stili.scala } : {}), ...(usuale ? { stileQuota: usuale.nome } : {}) });
  if (TIPI.quota) for (const [i, campi] of disOrdinaFile({ ...doc }, grezzi.map((o, i) => (cx.quoteLibere.has(o) ? i : -1)).filter(i => i >= 0))) oggetti[i] = { ...oggetti[i], ...campi };
  if (!cx.lucidi.get(String(variabile('$CLAYER', 8, '0')).toLowerCase()).visibile) doc.corrente = (cx.elenco.find(l => l.visibile && !l.bloccato) || cx.elenco[0]).id;
  const avvisi = [], origine = opzioni.origine || 'DXF', nomiBlocchi = Object.keys(blocchi).length;
  const forzata = !!DXF_UNITA_SCELTE[opzioni.unita];
  avvisi.push('File ' + origine + (DXF_VERSIONI[sigla] ? ' di AutoCAD ' + DXF_VERSIONI[sigla] : sigla ? ' (' + sigla + ')' : '') + ': ' + conta(oggetti.length, 'oggetto letto', 'oggetti letti') + ', ' + conta(cx.elenco.length, 'lucido', 'lucidi') + (nomiBlocchi ? ', ' + conta(nomiBlocchi, 'blocco', 'blocchi') : '') + '.');
  if (forzata) avvisi.push('Unità scelte da te: ' + nomeUnita + (k === 1 ? '.' : ', misure convertite in metri.'));
  else if (nomeUnita) avvisi.push('Unità del file: ' + nomeUnita + (k === 1 ? '.' : ', misure convertite in metri.'));
  else avvisi.push('Il file non dichiara le unità: lette come metri. Se le misure non tornano, importalo di nuovo scegliendo centimetri o millimetri.');
  const ingombro = oggetti.length ? dxfIngombro(oggetti) : null;
  if (ingombro) avvisi.push('Il disegno misura ' + misura(ingombro.x2 - ingombro.x1) + ' x ' + misura(ingombro.y2 - ingombro.y1) + ' m.');
  const persi = Object.entries(cx.nonLetti).sort((a, b) => b[1] - a[1]), quantiPersi = persi.reduce((n, x) => n + x[1], 0);
  if (quantiPersi) avvisi.push(conta(quantiPersi, 'oggetto non letto', 'oggetti non letti') + ': ' + persi.map(([tipo, n]) => n + ' ' + tipo).join(', ') + '.');
  const c = cx.conti;
  if (c.curve) avvisi.push(conta(c.curve, 'curva (ellisse o spline) letta come polilinea approssimata', 'curve (ellissi o spline) lette come polilinee approssimate') + '.');
  if (c.blocchiAperti) avvisi.push(conta(c.blocchiAperti, 'blocco con scale diverse sui due assi: letto come oggetti sciolti', 'blocchi con scale diverse sui due assi: letti come oggetti sciolti') + '.');
  if (c.quoteAperte) avvisi.push(conta(c.quoteAperte, 'quota letta come disegno (linee e testo): non si aggiorna da sola.', 'quote lette come disegno (linee e testo): non si aggiornano da sole.'));
  if (c.tratteggiSemplici) avvisi.push(conta(c.tratteggiSemplici, 'tratteggio letto come solo contorno', 'tratteggi letti come solo contorno') + '.');
  if (doc.texture) avvisi.push(conta(Object.keys(doc.texture).length, 'motivo di tratteggio letto come texture', 'motivi di tratteggio letti come texture') + ': ' + Object.keys(doc.texture).slice(0, 8).join(', ') + '.');
  if (stiliQuota.length) avvisi.push(conta(stiliQuota.length, 'stile di quota letto', 'stili di quota letti') + ': ' + stiliQuota.slice(0, 8).map(x => x.nome).join(', ') + (cx.stili.scala ? '. Scala del disegno 1:' + String(cx.stili.scala).replace('.', ',') : '') + '.');
  if (c.motiviSemplici) avvisi.push(conta(c.motiviSemplici, 'motivo di tratteggio non riconosciuto, letto come linee', 'motivi di tratteggio non riconosciuti, letti come linee') + '.');
  if (c.carta) avvisi.push(conta(c.carta, 'oggetto dello spazio carta non letto', 'oggetti dello spazio carta non letti') + ': si legge solo il modello.');
  if (c.invisibili) avvisi.push(conta(c.invisibili, 'oggetto invisibile lasciato fuori', 'oggetti invisibili lasciati fuori') + '.');
  if (c.xref) avvisi.push(conta(c.xref, 'riferimento esterno (xref) non caricato', 'riferimenti esterni (xref) non caricati') + ': ' + [...cx.xref].join(', ') + '. Vanno collegati di nuovo come sottofondi.');
  if (cx.tipiLinea.size) avvisi.push('Tipi di linea non riconosciuti, letti come continua: ' + [...cx.tipiLinea].slice(0, 8).join(', ') + (cx.tipiLinea.size > 8 ? ' e altri ' + (cx.tipiLinea.size - 8) : '') + '.');
  return { doc, avvisi, rapporto: { versione: sigla, unita: nomeUnita, fattore: k, letti: oggetti.length, nonLetti: { ...cx.nonLetti }, conti: { ...c }, xref: [...cx.xref] } };
}

// dxfIngombro(oggetti) -> il riquadro dei loro punti (grossolano: basta per dire quanto è grande il disegno appena letto)
function dxfIngombro(oggetti) {
  const punti = [];
  for (const o of oggetti) for (const v of Object.values(o)) { if (ePunto(v)) punti.push(v); else if (Array.isArray(v) && v.length && ePunto(v[0])) for (const p of v) punti.push(p); }
  return punti.length ? rqDaPunti(punti) : null;
}
// dxfEllisse(centro, semiasse maggiore, rapporto, da, a) -> i punti (parametri in radianti)
function dxfEllisse(centro, maggiore, rapporto, da, a) {
  let fine = a;
  while (fine <= da + 1e-12) fine += Math.PI * 2;
  const passi = Math.max(8, Math.ceil((fine - da) / (DXF_PASSO_ARCO * Math.PI / 180))), punti = [];
  for (let i = 0; i <= passi; i++) { const t = da + (fine - da) * i / passi, c = Math.cos(t), s = Math.sin(t) * rapporto; punti.push([centro[0] + maggiore[0] * c - maggiore[1] * s, centro[1] + maggiore[1] * c + maggiore[0] * s]); }
  return punti;
}
// dxfSpline(voce, k) -> i punti di una spezzata che segue la curva: dai punti di controllo e dai nodi, oppure dai punti di passaggio
function dxfSpline(v, k) {
  const controllo = dxfTutti(v, 10).map((x, i) => [x * k, dxfTutti(v, 20)[i] * k]), nodi = dxfTutti(v, 40), pesi = dxfTutti(v, 41), grado = dxfN(v, 71, 3);
  const passaggio = dxfTutti(v, 11).map((x, i) => [x * k, dxfTutti(v, 21)[i] * k]);
  if (controllo.length <= grado || nodi.length < controllo.length + grado + 1) return passaggio.length > 1 ? passaggio : controllo;
  const n = controllo.length, t0 = nodi[grado], t1 = nodi[n], passi = Math.max(16, n * 8), punti = [];
  for (let i = 0; i <= passi; i++) {
    const t = i === passi ? t1 - (t1 - t0) * 1e-9 : t0 + (t1 - t0) * i / passi;
    let j = grado;
    while (j < n - 1 && nodi[j + 1] <= t) j++;
    const d = [];
    for (let r = 0; r <= grado; r++) { const w = pesi.length === n ? pesi[j - grado + r] : 1, c = controllo[j - grado + r]; d.push([c[0] * w, c[1] * w, w]); }
    for (let r = 1; r <= grado; r++) for (let q = grado; q >= r; q--) {
      const i0 = j - grado + q, den = nodi[i0 + grado - r + 1] - nodi[i0], alfa = den ? (t - nodi[i0]) / den : 0;
      d[q] = [0, 1, 2].map(x => (1 - alfa) * d[q - 1][x] + alfa * d[q][x]);
    }
    punti.push([d[grado][0] / d[grado][2], d[grado][1] / d[grado][2]]);
  }
  return punti;
}

// ---------- scrittura ----------
// dxfNumero(4.4) -> '4.4': fino a nove decimali, senza zeri in coda
const dxfNumero = n => { const t = (Math.abs(n) < 5e-10 ? 0 : n).toFixed(9).replace(/\.?0+$/, ''); return t.includes('.') ? t : t + '.0'; };
// i testi in un DXF di prima del 2007 sono in caratteri semplici: gli altri si scrivono come \U+00E8
const dxfSemplice = t => String(t).replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7e]/g, c => '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
const dxfNome = t => dxfSemplice(String(t).replace(/[<>\/\\":;?*|=,`]/g, '_')) || '_';

// dxfQuotaDisegno(quota) -> le primitive di una quota: linea di quota, linee di riferimento, tratti a 45 gradi e testo.
// È il disegno che va nel file accanto alla quota (gli altri programmi mostrano quello); se il tipo quota è registrato si usa il suo.
function dxfQuotaDisegno(o) {
  const dir = o.modo === 'orizzontale' ? [1, 0] : o.modo === 'verticale' ? [0, 1] : pPer(pMeno(o.a, o.da), 1 / (pDist(o.da, o.a) || 1));
  const sulla = p => pSomma(o.linea, pPer(dir, (p[0] - o.linea[0]) * dir[0] + (p[1] - o.linea[1]) * dir[1]));   // il piede di p sulla linea di quota
  const q1 = sulla(o.da), q2 = sulla(o.a), valore = pDist(q1, q2), h = o.altezza, ang = pAngolo(q1, q2), leggibile = ang > 90 + 1e-6 && ang <= 270 + 1e-6 ? aNorma(ang + 180) : ang;
  const tratto = q => ({ p: 'linea', punti: [pPolare(q, h * 0.5, leggibile + 45 + 180), pPolare(q, h * 0.5, leggibile + 45)] });
  return { valore, medio: pMedio(q1, q2), primitive: [{ p: 'linea', punti: [q1, q2] }, { p: 'linea', punti: [o.da, q1] }, { p: 'linea', punti: [o.a, q2] }, tratto(q1), tratto(q2),
    { p: 'testo', pos: pPolare(pMedio(q1, q2), h * 0.4, leggibile + 90), testo: o.testo || misura(valore), h, angolo: leggibile, all: 'centro' }] };
}

// dxfScrivi(doc, { versione: 'AC1018' | 'AC1015' }) -> { testo, avvisi }. AC1018 è AutoCAD 2004 (porta anche i colori veri), AC1015 è AutoCAD 2000.
// perLibreDWG: il dialetto che LibreDWG sa leggere quando il DXF serve solo a diventare un DWG (35-dwg.js).
function dxfScrivi(doc, opzioni = {}) {
  const versione = opzioni.versione === 'AC1015' ? 'AC1015' : 'AC1018', veri = versione !== 'AC1015';
  const reale = codice => codice >= 10 && codice < 60 || codice >= 110 && codice < 150 || codice >= 210 && codice < 240;   // i codici che portano una misura; gli altri sono testi, interi e maniglie
  const r = [], w = (codice, valore) => { r.push(String(codice).padStart(3, ' '), typeof valore === 'number' ? (reale(codice) ? dxfNumero(valore) : String(Math.round(valore))) : String(valore)); };
  let maniglia = 0x30;
  const nuova = () => (maniglia++).toString(16).toUpperCase();
  const note = {}, nota = k => { note[k] = (note[k] || 0) + 1; }, nonScritti = {}, lucidoNome = new Map(doc.lucidi.map(l => [l.id, dxfNome(l.nome)]));
  const H = { vport: '8', ltype: '5', layer: '2', style: '3', view: '6', ucs: '7', appid: '9', dimstyle: 'A', record: '1', radice: 'C', gruppi: 'D' };
  const standard = nuova(), stileQuote = nuova(), modello = nuova(), carta = nuova();

  // gli stili di quota (35-dxf-quote.js), e i blocchi da scrivere: quelli dei segni e del documento, più uno senza nome per ogni quota (il suo disegno)
  const stiliQuota = TIPI.quota ? dxfDimStili(doc, { w, nuova, perLibreDWG: opzioni.perLibreDWG }) : null, blocchiFile = [];   // { nome, record, base, oggetti: [() => scrive] }
  const nomiBlocco = new Map(Object.keys(doc.blocchi).map(n => [n, dxfNome(n)]));
  let quote = 0;

  const stile = (o, proprietario, sub) => {
    w(5, nuova()); w(330, proprietario); w(100, 'AcDbEntity'); w(8, lucidoNome.get(o.lucido) || '0');
    if (o.tipoLinea) w(6, DXF_TIPI_LINEA[o.tipoLinea] || 'CONTINUOUS');
    if (o.colore) { w(62, dxfAci(o.colore)); if (veri && /^#/.test(o.colore)) w(420, parseInt(o.colore.slice(1), 16)); }
    if (o.penna) w(370, Math.round(o.penna * 100));
    if (sub) w(100, sub);
  };
  // i vertici di una spezzata, ognuno con il "bulge" del lato che comincia lì, se è curvo
  const spezzataFile = (punti, archi, chiusa, o, proprietario) => {
    const curve = disArchi(punti, archi);
    w(0, 'LWPOLYLINE'); stile(o, proprietario, 'AcDbPolyline'); w(90, punti.length); w(70, chiusa ? 1 : 0); w(43, 0);
    punti.forEach((p, i) => { w(10, p[0]); w(20, p[1]); if (curve && curve[i] && (chiusa || i < punti.length - 1)) w(42, curve[i]); });
  };
  const xyz = (p, codice = 10) => { w(codice, p[0]); w(codice + 10, p[1]); w(codice + 20, 0); };
  // il blocco anonimo con il disegno di una quota: ogni parte con il colore e la penna che le dà lo stile, o con quelli della quota
  const disegnoQuota = (nome, record, o, primitive) => blocchiFile.push({ nome, record, base: [0, 0], anonimo: true, scrivi: () => { for (const prim of primitive) { const colore = prim.colore || o.colore, penna = prim.penna || o.penna; primitiva(prim, { lucido: o.lucido, ...(colore ? { colore } : {}), ...(penna ? { penna: dxfPennaFile(penna) / 100 } : {}) }, record); } } });
  const nomeStile = o => (stiliQuota ? stiliQuota.nome(o) : 'Standard'), aspettoQuota = o => stiliQuota && stiliQuota.scosta(o);
  // il centro del testo com'è disegnato, e se non sta al suo posto di sempre, a metà sopra la linea: allora il file deve dire che è messo a mano (128)
  const centroTesto = primitive => { const x = primitive.find(p => p.p === 'testo'); return x ? pPolare(x.pos, x.h / 2, x.angolo + 90) : null; }, fuoriPosto = o => !!o.testoIn || !disCiSta(o, doc).sta;
  // una primitiva (21-geometria.js) come oggetto del file: serve ai tipi che il DXF non conosce (muri, porte, finestre) e al disegno delle quote
  const primitiva = (prim, o, proprietario) => {
    const senzaTratto = prim.tipoLinea === 'nessuna';   // la primitiva è solo campitura (i muri): il contorno non si scrive
    if (senzaTratto && !(prim.p === 'linea' && prim.riempi === 'pieno')) return;
    if (prim.p === 'linea') {
      if (prim.punti.length < 2) return;
      if (senzaTratto) { /* solo il pieno, più sotto */ }
      else if (prim.punti.length === 2 && !prim.chiusa && !primCurva(prim)) { w(0, 'LINE'); stile(o, proprietario, 'AcDbLine'); xyz(prim.punti[0]); xyz(prim.punti[1], 11); }
      else spezzataFile(prim.punti, prim.archi, prim.chiusa, o, proprietario);
      if (prim.riempi === 'pieno' && prim.punti.length >= (primCurva(prim) ? 2 : 3)) campitura({ contorno: prim.punti, archi: prim.archi, isole: prim.isole, motivo: 'pieno', passo: 0.1, angolo: 0 }, o, proprietario);
    } else if (prim.p === 'cerchio') { w(0, 'CIRCLE'); stile(o, proprietario, 'AcDbCircle'); xyz(prim.c); w(40, prim.r); }
    else if (prim.p === 'arco') { w(0, 'ARC'); stile(o, proprietario, 'AcDbCircle'); xyz(prim.c); w(40, prim.r); w(100, 'AcDbArc'); w(50, aNorma(prim.da)); w(51, aNorma(prim.a)); }
    else if (prim.p === 'testo') scritta({ pos: prim.pos, testo: prim.testo, altezza: prim.h, angolo: prim.angolo || 0, all: prim.all || 'sx' }, o, proprietario);
  };
  const scritta = (t, o, proprietario) => {
    if (!String(t.testo).trim()) return;
    const all = { sx: 0, centro: 1, dx: 2 }[t.all] || 0;
    w(0, 'TEXT'); stile(o, proprietario, 'AcDbText'); xyz(t.pos); w(40, t.altezza); w(1, dxfSemplice(t.testo.replace(/⌀/g, '%%c').replace(/°/g, '%%d'))); w(50, aNorma(t.angolo || 0)); w(7, 'Standard');
    if (all) { w(72, all); xyz(t.pos, 11); }
    w(100, 'AcDbText'); w(73, 0);
  };
  const campitura = (t, o, proprietario) => {
    const proprio = t.texture ? texMotivoFile(t, doc) : null, rette = proprio ? proprio.rette : LIB_MOTIVI[t.motivo] ? libMotivoRette(t.motivo, t.passo, t.angolo).map(r => (t.partenza ? { ...r, base: pSomma(r.base, t.partenza) } : r)) : null;   // i motivi della libreria: il nome dice quale, il disegno sta nel file
    const pieno = t.motivo === 'pieno', angoli = pieno ? [] : t.motivo === 'incrociato' ? [t.angolo, t.angolo + 90] : [t.angolo];
    w(0, 'HATCH'); stile(o, proprietario, 'AcDbHatch'); xyz([0, 0]); w(210, 0); w(220, 0); w(230, 1); w(2, pieno ? 'SOLID' : proprio ? proprio.nome : rette ? 'LUCIDO_' + t.motivo.toUpperCase() : '_USER'); w(70, pieno ? 1 : 0); w(71, 0);
    const giri = [{ punti: t.contorno, archi: t.archi }, ...(t.isole || [])];
    w(91, giri.length);
    giri.forEach(({ punti, archi }, n) => {   // 3: il contorno di fuori; 18: un'isola. 42 è la curva del lato che parte da quel punto
      const curvi = disArchi(punti, archi);
      w(92, n ? 18 : 3); w(72, curvi ? 1 : 0); w(73, 1); w(93, punti.length);
      punti.forEach((p, i) => { w(10, p[0]); w(20, p[1]); if (curvi) w(42, curvi[i]); });
      w(97, 0);
    });
    w(75, 0); w(76, pieno ? 1 : rette ? 2 : 0);
    if (rette) { w(52, aNorma(t.angolo)); w(41, proprio ? proprio.scala : t.passo); w(77, 0); w(78, rette.length); for (const f of rette) { w(53, f.angolo); w(43, f.base[0]); w(44, f.base[1]); w(45, f.salto[0]); w(46, f.salto[1]); w(79, f.tratti.length); f.tratti.forEach((x, i) => w(49, i % 2 ? -x : x)); } }
    else if (!pieno) { w(52, aNorma(t.angolo)); w(41, 1); w(77, 0); w(78, angoli.length); for (const a of angoli) { const rad = a * Math.PI / 180; w(53, aNorma(a)); w(43, t.partenza ? t.partenza[0] : 0); w(44, t.partenza ? t.partenza[1] : 0); w(45, -Math.sin(rad) * t.passo); w(46, Math.cos(rad) * t.passo); w(79, 0); } }
    w(98, 0);
  };
  // retino(tratteggio): il fondo, poi il motivo. Una texture con curve non sta nel motivo di un HATCH: si scrive come linee e archi, e l'avviso lo dice.
  const retino = (t, o, proprietario) => {
    if (INCHIOSTRI.includes(t.fondo)) campitura({ ...t, texture: undefined, motivo: 'pieno' }, { ...o, colore: t.fondo }, proprietario); else if (t.fondo) nota('fondi');
    if (!t.texture || !texDi(doc, t.texture) || texMotivoFile(t, doc)) return campitura(t.texture && !texDi(doc, t.texture) ? { ...t, texture: undefined } : t, o, proprietario);
    const pezzi = TIPI.tratteggio.primitive({ ...t, fondo: undefined }, doc).filter(x => x.riempi !== 'campitura');
    if (!pezzi.length) return nota('fitte');
    nota('sciolte'); pezzi.forEach(x => primitiva(x, o, proprietario));
  };
  // oggetto(o, proprietario): scrive un oggetto del documento. In un blocco gli inserimenti e le quote valgono allo stesso modo.
  const oggetto = (o, proprietario) => {
    switch (o.tipo) {
      case 'linea': w(0, 'LINE'); stile(o, proprietario, 'AcDbLine'); xyz(o.da); xyz(o.a, 11); return;
      case 'polilinea': if (o.punti.length < 2) { nonScritti.polilinea = (nonScritti.polilinea || 0) + 1; return; } spezzataFile(o.punti, o.archi, o.chiusa, o, proprietario); return;
      case 'cerchio': w(0, 'CIRCLE'); stile(o, proprietario, 'AcDbCircle'); xyz(o.centro); w(40, o.raggio); return;
      case 'arco': w(0, 'ARC'); stile(o, proprietario, 'AcDbCircle'); xyz(o.centro); w(40, o.raggio); w(100, 'AcDbArc'); w(50, aNorma(o.da)); w(51, aNorma(o.a)); return;
      case 'testo': scritta({ ...o, pos: testoPosto(o, doc), altezza: altezzaVera(o, doc) }, o, proprietario); return;
      case 'inserimento':
        if (!nomiBlocco.has(o.blocco)) { nonScritti['inserimento senza blocco'] = (nonScritti['inserimento senza blocco'] || 0) + 1; return; }
        w(0, 'INSERT'); stile(o, proprietario, 'AcDbBlockReference'); w(2, nomiBlocco.get(o.blocco)); xyz(o.pos); w(41, o.specchio ? -o.scala : o.scala); w(42, o.scala); w(43, o.scala); w(50, aNorma(o.angolo || 0)); return;
      case 'tratteggio': if (Array.isArray(o.contorno) && o.contorno.length >= (disArchi(o.contorno, o.archi) ? 2 : 3)) { const visto = libTratteggioPerScala(o, doc.scala); if (visto) retino(visto, o, proprietario); else nonScritti['superficie che a questa scala non si disegna'] = (nonScritti['superficie che a questa scala non si disegna'] || 0) + 1; } else nonScritti.tratteggio = (nonScritti.tratteggio || 0) + 1; return;
      case 'quota': {
        if (!ePunto(o.da) || !ePunto(o.a) || !ePunto(o.linea)) { nonScritti.quota = (nonScritti.quota || 0) + 1; return; }
        const d = dxfQuotaDisegno({ testo: '', modo: 'allineata', ...o, altezza: altezzaVera(o, doc) || 0.2 }), nome = '*D' + (++quote), record = nuova();
        const primitive = TIPI.quota ? TIPI.quota.primitive(o, doc) : d.primitive;
        disegnoQuota(nome, record, o, primitive);
        w(0, 'DIMENSION'); stile(o, proprietario, 'AcDbDimension'); w(2, nome); xyz(o.linea); xyz(centroTesto(primitive) || d.medio, 11); w(70, (o.modo === 'allineata' ? 33 : 32) + (TIPI.quota && fuoriPosto(o) ? 128 : 0)); w(71, 5); w(1, dxfSemplice(o.testo || '')); w(3, nomeStile(o));
        w(100, 'AcDbAlignedDimension'); xyz(o.da, 13); xyz(o.a, 14);
        // l'angolo sta prima del segno della quota ruotata; LibreDWG lo capisce solo se viene dopo
        if (o.modo !== 'allineata') { if (!opzioni.perLibreDWG) w(50, o.modo === 'verticale' ? 90 : 0); w(100, 'AcDbRotatedDimension'); if (opzioni.perLibreDWG) w(50, o.modo === 'verticale' ? 90 : 0); }
        aspettoQuota(o);
        return;
      }
      case 'quota-angolare': case 'quota-raggiale': {
        if (!TIPI[o.tipo]) { nonScritti[o.tipo] = (nonScritti[o.tipo] || 0) + 1; return; }
        const nome = '*D' + (++quote), primitive = TIPI[o.tipo].primitive(o, doc), testata = (def, medio, genere) => { w(0, 'DIMENSION'); stile(o, proprietario, 'AcDbDimension'); w(2, nome); xyz(def); xyz(medio, 11); w(70, genere); w(71, 5); w(1, dxfSemplice(o.testo || '')); w(3, nomeStile(o)); };
        disegnoQuota(nome, nuova(), o, primitive);
        if (o.tipo === 'quota-angolare') { const q = disAngolare(o); testata(o.linea, centroTesto(primitive) || pPolare(q.c, q.r, q.da + q.valore / 2), o.testoIn ? 165 : 37); w(100, 'AcDb3PointAngularDimension'); xyz(o.da, 13); xyz(o.a, 14); xyz(o.vertice, 15); }
        else { const q = disRaggiale(o), { medio } = disRaggialeTesto(o, doc); testata(o.diametro ? q.opposto : o.centro, medio, o.diametro ? 163 : 164); w(100, o.diametro ? 'AcDbDiametricDimension' : 'AcDbRadialDimension'); xyz(q.bordo, 15); w(40, 0); }
        aspettoQuota(o);
        return;
      }
      default: {
        // un tipo che il DXF non ha (muro, porta, finestra, nuvola): si scrive il suo disegno
        const tipo = TIPI[o.tipo], primitive = tipo ? tipo.primitive(o, doc) : [];
        if (!primitive.length) { nonScritti[o.tipo] = (nonScritti[o.tipo] || 0) + 1; return; }
        if (!primitive.some(prim => prim.tipoLinea !== 'nessuna' || prim.riempi === 'pieno')) { nonScritti[o.tipo] = (nonScritti[o.tipo] || 0) + 1; return; }
        for (const prim of primitive) { const s = primStile(prim, o); primitiva(prim, DXF_TIPI_LINEA[prim.tipoLinea] || prim.colore || prim.penna ? { ...o, ...s, tipoLinea: DXF_TIPI_LINEA[s.tipoLinea] ? s.tipoLinea : o.tipoLinea } : o, proprietario); }
      }
    }
  };

  // Gli oggetti si scrivono per primi in una fila a parte: così si sa quali blocchi delle quote servono prima di scrivere le tabelle.
  for (const b of stiliQuota ? stiliQuota.blocchi : []) blocchiFile.push({ nome: b.nome, record: b.record, base: [0, 0], scrivi: () => { for (const prim of b.primitive) primitiva(prim, { lucido: null }, b.record); } });
  for (const [nome, b] of Object.entries(doc.blocchi)) { const record = nuova(); blocchiFile.push({ nome: nomiBlocco.get(nome), record, base: b.base || [0, 0], scrivi: () => { for (const o of libOggettiPerScala(b, doc.scala)) oggetto(o, record); } }); }
  for (const o of doc.oggetti) oggetto(o, modello);
  const entita = r.splice(0);
  // i blocchi: scrivendo il loro contenuto possono nascerne altri (le quote dentro un blocco)
  const corpi = [];
  for (let i = 0; i < blocchiFile.length; i++) {
    const b = blocchiFile[i], inizio = nuova(), fine = nuova();
    w(0, 'BLOCK'); w(5, inizio); w(330, b.record); w(100, 'AcDbEntity'); w(8, '0'); w(100, 'AcDbBlockBegin'); w(2, b.nome); w(70, b.anonimo ? 1 : 0); xyz(b.base); w(3, b.nome); w(1, '');
    b.scrivi();
    w(0, 'ENDBLK'); w(5, fine); w(330, b.record); w(100, 'AcDbEntity'); w(8, '0'); w(100, 'AcDbBlockEnd');
    corpi.push(r.splice(0));
  }

  const tutto = docIngombro(doc, { soloVisibili: false }), vuoto = rqEVuoto(tutto), est = vuoto ? { x1: 0, y1: 0, x2: 10, y2: 7 } : tutto;
  const sezione = nome => { w(0, 'SECTION'); w(2, nome); }, fineSezione = () => w(0, 'ENDSEC');
  const variabile = (nome, ...coppie) => { w(9, nome); for (let i = 0; i < coppie.length; i += 2) w(coppie[i], coppie[i + 1]); };
  const corrente = doc.lucidi.find(l => l.id === doc.corrente) || doc.lucidi[0];

  sezione('HEADER');
  variabile('$ACADVER', 1, versione); variabile('$ACADMAINTVER', 70, 6); variabile('$DWGCODEPAGE', 3, 'ANSI_1252');
  variabile('$INSBASE', 10, 0, 20, 0, 30, 0); variabile('$EXTMIN', 10, est.x1, 20, est.y1, 30, 0); variabile('$EXTMAX', 10, est.x2, 20, est.y2, 30, 0);
  variabile('$LIMMIN', 10, est.x1, 20, est.y1); variabile('$LIMMAX', 10, est.x2, 20, est.y2);
  variabile('$LTSCALE', 40, doc.scala / 100 || 1); variabile('$TEXTSIZE', 40, 0.2); variabile('$TEXTSTYLE', 7, 'Standard'); variabile('$CLAYER', 8, dxfNome(corrente.nome)); variabile('$CELTYPE', 6, 'ByLayer'); variabile('$CECOLOR', 62, 256);
  if (!stiliQuota || !stiliQuota.testata(variabile)) { variabile('$DIMSCALE', 40, 1); variabile('$DIMTXT', 40, 0.2); variabile('$DIMSTYLE', 2, 'Standard'); }
  variabile('$LUNITS', 70, 2); variabile('$LUPREC', 70, 2); variabile('$AUNITS', 70, 0); variabile('$AUPREC', 70, 2);
  variabile('$INSUNITS', 70, 6); variabile('$MEASUREMENT', 70, 1); variabile('$LWDISPLAY', 290, 1);
  w(9, '$HANDSEED'); const semePosto = r.length; w(5, 'FFFF');
  fineSezione();
  if (!opzioni.perLibreDWG) { sezione('CLASSES'); fineSezione(); }   // LibreDWG non accetta la sezione vuota: per il DWG si lascia fuori

  sezione('TABLES');
  const tabella = (nome, h, quante, sub) => { w(0, 'TABLE'); w(2, nome); w(5, h); w(330, 0); w(100, 'AcDbSymbolTable'); w(70, quante); if (sub) { w(100, sub); } };
  const voce = (genere, h, madre, sub, codiceManiglia = 5) => { w(0, genere); w(codiceManiglia, h); w(330, madre); w(100, 'AcDbSymbolTableRecord'); w(100, sub); };
  tabella('VPORT', H.vport, 1);
  voce('VPORT', nuova(), H.vport, 'AcDbViewportTableRecord'); w(2, '*ACTIVE'); w(70, 0); w(10, 0); w(20, 0); w(11, 1); w(21, 1); w(12, (est.x1 + est.x2) / 2); w(22, (est.y1 + est.y2) / 2); w(13, 0); w(23, 0); w(14, 0.05); w(24, 0.05); w(15, 0.5); w(25, 0.5);
  w(16, 0); w(26, 0); w(36, 1); w(17, 0); w(27, 0); w(37, 0); w(40, Math.max(est.y2 - est.y1, (est.x2 - est.x1) / 1.6, 1e-3) * 1.1); w(41, 1.6); w(42, 50); w(43, 0); w(44, 0); w(50, 0); w(51, 0); w(71, 0); w(72, 100); w(73, 1); w(74, 3); w(75, 0); w(76, 0); w(77, 0); w(78, 0);
  w(0, 'ENDTAB');
  const tipi = [['ByBlock', '', []], ['ByLayer', '', []], ['CONTINUOUS', 'Solid line', []], ['DASHED', 'Dashed __ __ __ __ __ __', [0.5, -0.25]], ['DOT', 'Dot . . . . . . . . . . .', [0, -0.25]], ['DASHDOT', 'Dash dot __ . __ . __ . __', [0.5, -0.25, 0, -0.25]], ...Object.values(LIB_TRATTI).map(t => t.dxf)];
  tabella('LTYPE', H.ltype, tipi.length);
  for (const [nome, descrizione, tratti] of tipi) { voce('LTYPE', nuova(), H.ltype, 'AcDbLinetypeTableRecord'); w(2, nome); w(70, 0); w(3, descrizione); w(72, 65); w(73, tratti.length); w(40, tratti.reduce((s, x) => s + Math.abs(x), 0)); for (const t of tratti) { w(49, t); w(74, 0); } }
  w(0, 'ENDTAB');
  tabella('LAYER', H.layer, doc.lucidi.length);
  const nomiScritti = new Set();
  for (const l of doc.lucidi) {
    let nome = lucidoNome.get(l.id);
    while (nomiScritti.has(nome.toLowerCase())) { nome += '_'; lucidoNome.set(l.id, nome); }
    nomiScritti.add(nome.toLowerCase());
    voce('LAYER', nuova(), H.layer, 'AcDbLayerTableRecord'); w(2, nome); w(70, l.bloccato ? 4 : 0); w(62, dxfAci(l.colore || 'nero') * (l.visibile === false ? -1 : 1));
    if (veri && /^#/.test(l.colore || '')) w(420, parseInt(l.colore.slice(1), 16));
    w(6, DXF_TIPI_LINEA[l.tipoLinea] || 'CONTINUOUS'); w(370, Math.round((l.penna || 0.25) * 100));
  }
  if (!nomiScritti.has('0')) { voce('LAYER', nuova(), H.layer, 'AcDbLayerTableRecord'); w(2, '0'); w(70, 0); w(62, 7); w(6, 'CONTINUOUS'); }
  w(0, 'ENDTAB');
  tabella('STYLE', H.style, 1);
  voce('STYLE', standard, H.style, 'AcDbTextStyleTableRecord'); w(2, 'Standard'); w(70, 0); w(40, 0); w(41, 1); w(50, 0); w(71, 0); w(42, 0.2); w(3, 'txt'); w(4, '');
  w(0, 'ENDTAB');
  tabella('VIEW', H.view, 0); w(0, 'ENDTAB');
  tabella('UCS', H.ucs, 0); w(0, 'ENDTAB');
  tabella('APPID', H.appid, stiliQuota ? 2 : 1);
  for (const nome of stiliQuota ? ['ACAD', 'LUCIDO'] : ['ACAD']) { voce('APPID', nuova(), H.appid, 'AcDbRegAppTableRecord'); w(2, nome); w(70, 0); }
  w(0, 'ENDTAB');
  tabella('DIMSTYLE', H.dimstyle, 1 + (stiliQuota ? stiliQuota.quante : 0), 'AcDbDimStyleTable');
  voce('DIMSTYLE', stileQuote, H.dimstyle, 'AcDbDimStyleTableRecord', 105); w(2, 'Standard'); w(70, 0); w(40, 1); w(41, 0.1); w(42, 0.05); w(44, 0.1); w(140, 0.2); w(147, 0.05); w(77, 1); w(271, 2); w(340, standard);
  if (stiliQuota) stiliQuota.voci(voce, H.dimstyle, standard);
  w(0, 'ENDTAB');
  tabella('BLOCK_RECORD', H.record, blocchiFile.length + 2);
  for (const [nome, h] of [['*Model_Space', modello], ['*Paper_Space', carta], ...blocchiFile.map(b => [b.nome, b.record])]) { voce('BLOCK_RECORD', h, H.record, 'AcDbBlockTableRecord'); w(2, nome); w(340, 0); }
  w(0, 'ENDTAB');
  fineSezione();

  sezione('BLOCKS');
  for (const [nome, h, spazioCarta] of [['*Model_Space', modello, false], ['*Paper_Space', carta, true]]) {
    w(0, 'BLOCK'); w(5, nuova()); w(330, h); w(100, 'AcDbEntity'); if (spazioCarta) w(67, 1); w(8, '0'); w(100, 'AcDbBlockBegin'); w(2, nome); w(70, 0); xyz([0, 0]); w(3, nome); w(1, '');
    w(0, 'ENDBLK'); w(5, nuova()); w(330, h); w(100, 'AcDbEntity'); if (spazioCarta) w(67, 1); w(8, '0'); w(100, 'AcDbBlockEnd');
  }
  for (const corpo of corpi) for (const riga of corpo) r.push(riga);
  fineSezione();

  sezione('ENTITIES'); for (const riga of entita) r.push(riga); fineSezione();   // una alla volta: un disegno grande ha centinaia di migliaia di righe

  sezione('OBJECTS');
  w(0, 'DICTIONARY'); w(5, H.radice); w(330, 0); w(100, 'AcDbDictionary'); w(281, 1); w(3, 'ACAD_GROUP'); w(350, H.gruppi);
  w(0, 'DICTIONARY'); w(5, H.gruppi); w(330, H.radice); w(100, 'AcDbDictionary'); w(281, 1);
  fineSezione();
  w(0, 'EOF');
  r[semePosto + 1] = nuova();

  const persi = Object.entries(nonScritti), avvisi = [];
  if (persi.length) avvisi.push(conta(persi.reduce((n, x) => n + x[1], 0), 'oggetto non scritto', 'oggetti non scritti') + ': ' + persi.map(([tipo, n]) => n + ' ' + tipo).join(', ') + '.');
  if (note.sciolte) avvisi.push(conta(note.sciolte, 'texture con curve scritta', 'texture con curve scritte') + ' come linee e archi sciolti: il motivo di un tratteggio tiene solo tratti dritti.');
  if (note.fitte) avvisi.push(conta(note.fitte, 'texture con curve non scritta', 'texture con curve non scritte') + ': a questa scala è troppo fitta.');
  if (note.fondi) avvisi.push(conta(note.fondi, 'fondo tenue non scritto', 'fondi tenui non scritti') + ': il file tiene solo i fondi pieni.');
  if (stiliQuota && stiliQuota.soloNostri.length) avvisi.push('Stili di quota ' + stiliQuota.soloNostri.join(', ') + ': la lunghezza fissa delle linee di riferimento e lo spessore del segno non hanno posto nel formato. Gli altri programmi li mostrano finché non rigenerano la quota.');
  if (doc.sottofondi && doc.sottofondi.length) avvisi.push(conta(doc.sottofondi.length, 'sottofondo non scritto', 'sottofondi non scritti') + ': immagini, PDF e disegni collegati restano fuori dal file.');
  return { testo: r.join('\r\n') + '\r\n', avvisi };
}

// ---------- il formato, per il resto dell'app ----------
// L'ultimo rapporto di lettura o di scrittura resta qui per chi vuole mostrarlo (65-formati.js).
convertitore({
  nome: 'dxf', titolo: 'DXF', estensioni: ['.dxf'], mime: 'application/dxf', binario: true,
  leggi: (contenuto, { nome } = {}) => { const letto = dxfLeggi(contenuto); return { doc: letto.doc, avvisi: letto.avvisi }; },
  scrivi: (doc, opzioni) => dxfScrivi(doc, opzioni).testo
});
