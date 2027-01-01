// TIPOLOGIE: di quali strati è fatto un muro, un solaio, un tetto. Motore, senza pagina: si prova con node (prove/tipologie.test.mjs).
//   nel documento   doc.tipologie = [{ id: 'k7', di: 'muro', codice: 'M01', titolo, strati: [{ materiale: 'EPS', spessore: 0.14, titolo }], origine, fonte, stato }]
//                   Il campo c'è solo se ce n'è almeno una. Un muro la indica con "tipologia"; "rovescio": true se il primo strato sta a destra.
//   pronte          TPL_PRONTE (37-libreria-stratigrafie.js): entrano nel disegno la prima volta che servono, e da lì sono del disegno
// Lo spessore di una tipologia è sempre la somma dei suoi strati: non si scrive da nessuna parte. Contratti: docs/contratti.md, sezione M.

const TPL_DI = { muro: ['Muri', 'M'], tramezzo: ['Tramezzi', 'T'], solaio: ['Solai e pavimenti', 'S'], tetto: ['Coperture', 'C'], terra: ['Contro terra', 'F'], controsoffitto: ['Controsoffitti', 'K'] };
const TPL_IN_PIEDI = ['muro', 'tramezzo'];   // queste si danno ai muri; le altre per ora sono sezioni da inserire
const TPL_TOLL = 0.0005;
const tplSpessore = t => Math.round(detSpesso(t.strati) * 1e5) / 1e5;
// tplPronta('M-CAPPOTTO-LATERIZIO') -> la tipologia pronta, nella forma del documento ma senza id e codice; undefined se non c'è
function tplPronta(id) {
  if (!Object.hasOwn(TPL_PRONTE, id)) return undefined;
  const [titolo, di, strati, altro = {}] = TPL_PRONTE[id];
  return { di, titolo, strati: strati.map(([materiale, spessore, suo]) => ({ materiale, spessore, ...(suo ? { titolo: suo } : {}) })), origine: { libreria: '{{NOME}}', nome: id }, fonte: libFonti(altro.fonte),
    ...(altro.stato ? { stato: altro.stato } : {}), ...(altro.nota ? { nota: altro.nota } : {}) };
}
// tplControlla(tipologia) -> la stessa, controllata; errore a parole se non va
function tplControlla(t) {
  const no = cosa => erroreUtente('Tipologia ' + ((t && (t.codice || t.titolo)) || '') + ': ' + cosa, 'argomento');
  if (!t || !TPL_DI[t.di]) throw no('il genere non va; va uno fra ' + Object.keys(TPL_DI).join(', '));
  if (!Array.isArray(t.strati) || !t.strati.length || t.strati.length > 30) throw no('servono da 1 a 30 strati');
  for (const s of t.strati) {
    if (!s || !mtrDi(s.materiale)) throw no('il materiale ' + (s && s.materiale) + ' non c\'è');
    if (!Number.isFinite(s.spessore) || s.spessore < 0 || s.spessore > 5 || (s.spessore === 0 && !mtrDi(s.materiale).linea)) throw no('lo spessore di ' + mtrDi(s.materiale).titolo + ' non va');
  }
  if (!(tplSpessore(t) > 0)) throw no('lo spessore totale è zero');
  return t;
}
const tplTutte = doc => (doc && Array.isArray(doc.tipologie) ? doc.tipologie : NESSUNO);
const tplDi = (doc, id) => (id ? tplTutte(doc).find(t => t.id === id) : undefined);
// tplDocControlla(doc): all'apertura restano solo quelle buone; un muro che ne indica una che non c'è si disegna senza strati
function tplDocControlla(doc) {
  const visti = new Set(), buone = tplTutte(doc).filter(t => { try { tplControlla(t); return typeof t.id === 'string' && typeof t.codice === 'string' && !visti.has(t.id) && !!visti.add(t.id); } catch (e) { return false; } });
  if (buone.length) doc.tipologie = buone; else delete doc.tipologie;
}
const tplScrivi = (ctx, tipologie) => ctx.t.op({ su: 'doc', fa: 'cambia', campi: { tipologie: tipologie.length ? tipologie : undefined } });
// tplCodice(doc, 'muro') -> 'M02': il primo libero
function tplCodice(doc, di) { const usati = new Set(tplTutte(doc).map(t => t.codice)), sigla = TPL_DI[di][1]; for (let n = 1; ; n++) { const c = sigla + String(n).padStart(2, '0'); if (!usati.has(c)) return c; } }
// tplCerca(doc, 'M01') -> { del: tipologia del disegno } o { pronta: id } o null. Vale l'id, il codice, il nome della libreria o un titolo che ne indichi una sola
function tplCerca(doc, testo) {
  const c = libChiave(testo), mie = tplTutte(doc), pronte = Object.keys(TPL_PRONTE);
  const mia = mie.find(t => t.id === testo) || mie.find(t => libChiave(t.codice) === c) || mie.find(t => t.origine && t.origine.nome === c && !t.cambiata) || mie.find(t => libChiave(t.titolo) === c);
  if (mia) return { del: mia };
  if (Object.hasOwn(TPL_PRONTE, c)) return { pronta: c };
  const dentro = c ? pronte.filter(id => libCorrisponde({ nome: id, titolo: TPL_PRONTE[id][0], parole: '' }, testo)) : [], esatta = pronte.find(id => libChiave(TPL_PRONTE[id][0]) === c);
  return esatta ? { pronta: esatta } : dentro.length === 1 ? { pronta: dentro[0] } : null;
}
// tplMetti(ctx, testo) -> la tipologia del disegno con quel nome; una pronta ci entra, con il primo codice libero
function tplMetti(ctx, testo) {
  const t = tplCerca(ctx.doc, testo);
  if (!t) throw erroreUtente('La tipologia ' + testo + ' non c\'è, oppure il nome ne indica più di una. L\'elenco lo dà il comando LIBRERIA, categoria stratigrafie', 'argomento');
  if (t.del) return t.del;
  const p = tplPronta(t.pronta), nuova = { id: docIdNuovo(ctx.doc, 'k'), codice: tplCodice(ctx.doc, p.di), ...p };
  tplScrivi(ctx, [...tplTutte(ctx.doc), nuova]);
  return nuova;
}
// tplAccogli(ctx, tipologie) -> una funzione che riscrive gli oggetti venuti da un altro disegno: le tipologie uguali si riusano, le altre si aggiungono
function tplAccogli(ctx, tipologie) {
  const buone = (Array.isArray(tipologie) ? tipologie : []).filter(t => { try { return !!tplControlla(t); } catch (e) { return false; } }), nuovi = new Map();
  const firma = t => JSON.stringify([t.di, t.titolo, t.strati.map(s => [s.materiale, s.spessore, s.titolo || ''])]), dai = t => {
    if (nuovi.has(t.id)) return nuovi.get(t.id);
    const uguale = tplTutte(ctx.doc).find(x => firma(x) === firma(t)), codice = tplTutte(ctx.doc).some(x => x.codice === t.codice) ? tplCodice(ctx.doc, t.di) : t.codice;
    const id = uguale ? uguale.id : docIdNuovo(ctx.doc, 'k');
    if (!uguale) tplScrivi(ctx, [...tplTutte(ctx.doc), { ...copia(t), id, codice }]);
    nuovi.set(t.id, id);
    return id;
  };
  return o => { if (!o.tipologia) return o; const t = buone.find(x => x.id === o.tipologia); return t ? { ...o, tipologia: dai(t) } : { ...o, tipologia: undefined }; };
}
// tplScelte(doc, oggetti) -> { tipologie } con quelle che gli oggetti indicano, o {}
function tplScelte(doc, oggetti) { const ids = new Set(oggetti.map(o => o.tipologia).filter(Boolean)), t = tplTutte(doc).filter(x => ids.has(x.id)); return t.length ? { tipologie: t } : {}; }

// tplDelMuro(doc, muro) -> la sua tipologia se vale ancora: il muro ha lo spessore degli strati. Cambiato a mano, resta com'è e si disegna senza strati
function tplDelMuro(doc, o) { const t = tplDi(doc, o.tipologia); return t && Math.abs(tplSpessore(t) - o.spessore) < TPL_TOLL ? t : undefined; }
// tplFinoA(a, b, altri) -> dove finiscono gli strati di un muro che arriva dentro un altro: il bordo a-b tagliato dove entra nel suo corpo
function tplFinoA(a, b, altri) {
  const dentro = altri.filter(x => !x.pilastro && poligonoContiene(x.poligono, b) && !poligonoContiene(x.poligono, a));
  let fine = b;
  for (const x of dentro) x.poligono.forEach((p, i) => { const q = segIncrocio(a, b, p, x.poligono[(i + 1) % x.poligono.length]); if (q && pDist(a, q) < pDist(a, fine)) fine = q; });
  return fine;
}
// tplMuroSegni(doc, muro, tratti, scala) -> le primitive degli strati. tratti: i pezzi pieni fra un vano e l'altro, [destra inizio, destra fine, sinistra fine, sinistra inizio].
// Fino a 1:35 ogni strato ha la sua campitura; a 1:50 restano le linee, e solo se fra loro ci stanno 0,4 mm sulla carta.
function tplMuroSegni(doc, o, tratti, scala) {
  const t = tplDelMuro(doc, o);
  if (!t || libLivello(scala) > 50) return [];
  const fini = libLivello(scala) === 20, pezzi = detPosti(o.rovescio ? t.strati.slice().reverse() : t.strati), tutto = o.spessore, prim = [];
  const fra = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], verso = pAngolo(o.da, o.a);
  for (const [ld, lf, rf, rd] of tratti) {
    const linea = k => [fra(rd, ld, k), fra(rf, lf, k)];
    pezzi.forEach((s, i) => {
      const m = mtrDi(s.materiale), k0 = s.da / tutto, k1 = s.a / tutto, carta = s.spessore * 1000 / scala;
      if (m.linea) { if (fini) prim.push({ p: 'linea', punti: linea((k0 + k1) / 2), penna: m.penna, ...(m.linea === 'continua' ? {} : { tipoLinea: m.linea }) }); }
      else if (fini && m.texture && carta >= 1) { const [a, b] = linea(k0), [c, d] = linea(k1); prim.push(...texPrimitive({ tipo: 'tratteggio', contorno: [a, b, d, c], angolo: m.lungo ? verso : 0, partenza: o.da }, texPronta(m.texture), scala).map(x => ({ penna: 0.05, ...x }))); }
      if (i && (fini || Math.min(carta, pezzi[i - 1].spessore * 1000 / scala) >= 0.4)) prim.push({ p: 'linea', punti: linea(k0), penna: 0.18 });
    });
  }
  return prim;
}

// ---------- la sezione da inserire ----------
// tplSezione(tipologia, livello) -> i segni della sua sezione, con l'elenco degli strati fino a 1:20. Il punto 0, 0 è in basso a sinistra.
const TPL_LUNGO = { muro: 0.5, tramezzo: 0.5 };
function tplSezione(t, l) {
  const piedi = TPL_IN_PIEDI.includes(t.di), s = tplSpessore(t), lungo = TPL_LUNGO[t.di] || 0.8;
  if (piedi) return [...detStrati({ strati: t.strati, asse: 'v', da: 0, lungo: [0, lungo], l }), ...detTronco([0, 0], [s, 0], l), ...detTronco([0, lungo], [s, lungo], l), ...detElenco(t.strati, { asse: 'v', da: 0, lungo: lungo * 0.82, posto: [s + detMm(7, l), lungo * 0.82], l })];
  return [...detStrati({ strati: t.strati, asse: 'o', da: s, verso: -1, lungo: [0, lungo], l }), ...detTronco([0, 0], [0, s], l), ...detTronco([lungo, 0], [lungo, s], l), ...detElenco(t.strati, { asse: 'o', da: s, verso: -1, lungo: lungo * 0.8, posto: [lungo * 0.8 + detMm(8, l), s + detMm(5 + t.strati.length * DET_TESTO * 1.9, l)], l })];
}
// tplTesto(tipologia) -> 'Blocchi con cappotto, 41,30 cm: Intonaco 0,80 cm, ...'
const tplTesto = t => t.strati.map(detStratoTesto).join('; ');
// mtrTrova('polistirene estruso') -> l'id del materiale, dal suo id, dal titolo o da parole che ne indichino uno solo; undefined altrimenti
function mtrTrova(testo) {
  const c = libChiave(testo), ids = Object.keys(LIB_MATERIALI);
  if (Object.hasOwn(LIB_MATERIALI, c)) return c;
  const esatto = ids.find(id => libChiave(LIB_MATERIALI[id][0]) === c), dentro = c ? ids.filter(id => libCorrisponde({ nome: id, titolo: LIB_MATERIALI[id][0], parole: (LIB_MATERIALI[id][3] || {}).parole }, testo)) : [];
  return esatto || (dentro.length === 1 ? dentro[0] : undefined);
}
// tplLeggiStrati('intonaco 1,5; forati 8; eps 12') -> gli strati; spessori in centimetri, o con mm, cm, m scritto
function tplLeggiStrati(testo) {
  const strati = String(testo).split(/[;\n]/).map(x => x.trim()).filter(Boolean).map(x => {
    const r = /^(.*?)[\s,:]*(?:(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?)?$/i.exec(x), materiale = mtrTrova(r[1]);
    if (!materiale) throw erroreUtente('Il materiale "' + r[1] + '" non c\'è, oppure il nome ne indica più di uno. Ci sono: ' + Object.values(LIB_MATERIALI).map(m => m[0].toLowerCase()).join(', '), 'argomento');
    return { materiale, spessore: r[2] ? Math.round(Number(r[2].replace(',', '.')) * { mm: 0.001, cm: 0.01, m: 1 }[(r[3] || 'cm').toLowerCase()] * 1e6) / 1e6 : 0 };
  });
  if (!strati.length) throw erroreUtente('Servono gli strati, per esempio: intonaco 1,5; forati 8; intonaco 1,5', 'argomento');
  return strati;
}
