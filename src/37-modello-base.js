// MODELLO DELL'EDIFICIO, PRIMA PARTE: i piani, e a quale piano sta ogni oggetto. Motore, senza pagina: si prova con node (prove/modello.test.mjs).
// Le piante stanno affiancate nel Modello. Un piano ha un riquadro, "zona": ciò che ci cade dentro è suo; nessun oggetto porta scritto il suo piano.
// "origine" è il punto del disegno che corrisponde allo 0;0 dell'edificio: il punto vero è punto meno origine. Contratti, N.
//   doc.piani = [{ id: 'p50', codice: 'PT', titolo: 'Piano terra', quota: 0, altezza: 2.7, origine: [0, 0], zona: [x1, y1, x2, y2] }]

const MDL_ALTEZZA = 2.7, MDL_SOLAIO = 0.3, MDL_MARGINE = 2, MDL_MASSIMO = 200;   // altezza netta e solaio di partenza; quanto la zona va oltre gli oggetti; quanti piani al massimo
// Le misure che si usano quando un'apertura non le dice. Con una fonte: [valore, [testo, pagina]]; senza, è un valore comune, da confermare. Chi le usa lo dice.
const MDL_TIPICHE = {
  porta: { altezza: [2.1, ['neufert', 113]] },
  finestra: { altezza: [1.4], davanzale: [0.9] }
};
const MDL_PROVVISORIO = Object.freeze({ id: '', codice: 'PT', titolo: 'Piano terra', quota: 0, altezza: MDL_ALTEZZA, origine: [0, 0], provvisorio: true });

// ---------- la raccolta ----------
const mdlPiani = doc => (doc && Array.isArray(doc.piani) ? doc.piani : []);
const mdlDetto = p => p.codice + (p.titolo ? ' ' + p.titolo : '');
// mdlControlla(piano) -> lo stesso, completo; errore a parole se non va
function mdlControlla(p) {
  const no = cosa => erroreUtente('Piano ' + ((p && (p.codice || p.titolo)) || '') + ': ' + cosa, 'argomento');
  if (!p || typeof p !== 'object' || typeof p.codice !== 'string' || !p.codice.trim()) throw no('manca il codice');
  if (!Number.isFinite(p.quota) || Math.abs(p.quota) > 9000) throw no('la quota non va');
  if (!Number.isFinite(p.altezza) || !(p.altezza > 0) || p.altezza > 100) throw no('l\'altezza va da 0 a 100 m');
  if (p.zona !== undefined && !(Array.isArray(p.zona) && p.zona.length === 4 && p.zona.every(Number.isFinite) && p.zona[2] - p.zona[0] > 0.01 && p.zona[3] - p.zona[1] > 0.01)) throw no('la zona non va: servono due angoli opposti');
  return { ...p, codice: p.codice.trim(), titolo: typeof p.titolo === 'string' ? p.titolo.trim() : '', origine: ePunto(p.origine) ? p.origine : [0, 0] };
}
const mdlRq = p => (p.zona ? { x1: p.zona[0], y1: p.zona[1], x2: p.zona[2], y2: p.zona[3] } : null);
const mdlSopra = (a, b) => a.x1 < b.x2 - EPS && b.x1 < a.x2 - EPS && a.y1 < b.y2 - EPS && b.y1 < a.y2 - EPS;   // due zone si sovrappongono (toccarsi va bene)
// mdlInsieme(piani) -> gli stessi in ordine di quota; errore se insieme non vanno: codici doppi, zone mancanti o sovrapposte
function mdlInsieme(piani) {
  const buoni = piani.map(mdlControlla).sort((a, b) => a.quota - b.quota);
  if (buoni.length > MDL_MASSIMO) throw erroreUtente('I piani sono più di ' + MDL_MASSIMO);
  buoni.forEach((p, i) => buoni.slice(0, i).forEach(x => {
    if (libChiave(x.codice) === libChiave(p.codice)) throw erroreUtente('Il codice ' + p.codice + ' è già di un altro piano', 'argomento');
    if (!x.zona || !p.zona) throw erroreUtente('Con più piani ognuno ha la sua zona: manca quella di ' + mdlDetto(x.zona ? p : x), 'argomento');
    if (mdlSopra(mdlRq(x), mdlRq(p))) throw erroreUtente('Le zone di ' + x.codice + ' e ' + p.codice + ' si sovrappongono: le piante stanno affiancate', 'argomento');
  }));
  return buoni;
}
const mdlScrivi = (ctx, piani) => { const buoni = mdlInsieme(piani); ctx.t.op({ su: 'doc', fa: 'cambia', campi: { piani: buoni.length ? buoni : undefined } }); return buoni; };
// mdlDocControlla(doc): all'apertura restano solo i piani che vanno
function mdlDocControlla(doc) {
  let buoni = [];
  for (const p of mdlPiani(doc)) try { if (p && typeof p.id === 'string' && p.id && !buoni.some(x => x.id === p.id)) buoni = mdlInsieme([...buoni, p]); } catch (e) { /* un piano scritto male si salta, il disegno si apre lo stesso */ }
  if (buoni.length) doc.piani = buoni; else delete doc.piani;
}
// mdlCerca(doc, 'PT') -> il piano con quell'id, codice o titolo; errore che elenca quelli che ci sono
function mdlCerca(doc, testo) {
  const c = libChiave(testo), tutti = mdlPiani(doc), p = tutti.find(x => x.id === testo) || tutti.find(x => libChiave(x.codice) === c) || tutti.find(x => x.titolo && libChiave(x.titolo) === c);
  if (!p) throw erroreUtente(tutti.length ? 'Il piano ' + testo + ' non c\'è. Ci sono: ' + tutti.map(mdlDetto).join(', ') : 'Il disegno non ha ancora piani', 'argomento');
  return p;
}
// mdlCodice(piani, quota) -> il primo codice libero: PT a quota zero, P1, P2 sopra, S1, S2 sotto
function mdlCodice(piani, quota) {
  const usati = new Set(piani.map(p => libChiave(p.codice)));
  if (Math.abs(quota) < 1.2 && !usati.has('PT')) return 'PT';
  for (let n = 1; ; n++) { const c = (quota < 0 ? 'S' : 'P') + n; if (!usati.has(libChiave(c))) return c; }
}
const MDL_ORDINALI = ['', 'primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono', 'decimo'];
function mdlTitolo(codice) { const r = /^([PS])(\d+)$/.exec(codice); return codice === 'PT' ? 'Piano terra' : r ? (r[1] === 'S' ? 'Interrato' + (r[2] === '1' ? '' : ' ' + r[2]) : 'Piano ' + (MDL_ORDINALI[r[2]] || r[2])) : ''; }

// ---------- chi sta dove ----------
// mdlPunto(oggetto) -> il punto che dice in quale zona sta
function mdlPunto(o) {
  if (ePunto(o.da) && ePunto(o.a)) return pMedio(o.da, o.a);
  const punti = o.contorno || o.punti;
  if (Array.isArray(punti) && punti.length) return rqCentro(rqDaPunti(punti));
  return [o.pos, o.centro, o.vertice].find(ePunto) || null;
}
const mdlDentro = (p, q) => !p.zona || rqContienePunto(mdlRq(p), q);
const mdlPianoA = (doc, punto) => mdlPiani(doc).find(p => mdlDentro(p, punto)) || null;   // il piano di un punto del disegno
const MDL_ELEMENTI = ['muro', 'porta', 'finestra', 'pilastro', 'solaio', 'tetto', 'trave', 'scala', 'rampa', 'vano'];   // ciò di cui è fatto l'edificio
// mdlQuadro(doc) -> { piani: [{ piano, oggetti }], di: id -> piano, fuori, provvisorio }, in ordine di quota. Si rifà solo quando il disegno cambia.
//   fuori   gli elementi dell'edificio che non stanno in nessuna zona: non sono nel modello
const MDL_QUADRI = new WeakMap();
function mdlQuadro(doc) {
  const rev = docRevisione(doc), fatto = MDL_QUADRI.get(doc);
  if (fatto && fatto.rev === rev) return fatto;
  const veri = mdlPiani(doc), piani = (veri.length ? veri : [MDL_PROVVISORIO]).map(piano => ({ piano, oggetti: [] })), di = new Map(), fuori = [], dopo = [];
  const metti = (o, q) => { if (q) { q.oggetti.push(o); di.set(o.id, q.piano); } else if (MDL_ELEMENTI.includes(o.tipo)) fuori.push(o); };
  for (const o of doc.oggetti) {
    if (EDIL_APERTURE.includes(o.tipo) && o.muro) { dopo.push(o); continue; }   // un'apertura sta dove sta il suo muro
    const p = mdlPunto(o);
    metti(o, p && piani.find(x => mdlDentro(x.piano, p)));
  }
  for (const o of dopo) { const suo = di.get(o.muro), p = mdlPunto(o); metti(o, suo ? piani.find(x => x.piano === suo) : piani.find(x => mdlDentro(x.piano, p))); }
  const quadro = { rev, piani, di, fuori, provvisorio: !veri.length };
  MDL_QUADRI.set(doc, quadro);
  return quadro;
}

// ---------- altezze ----------
// mdlAlzato(doc, oggetto, piano) -> { da, a, presunte }: da che altezza a che altezza sta, dal pavimento del piano. presunte: i campi che l'oggetto
// non dice e che si sono presi da MDL_TIPICHE. Un muro o un pilastro senza altezza arriva al soffitto: quella è l'altezza del piano, non una presunta.
function mdlAlzato(doc, o, piano) {
  const sua = tplDelPezzo(doc, o), presunte = [], leggi = campo => {
    const v = o[campo] ?? (sua && sua.campi ? sua.campi[campo] : undefined);
    if (v !== undefined && v !== null) return v;
    const t = (MDL_TIPICHE[o.tipo] || {})[campo];
    if (!t) return undefined;
    presunte.push(campo);
    return t[0];
  };
  if (o.tipo === 'porta') return o.anta === 'nessuna' && !o.altezza ? { da: 0, a: piano.altezza, presunte } : { da: 0, a: leggi('altezza'), presunte };   // un vano senza serramento, se non dice altro, arriva al soffitto
  if (o.tipo === 'finestra') { const da = leggi('davanzale'); return { da, a: da + leggi('altezza'), presunte }; }
  if (o.tipo === 'solaio') return { da: (o.quota || 0) - o.spessore, a: o.quota || 0, presunte };
  if (o.tipo === 'trave') { const a = o.quota ?? piano.altezza; return { da: a - o.altezza, a, presunte }; }
  if (o.tipo === 'tetto') { const da = o.quota ?? piano.altezza; return { da, a: da + mdlTettoAlto(o), presunte }; }
  if (o.tipo === 'scala') return { da: 0, a: o.altezza, presunte };
  if (o.tipo === 'rampa') return { da: 0, a: scaRampa(o).altezza, presunte };
  return { da: 0, a: o.altezza || piano.altezza, presunte };
}
// mdlPresunte(doc) -> { porte: 3, finestre: 2, ids }: quante aperture usano una misura che nessuno ha scritto
function mdlPresunte(doc) {
  const r = { porte: 0, finestre: 0, ids: [] };
  for (const { piano, oggetti } of mdlQuadro(doc).piani) for (const o of oggetti) if (EDIL_APERTURE.includes(o.tipo) && mdlAlzato(doc, o, piano).presunte.length) { r[o.tipo === 'porta' ? 'porte' : 'finestre']++; r.ids.push(o.id); }
  return r;
}
const mdlPresunteTesto = r => [r.porte && conta(r.porte, 'porta', 'porte'), r.finestre && conta(r.finestre, 'finestra', 'finestre')].filter(Boolean).join(' e ');
// mdlAvvisi(doc) -> ciò che chi guarda il modello deve sapere, a parole
function mdlAvvisi(doc) {
  const q = mdlQuadro(doc), r = mdlPresunte(doc), avvisi = [], m = (tipo, campo) => misura(MDL_TIPICHE[tipo][campo][0]) + ' m';
  if (q.provvisorio) avvisi.push('Il disegno non ha piani: vale come un piano terra alto ' + misura(MDL_ALTEZZA) + ' m');
  if (r.ids.length) avvisi.push(mdlPresunteTesto(r) + ' senza altezza: valgono misure comuni, da confermare (' + [r.porte && 'porte ' + m('porta', 'altezza'), r.finestre && 'finestre ' + m('finestra', 'altezza') + ' con davanzale ' + m('finestra', 'davanzale')].filter(Boolean).join(', ') + ')');
  if (q.fuori.length) avvisi.push(conta(q.fuori.length, 'elemento fuori', 'elementi fuori') + ' dalle zone dei piani: non ' + (q.fuori.length > 1 ? 'sono' : 'è') + ' nel modello');
  return avvisi;
}
