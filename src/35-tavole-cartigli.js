// CARTIGLI: i modelli, i dati che li riempiono e la loro resa in primitive. Motore, senza pagina: si prova con node (prove/tavole.test.mjs).
//   modelli   TAV_CARTIGLI, tavCartiglio, tavCartigli, tavCartiglioControlla, TAV_PROPRI
//   dati      TAV_CAMPI, tavValore, tavControllaDati
//   resa      tavCartiglioRq, tavCartiglioCelle, tavCartiglioSegni, tavRighe
//
// Un cartiglio è fatto di colonne, ogni colonna di righe, ogni riga di celle. Le misure sono in millimetri; colonne, righe e celle si
// stirano in proporzione per riempire il posto, così lo stesso cartiglio va su ogni foglio. Una cella porta un campo, un testo fisso o
// un'immagine:  { largo, campo: 'titolo' }   { largo, testo: 'Bozza' }   { largo, immagine: 'data:...' }
// più, se servono, etichetta (la scritta piccola in alto), h (altezza del testo in millimetri) e all ('sx', 'centro', 'dx').

const TAV_LARGO = 180;                         // larghezza del riquadro delle iscrizioni [proposta secondo ISO 7200, da verificare]
const TAV_TESTO = 2.5, TAV_ETICHETTA = 1.5;    // altezze delle maiuscole, in millimetri
const TAV_BORDO = 1.5;                         // aria fra il bordo di una cella e ciò che contiene

// I campi: titolo per l'etichetta; comune: si scrive una volta per disegno (doc.datiTavole) e una tavola lo può cambiare solo per sé;
// daSolo: se nessuno lo scrive si compila da sé.
const TAV_CAMPI = {
  committente: { titolo: 'Committente', comune: true }, oggetto: { titolo: 'Oggetto', comune: true }, indirizzo: { titolo: 'Indirizzo', comune: true },
  titolo: { titolo: 'Titolo della tavola', daSolo: (doc, t) => t.nome },
  numero: { titolo: 'Tavola', daSolo: (doc, t) => String(doc.tavole.findIndex(v => v.id === t.id) + 1) },
  scala: { titolo: 'Scala', daSolo: (doc, t) => tavScale(t) },
  data: { titolo: 'Data', daSolo: doc => tavData(doc.modificato) },
  redatto: { titolo: 'Redatto', comune: true }, verificato: { titolo: 'Verificato', comune: true },
  revisioni: { titolo: 'Revisioni' }, logo: { titolo: 'Logo', comune: true }
};
// tavData(millisecondi) -> "31/12/2026"
function tavData(quando) { const d = new Date(quando), due = n => String(n).padStart(2, '0'); return Number.isFinite(d.getTime()) ? due(d.getDate()) + '/' + due(d.getMonth() + 1) + '/' + d.getFullYear() : ''; }
// tavValore(doc, tavola, 'titolo') -> ciò che va nel cartiglio: quello scritto per la tavola, poi quello comune, poi quello che si compila da sé
function tavValore(doc, t, campo) {
  const c = TAV_CAMPI[campo], scritto = x => (typeof x === 'string' && x.trim() ? x : '');
  if (!c || campo === 'revisioni') return '';
  return scritto(t.dati && t.dati[campo]) || (c.comune && scritto(doc.datiTavole && doc.datiTavole[campo])) || (c.daSolo ? c.daSolo(doc, t) : '');
}

const TAV_CARTIGLI = {
  riquadro: { titolo: 'Riquadro nell\'angolo', posto: 'angolo', largo: TAV_LARGO, alto: 70, colonne: [{ largo: 180, righe: [
    { alto: 15, celle: [{ largo: 180, campo: 'revisioni' }] },
    { alto: 13, celle: [{ largo: 50, campo: 'logo' }, { largo: 130, campo: 'committente' }] },
    { alto: 13, celle: [{ largo: 100, campo: 'oggetto' }, { largo: 80, campo: 'indirizzo' }] },
    { alto: 17, celle: [{ largo: 145, campo: 'titolo', h: 3.5 }, { largo: 35, campo: 'numero', h: 5, all: 'centro' }] },
    { alto: 12, celle: [{ largo: 35, campo: 'scala' }, { largo: 30, campo: 'data' }, { largo: 57, campo: 'redatto' }, { largo: 58, campo: 'verificato' }] }] }] },
  fascia: { titolo: 'Fascia in basso', posto: 'basso', largo: null, alto: 36, colonne: [
    { largo: 60, righe: [{ alto: 36, celle: [{ largo: 60, campo: 'logo' }] }] },
    { largo: 110, righe: [{ alto: 12, celle: [{ largo: 110, campo: 'committente' }] }, { alto: 12, celle: [{ largo: 110, campo: 'oggetto' }] }, { alto: 12, celle: [{ largo: 110, campo: 'indirizzo' }] }] },
    { largo: 100, righe: [{ alto: 36, celle: [{ largo: 100, campo: 'revisioni' }] }] },
    { largo: 140, righe: [{ alto: 22, celle: [{ largo: 110, campo: 'titolo', h: 3.5 }, { largo: 30, campo: 'numero', h: 6, all: 'centro' }] },
      { alto: 14, celle: [{ largo: 35, campo: 'scala' }, { largo: 30, campo: 'data' }, { largo: 37, campo: 'redatto' }, { largo: 38, campo: 'verificato' }] }] }] },
  colonna: { titolo: 'Colonna a destra', posto: 'destra', largo: 60, alto: null, colonne: [{ largo: 60, righe: [
    { alto: 35, celle: [{ largo: 60, campo: 'logo' }] }, { alto: 22, celle: [{ largo: 60, campo: 'committente' }] }, { alto: 28, celle: [{ largo: 60, campo: 'oggetto' }] }, { alto: 22, celle: [{ largo: 60, campo: 'indirizzo' }] },
    { alto: 60, celle: [{ largo: 60, campo: 'revisioni' }] }, { alto: 14, celle: [{ largo: 60, campo: 'redatto' }] }, { alto: 14, celle: [{ largo: 60, campo: 'verificato' }] },
    { alto: 14, celle: [{ largo: 30, campo: 'scala' }, { largo: 30, campo: 'data' }] }, { alto: 34, celle: [{ largo: 60, campo: 'titolo', h: 3.5 }] }, { alto: 24, celle: [{ largo: 60, campo: 'numero', h: 7, all: 'centro' }] }] }] },
  ridotto: { titolo: 'Ridotto, per A4 e A3', posto: 'basso', largo: null, alto: 20, colonne: [{ largo: 180, righe: [
    { alto: 10, celle: [{ largo: 28, campo: 'logo' }, { largo: 50, campo: 'committente' }, { largo: 62, campo: 'oggetto' }, { largo: 40, campo: 'data' }] },
    { alto: 10, celle: [{ largo: 100, campo: 'titolo', h: 3 }, { largo: 40, campo: 'scala' }, { largo: 40, campo: 'numero', h: 3.5 }] }] }] }
};
const TAV_POSTI = { basso: 'Fascia in basso', destra: 'Colonna a destra', angolo: 'Riquadro nell\'angolo' };
const TAV_PROPRI = { elenco: () => [] };   // i cartigli propri salvati sul dispositivo: li mette 65-tavole-schermo.js
const tavConsigliato = formato => (formato === 'A4' || formato === 'A3' ? 'ridotto' : 'riquadro');

const tavEImmagine = x => typeof x === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
// tavCartiglioControlla(dati) -> il cartiglio completo, o null se non se ne cava una cella
function tavCartiglioControlla(d) {
  if (!d || typeof d !== 'object' || typeof d.nome !== 'string' || !d.nome.trim() || !Array.isArray(d.colonne)) return null;
  const positivo = (n, seno) => (n > 0 && Number.isFinite(n) ? n : seno), posto = TAV_POSTI[d.posto] ? d.posto : 'angolo';
  const colonne = d.colonne.filter(c => c && Array.isArray(c.righe)).map(c => ({ ...c, largo: positivo(c.largo, 40), righe: c.righe.filter(r => r && Array.isArray(r.celle) && r.celle.length).map(r => ({ ...r, alto: positivo(r.alto, 10),
    celle: r.celle.filter(x => x && typeof x === 'object').map(x => { const y = { ...x, largo: positivo(x.largo, 40) }; if (y.campo && !TAV_CAMPI[y.campo]) delete y.campo; if (y.immagine && !tavEImmagine(y.immagine)) delete y.immagine; return y; }) })) })).filter(c => c.righe.length);
  if (!colonne.length) return null;
  return { ...d, nome: d.nome.trim(), titolo: d.titolo || d.nome.trim(), posto, largo: posto === 'basso' ? null : positivo(d.largo, posto === 'destra' ? 60 : TAV_LARGO), alto: posto === 'destra' ? null : positivo(d.alto, 40), colonne };
}
// tavCartigli(doc) -> tutti i cartigli che si possono scegliere: quelli dell'app, quelli del disegno, quelli propri del dispositivo
function tavCartigli(doc) {
  const visti = new Set(), nel = [...Object.entries(TAV_CARTIGLI).map(([nome, c]) => ({ nome, ...c, fisso: true })), ...(doc.cartigli || []), ...TAV_PROPRI.elenco()];
  return nel.filter(c => { const k = c.nome.toLowerCase(); if (visti.has(k)) return false; visti.add(k); return true; });
}
const tavCartiglio = (doc, nome) => { const k = String(nome || '').trim().toLowerCase(); return k ? tavCartigli(doc).find(c => c.nome.toLowerCase() === k) || null : null; };
// tavControllaDati(doc): mette in ordine i dati comuni e i cartigli di un documento appena letto. La chiama docControlla.
function tavControllaDati(doc) {
  if (doc.datiTavole !== undefined && (!doc.datiTavole || typeof doc.datiTavole !== 'object' || Array.isArray(doc.datiTavole))) delete doc.datiTavole;
  if (doc.datiTavole && doc.datiTavole.logo && !tavEImmagine(doc.datiTavole.logo)) delete doc.datiTavole.logo;
  if (doc.cartigli !== undefined) { const c = (Array.isArray(doc.cartigli) ? doc.cartigli : []).map(tavCartiglioControlla).filter(Boolean); if (c.length) doc.cartigli = c; else delete doc.cartigli; }
}

// ---------- resa ----------
// tavCartiglioRq(doc, tavola) -> il riquadro che il cartiglio occupa sul foglio, o null
// tavCartiglioPosto(cartiglio, tavola) -> lo stesso, per un cartiglio qualsiasi
const tavCartiglioRq = (doc, t) => { const c = tavCartiglio(doc, t.cartiglio); return c && tavCartiglioPosto(c, t); };
function tavCartiglioPosto(c, t) {
  const u = tavUtile(t), largo = Math.min(c.largo || Infinity, u.x2 - u.x1), alto = Math.min(c.alto || Infinity, u.y2 - u.y1);
  return { x1: u.x2 - largo, y1: u.y1, x2: u.x2, y2: u.y1 + alto };
}
// tavCartiglioCelle(cartiglio, riquadro) -> [{ colonna, riga, cella, voce, x1, y1, x2, y2 }]: dove cade ogni cella. colonna, riga e cella sono i posti nell'elenco.
function tavCartiglioCelle(c, rq) {
  const celle = [], somma = (e, k) => e.reduce((n, x) => n + x[k], 0), kx = (rq.x2 - rq.x1) / somma(c.colonne, 'largo');
  let x = rq.x1;
  c.colonne.forEach((col, colonna) => {
    const largo = col.largo * kx, ky = (rq.y2 - rq.y1) / somma(col.righe, 'alto');
    let y = rq.y2;
    col.righe.forEach((r, riga) => {
      const alto = r.alto * ky, k = largo / somma(r.celle, 'largo');
      let cx = x;
      r.celle.forEach((voce, cella) => { celle.push({ colonna, riga, cella, voce, x1: cx, y1: y - alto, x2: cx + voce.largo * k, y2: y }); cx += voce.largo * k; });
      y -= alto;
    });
    x += largo;
  });
  return celle;
}
// tavCartiglioVero(cartiglio, riquadro) -> lo stesso cartiglio con le misure vere di quel riquadro, in millimetri: è la base su cui si trascinano i bordi
function tavCartiglioVero(c, rq) {
  const somma = (e, k) => e.reduce((n, x) => n + x[k], 0), due = n => Math.round(n * 100) / 100, kx = (rq.x2 - rq.x1) / somma(c.colonne, 'largo');
  return { ...c, colonne: c.colonne.map(col => { const largo = col.largo * kx, ky = (rq.y2 - rq.y1) / somma(col.righe, 'alto'); return { ...col, largo: due(largo), righe: col.righe.map(r => { const k = largo / somma(r.celle, 'largo'); return { ...r, alto: due(r.alto * ky), celle: r.celle.map(v => ({ ...v, largo: due(v.largo * k) })) }; }) }; }) };
}
// tavLargo(testo, h) -> quanto è largo un testo alto h, stimato con abbondanza carattere per carattere: qui non c'è una pagina che lo misuri
const tavLargo = (testo, h) => [...testo].reduce((n, x) => n + (/[ilj.,:;'|!()]/.test(x) ? 0.42 : /[mwMW@%]/.test(x) ? 1.2 : /[A-Z0-9]/.test(x) ? 0.92 : x === ' ' ? 0.42 : 0.8), 0) * h;
// tavRighe(testo, largo, alto, h) -> { righe, h }: il testo a capo sulle parole dentro una cella. Se non ci sta rimpicciolisce, fino a metà;
// oltre, l'ultima riga finisce con tre punti.
function tavRighe(testo, largo, alto, h) {
  const passo = 1.55, vai = corpo => {
    const righe = [];
    for (const pezzo of String(testo).split('\n')) {
      let riga = '';
      for (const parola of pezzo.split(/\s+/).filter(Boolean)) { const prova = riga ? riga + ' ' + parola : parola; if (riga && tavLargo(prova, corpo) > largo) { righe.push(riga); riga = parola; } else riga = prova; }
      righe.push(riga);
    }
    return righe;
  };
  const posti = corpo => Math.max(1, Math.floor((alto - corpo) / (corpo * passo) + 1.0001));
  let corpo = h, righe = vai(corpo);
  while (corpo > h / 2 && (righe.length > posti(corpo) || righe.some(r => tavLargo(r, corpo) > largo))) { corpo = Math.max(h / 2, corpo * 0.93); righe = vai(corpo); }
  const ci = posti(corpo), taglia = r => { while (r && tavLargo(r + '...', corpo) > largo) r = r.slice(0, -1); return r.trimEnd() + '...'; };
  if (righe.length > ci) { righe = righe.slice(0, ci); righe[ci - 1] = taglia(righe[ci - 1]); }
  return { righe: righe.map(r => (tavLargo(r, corpo) > largo ? taglia(r) : r)), h: corpo, passo: corpo * passo };
}
// tavCartiglioSegni(doc, tavola, { cartiglio, rq }) -> le primitive del cartiglio, in millimetri. Senza il terzo argomento, quello della tavola al suo posto.
function tavCartiglioSegni(doc, t, { cartiglio = tavCartiglio(doc, t.cartiglio), rq = tavCartiglioRq(doc, t) } = {}) {
  if (!cartiglio || !rq) return [];
  const segni = [], linea = (a, b, penna) => segni.push({ p: 'linea', punti: [a, b], chiusa: false, penna });
  const scrivi = (testo, x, y, h, all, tenue) => segni.push({ p: 'testo', pos: [x, y], testo, h, angolo: 0, all, tenue });
  for (const c of tavCartiglioCelle(cartiglio, rq)) {
    if (c.x1 > rq.x1 + 0.01) linea([c.x1, c.y1], [c.x1, c.y2], TAV_PENNE.celle);
    if (c.y1 > rq.y1 + 0.01) linea([c.x1, c.y1], [c.x2, c.y1], TAV_PENNE.celle);
    const v = c.voce, campo = TAV_CAMPI[v.campo], x1 = c.x1 + TAV_BORDO, x2 = c.x2 - TAV_BORDO, largo = x2 - x1, all = ['centro', 'dx'].includes(v.all) ? v.all : 'sx';
    const src = v.campo === 'logo' ? tavValore(doc, t, 'logo') : v.immagine;
    if (v.campo === 'logo' || v.immagine) { if (tavEImmagine(src) && largo > 0) segni.push({ p: 'immagine', x: x1, y: c.y1 + TAV_BORDO, largo, alto: c.y2 - c.y1 - 2 * TAV_BORDO, src }); continue; }
    const etichetta = v.etichetta === undefined ? (campo ? campo.titolo : '') : v.etichetta, h = v.h > 0 ? v.h : TAV_TESTO;
    let su = c.y2 - TAV_BORDO;
    if (etichetta) { const e = tavRighe(etichetta, largo, TAV_ETICHETTA, TAV_ETICHETTA); scrivi(e.righe[0], x1, su - TAV_ETICHETTA, e.h, 'sx', true); su -= TAV_ETICHETTA + 1; }
    const alto = su - c.y1 - TAV_BORDO;
    if (v.campo === 'revisioni') {
      const passo = TAV_ETICHETTA * 2, quante = Math.max(0, Math.floor(alto / passo)), ultime = (t.revisioni || []).slice(-quante || Infinity).slice(0, quante);
      ultime.forEach((r, i) => {
        const y = su - passo * (i + 1) + 1, testo = tavRighe(String(r.testo || ''), Math.max(5, largo - 28), 2, 2).righe[0];
        scrivi(String(r.sigla || ''), x1, y, 1.8, 'sx'); scrivi(String(r.data || ''), x1 + 8, y, 1.8, 'sx'); scrivi(testo, x1 + 28, y, 1.8, 'sx');
      });
      continue;
    }
    const testo = campo ? tavValore(doc, t, v.campo) : v.testo || '';
    if (!testo || alto <= 0) continue;
    const r = tavRighe(testo, largo, Math.max(alto, 1), Math.min(h, Math.max(1, alto))), tutto = r.h + r.passo * (r.righe.length - 1), base = su - (alto - tutto) / 2 - r.h;
    r.righe.forEach((riga, i) => riga && scrivi(riga, all === 'centro' ? (x1 + x2) / 2 : all === 'dx' ? x2 : x1, base - r.passo * i, r.h, all));
  }
  segni.push({ p: 'linea', chiusa: true, punti: rqAngoli(rq), penna: TAV_PENNE.cartiglio });
  return segni;
}
