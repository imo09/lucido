// DXF E STILI DI QUOTA: uno stile di quota è una voce DIMSTYLE con lo stesso nome. Motore, senza pagina: lo usa 35-dxf.js.
// Nel file le misure stanno in millimetri sulla carta e DIMSCALE le porta alla scala del disegno (1:100 in metri: 0,1). Ciò che DIMSTYLE non ha, la
// lunghezza fissa delle linee di riferimento, lo spessore del segno, i colori e le penne esatti, sta nei dati estesi della voce, sotto il nome LUCIDO:
// gli altri programmi li ignorano, ma la quota è disegnata nel suo blocco e la mostrano com'è finché non la rigenerano.

// le variabili: [codice in DIMSTYLE, nome nella testata, genere: n misura, i intero, t testo, b blocco della freccia]
const DXF_DIM = { scala: [40, '$DIMSCALE', 'n'], freccia: [41, '$DIMASZ', 'n'], distacco: [42, '$DIMEXO', 'n'], oltre: [44, '$DIMEXE', 'n'], prosegue: [46, '$DIMDLE', 'n'], testo: [140, '$DIMTXT', 'n'], tratto: [142, '$DIMTSZ', 'n'], fattore: [144, '$DIMLFAC', 'n'], stacco: [147, '$DIMGAP', 'n'],
  scritta: [3, '$DIMPOST', 't'], blocco: [342, '$DIMBLK', 'b'], colore: [176, '$DIMCLRD', 'i'], coloreRif: [177, '$DIMCLRE', 'i'], coloreTesto: [178, '$DIMCLRT', 'i'], penna: [371, '$DIMLWD', 'i'], pennaRif: [372, '$DIMLWE', 'i'], decimali: [271, '$DIMDEC', 'i'], gradi: [179, '$DIMADEC', 'i'] };
// sempre uguali: testo lungo la linea e sopra, linea anche quando i segni sono fuori, zeri e virgola
const DXF_DIM_FISSE = [[73, '$DIMTIH', 0], [74, '$DIMTOH', 0], [77, '$DIMTAD', 1], [78, '$DIMZIN', 0], [172, '$DIMTOFL', 1], [277, '$DIMLUNIT', 2], [278, '$DIMDSEP', 44]];
const DXF_PENNE = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];   // gli spessori che il formato ammette, in centesimi
const dxfPennaFile = mm => DXF_PENNE.reduce((a, b) => (Math.abs(b - mm * 100) < Math.abs(a - mm * 100) ? b : a));
const DXF_TRATTO = 2 * Math.SQRT2;   // un tratto obliquo è lungo tanto per ogni unità di DIMTSZ
// i blocchi dei segni, grandi uno e con la punta nell'origine, e che segno sono
const DXF_SEGNI = { _OPEN30: 'aperta', _OPEN: 'aperta', _OPEN90: 'aperta', _DOT: 'punto', _DOTSMALL: 'punto', _DOTBLANK: 'punto', _SMALL: 'punto', _ORIGIN: 'punto', _ORIGIN2: 'punto', _NONE: 'nessuno', _ARCHTICK: 'tratto', _OBLIQUE: 'tratto', _CLOSED: 'freccia', _CLOSEDBLANK: 'freccia', _CLOSEDFILLED: 'freccia', _BOXFILLED: 'freccia', _BOXBLANK: 'freccia', _DATUMFILLED: 'freccia', _DATUMBLANK: 'freccia', _INTEGRAL: 'tratto' };
const DXF_SEGNO_PRIM = { _OPEN30: [{ p: 'linea', punti: [[-1, 0.26794919], [0, 0], [-1, -0.26794919]] }, { p: 'linea', punti: [[-1, 0], [0, 0]] }], _DOT: [{ p: 'linea', punti: [[0.5, 0], [-0.5, 0]], archi: [1, 1], chiusa: true, riempi: 'pieno' }, { p: 'linea', punti: [[-0.5, 0], [-1, 0]] }], _NONE: [] };
const dxfSegnoBlocco = s => (s.segno === 'freccia' && s.aperta ? '_OPEN30' : { punto: '_DOT', nessuno: '_NONE' }[s.segno] || '');

// dxfDimVariabili(stile, scala, tonda) -> { scala: 0.1, freccia: 1.98, ... }: le variabili del file per quello stile. tonda: angoli e raggi, dove al tratto
// obliquo si sostituisce la freccia
function dxfDimVariabili(stile, scala, tonda) {
  const s = disStileIntero(stile), tratto = s.segno === 'tratto', a = s.segnoLungo / DIS_LUNGO[s.segno], tinta = c => (c ? dxfAci(c) : 0), penna = p => (p ? dxfPennaFile(p) : -2);
  return { scala: scala / 1000, freccia: tratto ? a * DIS_LUNGO.freccia : s.segnoLungo, distacco: s.distacco, oltre: s.oltre, prosegue: tratto && !tonda ? s.prosegue : 0, testo: s.altezzaCarta, tratto: tratto && !tonda ? s.segnoLungo / DXF_TRATTO : 0, fattore: DIS_UNITA[s.unita], stacco: s.stacco,
    scritta: s.prefisso || s.suffisso ? (s.prefisso || '') + '<>' + (s.suffisso || '') : '', blocco: dxfSegnoBlocco(s), colore: tinta(s.colore), coloreRif: tinta(s.coloreRif), coloreTesto: tinta(s.coloreTesto), penna: penna(s.penna), pennaRif: penna(s.pennaRif), decimali: s.decimali, gradi: s.decimali };
}
// dxfDimStili(doc, { w, nuova, perLibreDWG }) -> ciò che serve a scriverli, o null se il disegno non ne ha
//   nome(quota)      il nome da dare alla quota (codice 3): "Standard" per una senza stile
//   scosta(quota)    gli scostamenti suoi, se ha un'altezza del testo propria o se un tratto obliquo lì è una freccia (ACAD, DSTYLE)
//   blocchi          i blocchi dei segni da scrivere: { nome, record, primitive }; soloNostri: gli stili con misure che il formato non ha
//   voci(voce, madre, caratteri), testata(variabile)   le voci della tabella; le variabili dello stile corrente
function dxfDimStili(doc, { w, nuova, perLibreDWG }) {
  const stili = disStiliScritti(doc);
  if (!stili.length) return null;
  const scala = doc.scala > 0 ? doc.scala : 100, nomi = new Map(), presi = new Set(['standard']), blocchi = [], variabili = new Map(stili.map(s => [s.nome, dxfDimVariabili(s, scala)]));
  for (const s of stili) { let n = dxfNome(s.nome); while (presi.has(n.toLowerCase())) n += '_'; presi.add(n.toLowerCase()); nomi.set(s.nome, n); }
  for (const s of stili) { const nome = dxfSegnoBlocco(s); if (nome && !blocchi.some(b => b.nome === nome)) blocchi.push({ nome, record: nuova(), primitive: DXF_SEGNO_PRIM[nome] }); }
  const record = nome => (blocchi.find(b => b.nome === nome) || {}).record, suo = o => (o.stile && nomi.has(o.stile) ? disStileDi(doc, o.stile) : null);
  const scrivi = v => dxfSemplice(v.replace(/⌀/g, '%%c').replace(/°/g, '%%d'));
  const estesi = s => [['segnoPenna', s.segnoPenna], ['lungoRif', s.lungoRif], ...['penna', 'pennaRif'].map(k => [k, s[k] && dxfPennaFile(s[k]) / 100 !== s[k] ? s[k] : 0]), ...['colore', 'coloreRif', 'coloreTesto'].map(k => [k, perLibreDWG || /^#/.test(s[k] || '') ? s[k] : 0])].filter(x => x[1]);
  return {
    blocchi,
    nome: o => (suo(o) ? nomi.get(o.stile) : 'Standard'),
    scosta(o) {
      const s = suo(o), h = s && altezzaVera(o, doc) * 1000 / scala;
      if (!s) return;
      const base = variabili.get(s.nome), qui = dxfDimVariabili({ ...s, altezzaCarta: h }, scala, o.tipo !== 'quota'), altre = Object.keys(DXF_DIM).filter(k => (typeof qui[k] === 'number' ? Math.abs(qui[k] - base[k]) > 1e-6 : qui[k] !== base[k]));
      if (!altre.length) return;
      w(1001, 'ACAD'); w(1000, 'DSTYLE'); w(1002, '{');
      for (const k of altre) { const [codice, , genere] = DXF_DIM[k]; w(1070, codice); if (genere === 'n') w(1040, dxfNumero(qui[k])); else if (genere === 'i') w(1070, qui[k]); else w(1000, qui[k]); }
      w(1002, '}');
    },
    quante: stili.length,
    soloNostri: stili.filter(s => s.segnoPenna || s.lungoRif).map(s => s.nome),   // con misure che il formato non ha
    voci(voce, madre, caratteri) {
      for (const s of stili) {
        const v = variabili.get(s.nome);
        voce('DIMSTYLE', nuova(), madre, 'AcDbDimStyleTableRecord', 105); w(2, nomi.get(s.nome)); w(70, 0);
        if (v.scritta) w(3, scrivi(v.scritta));
        for (const [k, [codice, , genere]] of Object.entries(DXF_DIM)) if (genere === 'n' || genere === 'i') w(codice, v[k]);
        for (const [codice, , valore] of DXF_DIM_FISSE) w(codice, valore);
        w(340, caratteri);
        if (v.blocco) w(342, record(v.blocco));
        w(1001, 'LUCIDO'); w(1000, 'stile di quota'); for (const [k, x] of estesi(s)) w(1000, k + '=' + x);
      }
    },
    testata(variabile) {
      const s = nomi.has(doc.stileQuota) ? variabili.get(doc.stileQuota) : null;
      if (!s) return false;
      for (const [k, [, nome, genere]] of Object.entries(DXF_DIM)) variabile(nome, { n: 40, i: 70, t: 1, b: 1 }[genere], genere === 't' ? scrivi(s[k]) : s[k]);
      for (const [, nome, valore] of DXF_DIM_FISSE) variabile(nome, 70, valore);
      variabile('$DIMSTYLE', 2, nomi.get(doc.stileQuota));
      return true;
    }
  };
}

// dxfDimLettore(struttura, k, dwg) -> chi legge gli stili del file, con k i metri di un'unità. dwg: il file viene da LibreDWG, che perde i colori di
// una voce DIMSTYLE e non scrive gli zeri; i colori allora si prendono dai dati estesi.
//   scala            la scala del disegno che ne risulta, o null se il file non la dice
//   di(nome)         lo stile di lucido che ha quel nome nel file, o null per "Standard" e per chi non c'è
//   stili()          quelli da mettere nel disegno: gli usati, e tutti se il file viene da lucido
function dxfDimLettore(s, k, dwg) {
  const voci = new Map(), usati = new Set(), quote = [...s.oggetti, ...s.blocchi.flatMap(b => b.oggetti)].filter(v => v.tipo === 'DIMENSION').map(v => dxfS(v, 3).toLowerCase());
  for (const v of s.tabelle.DIMSTYLE || []) { const n = dxfS(v, 2); if (v.tipo === 'DIMSTYLE' && n && n.toLowerCase() !== 'standard' && !voci.has(n.toLowerCase())) voci.set(n.toLowerCase(), v); }
  const nostro = v => v.c.some(x => x[0] === 1001 && x[1].trim() === 'LUCIDO'), blocchi = new Map((s.tabelle.BLOCK_RECORD || []).map(v => [dxfS(v, 5).toUpperCase(), dxfS(v, 2).toUpperCase()]));
  const fattore = v => dxfN(v, 40, 1) || 1, comeScala = v => { const x = Math.round(fattore(v) * k * 1e6) / 1e3, h = dxfN(v, 140, 0); return x >= 1 && x <= 5000 && h >= 0.5 && h <= 20 ? x : null; };
  const scale = [...voci].filter(([n, v]) => quote.includes(n) || nostro(v)).map(([, v]) => comeScala(v)).filter(Boolean), scala = scale.length ? scale.reduce((a, b) => (scale.filter(x => x === b).length > scale.filter(x => x === a).length ? b : a)) : null;
  const letti = new Map(), leggi = v => {
    const mm = n => Math.round(n * fattore(v) * k * 1e6 / (scala || 100) * 10) / 1e4, c = codice => (v.c.some(x => x[0] === codice) ? dxfN(v, codice) : undefined), vale = (codice, per = 1) => (c(codice) === undefined ? undefined : mm(c(codice) * per));
    const blocco = (blocchi.get(dxfS(v, 342).toUpperCase()) || dxfS(v, 5)).toUpperCase(), scelto = c(142) > 0 ? 'tratto' : DXF_SEGNI[blocco] || DXF_SEGNI['_' + blocco] || 'freccia', segno = scelto === 'aperta' ? 'freccia' : scelto, cifre = (c(144) || 1) / k;
    const unita = Object.keys(DIS_UNITA).find(u => Math.abs(cifre / DIS_UNITA[u] - 1) < 1e-6) || 'm', [prima, ...dopo] = dxfScritta(v.c.filter(x => x[0] === 3).map(x => dxfUni(x[1])).join('')).split('<>'), tinta = codice => dxfColore(c(codice) === undefined ? NaN : c(codice), NaN) || undefined, penna = codice => (c(codice) >= 5 ? c(codice) / 100 : undefined);
    const stile = { nome: dxfS(v, 2).slice(0, 40), altezzaCarta: vale(140) > 0 ? vale(140) : DIS_QUOTA_CARTA, segno, unita, decimali: Math.max(0, Math.min(3, c(271) === undefined ? (dwg ? 0 : 2) : c(271))), ...(scelto === 'aperta' ? { aperta: true } : {}),
      segnoLungo: segno === 'nessuno' ? undefined : c(142) > 0 ? vale(142, DXF_TRATTO) : vale(41, segno === 'tratto' ? Math.SQRT2 : blocco === '_DOTSMALL' ? 0.5 : 1), prosegue: segno === 'tratto' ? vale(46) || 0 : undefined, distacco: vale(42), oltre: vale(44), stacco: c(147) < 0 ? undefined : vale(147),
      prefisso: dopo.length ? prima : undefined, suffisso: dopo.length ? dopo.join('<>') : prima || undefined, colore: tinta(176), coloreRif: tinta(177), coloreTesto: tinta(178), penna: penna(371), pennaRif: penna(372) };
    if (nostro(v)) for (const [, riga] of v.c.slice(v.c.findIndex(x => x[0] === 1001)).filter(x => x[0] === 1000)) {
      const [campo, valore] = riga.trim().split('='), genere = (DIS_STILE_CAMPI[campo] || {}).genere;
      // un colore o una penna esatti valgono solo se la voce dice ancora ciò che ne avevamo scritto: altrimenti li ha cambiati un altro programma
      if (genere === 'colore') { const scritto = c({ colore: 176, coloreRif: 177, coloreTesto: 178 }[campo]); if (disStileCampo(campo, valore) && (scritto === dxfAci(valore) || dwg && !scritto)) stile[campo] = valore; }
      else if (genere === 'mm') { const n = parseFloat(valore), codice = { penna: 371, pennaRif: 372 }[campo]; if (!codice || c(codice) === dxfPennaFile(n)) stile[campo] = n; }
    }
    // ciò che è uguale alla proporzione con l'altezza del testo si lascia automatico
    const p = disProporzioni(segno), via = Object.keys(p).filter(x => stile[x] !== undefined && Math.abs(stile[x] - p[x] * stile.altezzaCarta) < 2e-4);
    if (!(stile.altezzaCarta >= 0.1 && stile.altezzaCarta <= 50)) return null;   // misure di un'altra scala: le sue quote restano com'erano, con la loro altezza
    return disStilePulito(Object.fromEntries(Object.entries(stile).filter(([x, valore]) => valore !== undefined && valore !== '' && !via.includes(x))));
  };
  const di = nome => { const n = String(nome).toLowerCase(), v = voci.get(n); if (!v) return null; if (!letti.has(n)) letti.set(n, leggi(v)); if (letti.get(n)) usati.add(n); return letti.get(n); };
  return { scala, di, stili: () => { for (const [n, v] of voci) if (nostro(v)) di(n); return [...voci.keys()].filter(n => usati.has(n)).map(n => letti.get(n)); } };
}
// dxfEUnSegno('_Open30') -> true per i blocchi dei segni di quota: servono agli stili, non sono blocchi del disegno
const dxfEUnSegno = nome => Object.hasOwn(DXF_SEGNI, String(nome).toUpperCase());
