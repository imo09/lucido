// TIPOLOGIE: di quali strati è fatto un muro, un solaio, un tetto; com'è fatta una porta, una finestra, un pilastro. Motore, senza pagina: si prova con node (prove/tipologie.test.mjs).
//   nel documento   doc.tipologie = [{ id: 'k7', di: 'muro', codice: 'M01', titolo, strati: [{ materiale: 'EPS', spessore: 0.14, titolo }], origine, fonte, stato }]
//                   Il campo c'è solo se ce n'è almeno una. Un muro la indica con "tipologia"; "rovescio": true se il primo strato sta a destra.
//   porte, finestre, pilastri   { id, di: 'porta', codice: 'P01', titolo, campi: { larghezza: 0.8, altezza: 2.1, anta: 'battente' }, dati: { materiale: 'legno' } }:
//                   i campi sono quelli dell'oggetto (TPL_CAMPI) e passano a tutti i pezzi che la indicano; i dati, liberi, si leggono nell'abaco
//   un muro senza strati decisi   { di: 'muro', codice, titolo, campi: { spessore: 0.3 } }, finché non gli si danno gli strati
//   pronte          TPL_PRONTE (37-libreria-stratigrafie.js): entrano nel disegno la prima volta che servono, e da lì sono del disegno
// Lo spessore di una tipologia è sempre la somma dei suoi strati: non si scrive da nessuna parte. Contratti: docs/contratti.md, sezione M.

const TPL_DI = { muro: ['Muri', 'M'], tramezzo: ['Tramezzi', 'T'], solaio: ['Solai e pavimenti', 'S'], tetto: ['Coperture', 'C'], terra: ['Contro terra', 'CT'], controsoffitto: ['Controsoffitti', 'K'], porta: ['Porte', 'P'], finestra: ['Finestre', 'F'], pilastro: ['Pilastri', 'PL'] };
const TPL_IN_PIEDI = ['muro', 'tramezzo'];   // queste si danno ai muri; le altre per ora sono sezioni da inserire
const TPL_STRATI = ['muro', 'solaio', 'tetto'];   // gli oggetti fatti di strati: lo spessore è la loro somma
const TPL_CAMPI = { muro: ['spessore'], tramezzo: ['spessore'], porta: ['larghezza', 'altezza', 'anta', 'vetrata'], finestra: ['larghezza', 'altezza', 'davanzale'], pilastro: ['forma', 'larghezza', 'profondita'] };
const TPL_TOLL = 0.0005;
const tplOggetto = di => (TPL_IN_PIEDI.includes(di) ? 'muro' : di);   // il tipo di oggetto a cui si dà
const tplPezzi = di => !!TPL_CAMPI[di] && !TPL_IN_PIEDI.includes(di);   // porte, finestre, pilastri: campi al posto degli strati
const tplSpessore = t => (t.strati ? Math.round(detSpesso(t.strati) * 1e5) / 1e5 : (t.campi && t.campi.spessore) || 0);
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
  const { dati } = t;
  if (dati !== undefined && (!dati || typeof dati !== 'object' || Array.isArray(dati) || Object.keys(dati).length > 30 || !Object.values(dati).every(v => ['string', 'number', 'boolean'].includes(typeof v)))) throw no('i dati non vanno');
  if (TPL_CAMPI[t.di] && !t.strati) {
    const noti = TIPI[tplOggetto(t.di)].campi, c = t.campi, prima = TPL_IN_PIEDI.includes(t.di) ? 'spessore' : 'larghezza';
    if (!c || typeof c !== 'object' || c[prima] === undefined) throw no('manca ' + (TPL_IN_PIEDI.includes(t.di) ? 'l\'elenco degli strati, o lo spessore' : 'la larghezza'));
    for (const k of TPL_CAMPI[t.di]) if (c[k] !== undefined && (!CONTROLLI_CAMPO[noti[k].tipo](c[k], noti[k]) || c[k] > 20)) throw no(noti[k].titolo.toLowerCase() + ' non va' + (noti[k].valori ? '; vale uno fra ' + noti[k].valori.join(', ') : c[k] > 20 ? ': le misure sono in metri' : ''));
    return t;
  }
  if (tplPezzi(t.di)) throw no('non ha strati, ma larghezza e altezza');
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
  const firma = t => JSON.stringify([t.di, t.titolo, t.strati ? t.strati.map(s => [s.materiale, s.spessore, s.titolo || '']) : tplFirma(t.campi), tplFirma(t.dati)]), dai = t => {
    if (nuovi.has(t.id)) return nuovi.get(t.id);
    const uguale = tplTutte(ctx.doc).find(x => firma(x) === firma(t)), codice = tplTutte(ctx.doc).some(x => x.codice === t.codice) ? tplCodice(ctx.doc, t.di) : t.codice;
    const id = uguale ? uguale.id : docIdNuovo(ctx.doc, 'k');
    if (!uguale) tplScrivi(ctx, [...tplTutte(ctx.doc), { ...copia(t), id, codice }]);
    nuovi.set(t.id, id);
    return id;
  };
  return o => { if (!o.tipologia) return o; const t = buone.find(x => x.id === o.tipologia); return t ? { ...o, tipologia: dai(t) } : { ...o, tipologia: undefined }; };
}
const tplFirma = campi => JSON.stringify(Object.entries(campi || {}).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 1e4) : v]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
// tplScelte(doc, oggetti) -> { tipologie } con quelle che gli oggetti indicano, o {}
function tplScelte(doc, oggetti) { const ids = new Set(oggetti.map(o => o.tipologia).filter(Boolean)), t = tplTutte(doc).filter(x => ids.has(x.id)); return t.length ? { tipologie: t } : {}; }

// tplDelMuro(doc, muro) -> la sua tipologia se vale ancora: il muro ha lo spessore degli strati. Cambiato a mano, resta com'è e si disegna senza strati
function tplDelMuro(doc, o) { const t = tplDi(doc, o.tipologia); return t && Math.abs(tplSpessore(t) - o.spessore) < TPL_TOLL ? t : undefined; }

// ---------- porte, finestre, pilastri ----------
// tplCampi(oggetto) -> ciò che di lui andrebbe in una tipologia: { larghezza: 0.8, anta: 'battente' }. Un dato che non ha manca
function tplCampi(o) {
  const noti = TIPI[o.tipo].campi;
  return Object.fromEntries(TPL_CAMPI[o.tipo].map(k => [k, o[k] ?? noti[k].predefinito]).filter(([k, v]) => v !== undefined && v !== false && !(k === 'profondita' && o.forma === 'circolare')));
}
const tplPari = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < TPL_TOLL : (a || false) === (b || false));
// tplDiversi(tipologia, oggetto) -> i nomi dei campi in cui il pezzo è stato cambiato a mano. Una misura che la tipologia non dice non conta
function tplDiversi(t, o) { const suoi = tplCampi(o); return TPL_CAMPI[o.tipo].filter(k => (k === 'vetrata' || t.campi[k] !== undefined) && !tplPari(suoi[k], t.campi[k])); }
// tplDelPezzo(doc, oggetto) -> la tipologia che il pezzo segue, muri compresi; undefined se non ne ha o se è stato cambiato a mano
function tplDelPezzo(doc, o) {
  if (TPL_STRATI.includes(o.tipo)) return tplDelMuro(doc, o);
  const t = TPL_CAMPI[o.tipo] && tplDi(doc, o.tipologia);
  return t && t.di === o.tipo && !tplDiversi(t, o).length ? t : undefined;
}
const tplDetta = (doc, o) => { const t = tplDi(doc, o.tipologia); return t ? t.codice + ' ' + t.titolo + (tplDelPezzo(doc, o) ? '' : TPL_STRATI.includes(o.tipo) ? ', spessore cambiato' : ', cambiata a mano') : ''; };   // per Proprietà
// tplDalPezzo(oggetto) -> la tipologia che lo descrive, senza id e codice. Di un muro si sa solo lo spessore
const tplDalPezzo = o => (o.tipo !== 'muro' ? { di: o.tipo, titolo: edilNome(o), campi: tplCampi(o) } : { di: o.spessore <= 0.15 ? 'tramezzo' : 'muro', titolo: o.spessore <= 0.15 ? 'Tramezzo' : 'Muro', campi: { spessore: o.spessore } });
// tplVeste(doc, oggetto, campi) -> i campi da scrivere sul pezzo; null se l'apertura più larga non ci sta nel suo muro. Il cardine resta dov'è;
// una finestra e una porta a due ante restano centrate
function tplVeste(doc, o, campi) {
  const nuovi = Object.fromEntries(TPL_CAMPI[o.tipo].filter(k => k === 'vetrata' || campi[k] !== undefined).map(k => [k, campi[k]])), L = nuovi.larghezza;
  if (o.tipo === 'pilastro') return nuovi.forma === 'circolare' ? { ...nuovi, profondita: L } : nuovi;
  if (nuovi.vetrata === undefined && !o.vetrata) delete nuovi.vetrata;
  if (L === undefined || tplPari(L, o.larghezza)) return nuovi;
  const meta = o.tipo === 'finestra' || ['doppia', 'nessuna'].includes(nuovi.anta || o.anta), { muro: m, dentro } = edilOspite(doc, o), gira = o.tipo === 'porta' && o.mano === 'dx' ? -1 : 1;
  if (!dentro) return { ...nuovi, ...(meta ? { pos: pPolare(o.pos, gira * (o.larghezza - L) / 2, o.angolo) } : {}) };
  const [sa, sb] = edilEstremi(o).map(p => edilLungo(m, p)[0]), avanti = sb >= sa ? 1 : -1, luce = edilLuce(m, L), s = meta ? (sa + sb) / 2 - avanti * luce / 2 : sa, s0 = Math.min(s, s + avanti * luce), s1 = s0 + luce;
  if (s0 < -EDIL_TOLL || s1 > m.L + EDIL_TOLL || m.vani.some(v => v.id !== o.id && v.s1 > s0 + EDIL_TOLL && v.s0 < s1 - EDIL_TOLL)) return null;
  return { ...nuovi, ...edilMessa(m, { ...o, larghezza: L }, s, avanti) };
}
// tplRicava(ctx, oggetti) -> { nuove, dati, bloccati }: a ogni muro, porta, finestra e pilastro senza tipologia la sua. Pezzi uguali, stessa tipologia;
// se nel disegno ce n'è già una uguale vale quella. Un vano senza serramento non ne ha bisogno
function tplRicava(ctx, oggetti) {
  const { doc } = ctx, gruppi = new Map(), tutte = [...tplTutte(doc)], chiave = t => t.di + tplFirma(t.campi), generi = Object.keys(TPL_DI), nuove = [];
  let dati = 0, bloccati = 0;
  for (const o of oggetti) {
    if (!TPL_CAMPI[o.tipo] || o.anta === 'nessuna' || tplDi(doc, o.tipologia)) continue;
    if (docLucido(doc, o.lucido).bloccato) { bloccati++; continue; }
    const t = tplDalPezzo(o), k = chiave(t);
    if (!gruppi.has(k)) gruppi.set(k, { t, pezzi: [] });
    gruppi.get(k).pezzi.push(o);
  }
  const misure = t => [t.campi.spessore || t.campi.larghezza, t.campi.altezza || t.campi.profondita || 0];
  for (const { t, pezzi } of [...gruppi.values()].sort((a, b) => generi.indexOf(a.t.di) - generi.indexOf(b.t.di) || a.t.titolo.localeCompare(b.t.titolo, 'it') || misure(a.t)[0] - misure(b.t)[0] || misure(a.t)[1] - misure(b.t)[1])) {
    let sua = tutte.find(x => !x.strati && x.campi && chiave(x) === chiave(t));
    if (!sua) { sua = { id: docIdNuovo(doc, 'k'), codice: tplCodice({ tipologie: tutte }, t.di), ...t }; tutte.push(sua); nuove.push(sua); }
    for (const o of pezzi) { ctx.t.cambia(o.id, { tipologia: sua.id }); dati++; }
  }
  if (nuove.length) tplScrivi(ctx, tutte);
  return { nuove, dati, bloccati };
}
// tplLeggiCampi('porta', 'larghezza 0,90; anta scorrevole; materiale legno') -> { campi, dati }: le parole note diventano campi, le altre dati liberi.
// Una parola senza valore toglie il dato (undefined)
function tplLeggiCampi(di, testo) {
  const noti = TPL_CAMPI[di] || [], campi = {}, dati = {};
  for (const x of String(testo).split(/[;\n]/).map(x => x.trim()).filter(Boolean)) {
    const [, nome, resto] = /^([^\s:=]+)\s*[:=]?\s*(.*)$/.exec(x) || [], k = libChiave(nome || '').toLowerCase(), v = (resto || '').trim();
    if (!k || ['__proto__', 'constructor'].includes(k)) throw erroreUtente('"' + x + '" non si legge: servono nome e valore, per esempio altezza 2,10', 'argomento');
    if (!noti.includes(k)) { dati[k] = v || undefined; continue; }
    const campo = TIPI[tplOggetto(di)].campi[k];
    campi[k] = !v && campo.tipo !== 'booleano' ? undefined : campo.tipo === 'scelta' ? v.toLowerCase() : campo.tipo === 'booleano' ? !/^(no|false)$/i.test(v) || undefined : leggiMisura(v);
    if (Number.isNaN(campi[k])) throw erroreUtente(campo.titolo + ': "' + v + '" non è una misura', 'argomento');
  }
  return { campi, dati };
}
const tplPieni = campi => Object.fromEntries(Object.entries(campi).filter(([, v]) => v !== undefined));
// tplMisure({ larghezza: 0.8, altezza: 2.1 }) -> '0,80 x 2,10': le misure di una tipologia o di un pezzo
const tplMisure = c => (c.spessore !== undefined ? misura(c.spessore) : c.forma === 'circolare' ? 'diametro ' + misura(c.larghezza) : [c.larghezza, c.altezza ?? c.profondita].filter(v => v !== undefined).map(v => misura(v)).join(' x '));
// tplDatiTesto({ materiale: 'legno', vetro: 'doppio', note: '...' }) -> 'legno, vetro doppio': i dati liberi, senza le note
const tplDatiTesto = dati => Object.entries(dati || {}).filter(([k]) => k !== 'note').map(([k, v]) => (v === true ? k : k === 'materiale' ? String(v) : k + ' ' + (typeof v === 'number' ? misura(v) : v === false ? 'no' : v))).join(', ');

// come si contano i pezzi di un genere: tplConta('porta', 2) -> '2 porte'
const TPL_PAROLE = { muro: ['muro', 'muri'], porta: ['porta', 'porte'], finestra: ['finestra', 'finestre'], pilastro: ['pilastro', 'pilastri'] };
const tplConta = (tipo, n) => conta(n, ...TPL_PAROLE[tipo]);
const tplPezziTesto = pezzi => Object.keys(TPL_PAROLE).map(t => [t, pezzi.filter(o => o.tipo === t).length]).filter(([, n]) => n).map(([t, n]) => tplConta(t, n)).join(', ');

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
  if (!t || !t.strati || libLivello(scala) > 50) return [];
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
const tplTesto = t => (t.strati ? t.strati.map(detStratoTesto).join('; ') : tplMisure(t.campi) + ' m' + (t.campi.davanzale === undefined ? '' : ', davanzale ' + misura(t.campi.davanzale) + ' m') + (t.dati ? ', ' + tplDatiTesto(t.dati) : ''));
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
