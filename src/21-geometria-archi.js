// SPEZZATE CON ARCHI: la geometria dei lati curvi di polilinee e contorni. Nucleo, senza pagina: si prova con node (prove/disegno-archi.test.mjs).
// La forma dei dati è in docs/contratti.md, C2: "archi" ha un numero per ogni punto, quello del lato che comincia lì. 0 è un lato dritto;
// altrimenti è la tangente di un quarto dell'angolo dell'arco, positiva se girando si va in senso antiorario (è il "bulge" del DXF):
// 1 mezzo giro, 0,4142 un quarto di giro, oltre 1 più di mezzo giro. Il valore non cambia se la figura si sposta, si ruota o si scala; uno
// specchio ne cambia il segno.
//   giro    { punti, archi }: una spezzata da percorrere. Se è chiusa il primo punto è ripetuto in fondo; archi ha un numero per lato.
//   posto   una posizione lungo il giro: numero del lato più la frazione percorsa di quel lato (1,5 = a metà del secondo)

const pScalare = (a, b) => a[0] * b[0] + a[1] * b[1], pVettore = (a, b) => a[0] * b[1] - a[1] * b[0];   // positivo se b sta in senso antiorario da a
const DIS_DRITTO = 1e-9;     // sotto questo valore un lato è dritto
const DIS_QUARTO = Math.SQRT2 - 1;   // il numero di un quarto di giro
const disGradi = rad => rad * 180 / Math.PI, disRad = gradi => gradi * Math.PI / 180;
// disAmpiezza(1) -> 180: i gradi percorsi da un lato, senza segno.   disPiega(180) -> 1: il contrario, il segno è quello dell'angolo
const disAmpiezza = piega => disGradi(4 * Math.atan(Math.abs(piega)));
const disPiega = gradi => Math.tan(disRad(gradi) / 4);
// disArchi(punti, archi) -> i numeri dei lati, o null se sono tutti dritti. Un elenco che non ha un numero per punto non vale: la figura è
// stata cambiata da chi non conosce gli archi, e una curva sul lato sbagliato sarebbe peggio di un lato dritto.
const disArchi = (punti, archi) => (Array.isArray(archi) && archi.length === punti.length && archi.some(b => Math.abs(b) > DIS_DRITTO) ? archi : null);
// disGiro(punti, archi, chiusa) -> { punti, archi }
function disGiro(punti, archi, chiusa) {
  const buoni = disArchi(punti, archi), torna = chiusa && punti.length > 1;
  return { punti: torna ? [...punti, punti[0]] : punti, archi: buoni ? buoni.slice(0, torna ? punti.length : punti.length - 1) : punti.slice(torna ? 0 : 1).map(() => 0) };
}
// disDaGiro(giro, chiusa) -> { punti, archi }: i campi di una polilinea; archi è undefined se i lati sono tutti dritti
function disDaGiro(g, chiusa = false) {
  const punti = chiusa ? g.punti.slice(0, -1) : g.punti, archi = chiusa ? g.archi : [...g.archi, 0];
  return { punti, archi: archi.some(b => Math.abs(b) > DIS_DRITTO) ? archi : undefined };
}
// disTondo(a, b, piega) -> { c, r, da, a, orario }: centro, raggio e angoli dell'arco che va da a fino a b. da e a sono in senso antiorario,
// come in ogni arco; orario = true se il lato li percorre al contrario.
function disTondo(a, b, piega) {
  const k = (1 - piega * piega) / (4 * piega), c = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k], orario = piega < 0;
  const r = pDist(a, b) * (1 + piega * piega) / (4 * Math.abs(piega));
  return { c, r, da: pAngolo(c, orario ? b : a), a: pAngolo(c, orario ? a : b), orario };
}
const disCurvo = (g, i) => Math.abs(g.archi[i]) > DIS_DRITTO && !pUguali(g.punti[i], g.punti[i + 1], 1e-12);
// disLato(giro, i) -> il lato come primitiva: una linea di due punti, oppure un arco (con orario in più)
const disLato = (g, i) => (disCurvo(g, i) ? { p: 'arco', ...disTondo(g.punti[i], g.punti[i + 1], g.archi[i]) } : { p: 'linea', punti: [g.punti[i], g.punti[i + 1]] });
const disLati = g => g.archi.map((_, i) => disLato(g, i));
// primLati(primitiva) -> i suoi lati uno per uno, compresi quelli delle isole. Serve a chi fa un conto esatto su una linea con archi.
const primLati = prim => [disGiro(prim.punti, prim.archi, prim.chiusa && prim.punti.length > (disArchi(prim.punti, prim.archi) ? 1 : 2)), ...(prim.isole || []).map(x => disGiro(x.punti, x.archi, true))].flatMap(disLati);
// una linea di soli tratti dritti e senza isole si tratta come si è sempre fatto
const primCurva = prim => prim.p === 'linea' && (!!(prim.isole && prim.isole.length) || !!(prim.archi && disArchi(prim.punti, prim.archi)));

// disPuntoLato(giro, i, f) -> il punto a una frazione del lato
function disPuntoLato(g, i, f) {
  const a = g.punti[i], b = g.punti[i + 1];
  if (f <= 0) return a;
  if (f >= 1) return b;
  if (!disCurvo(g, i)) return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const t = disTondo(a, b, g.archi[i]), ampia = disAmpiezza(g.archi[i]);
  return pPolare(t.c, t.r, t.orario ? t.a - ampia * f : t.da + ampia * f);
}
// disFrazione(giro, i, p) -> la frazione del lato a cui sta il suo punto più vicino a p
function disFrazione(g, i, p) {
  const a = g.punti[i], b = g.punti[i + 1];
  if (!disCurvo(g, i)) { const d = pMeno(b, a), lunga = d[0] * d[0] + d[1] * d[1]; return lunga < 1e-24 ? 0 : Math.max(0, Math.min(1, pScalare(pMeno(p, a), d) / lunga)); }
  const t = disTondo(a, b, g.archi[i]), ampia = disAmpiezza(g.archi[i]);
  if (pUguali(p, t.c, 1e-12)) return 0;
  const giri = t.orario ? aNorma(t.a - pAngolo(t.c, p)) : aNorma(pAngolo(t.c, p) - t.da);
  return giri <= ampia ? giri / ampia : giri - ampia < 360 - giri ? 1 : 0;
}
// disPosto(giro, p) -> { s, d }: il posto del punto del giro più vicino a p, e quanto dista
function disPosto(g, p) {
  let s = 0, d = Infinity;
  for (let i = 0; i < g.archi.length; i++) {
    if (pDist(g.punti[i], g.punti[i + 1]) < EPS) continue;
    const f = disFrazione(g, i, p), qui = pDist(p, disPuntoLato(g, i, f));
    if (qui < d - 1e-12) { d = qui; s = i + f; }
  }
  return { s, d };
}
const disLungoLato = (g, i) => (disCurvo(g, i) ? disTondo(g.punti[i], g.punti[i + 1], g.archi[i]).r * disRad(disAmpiezza(g.archi[i])) : pDist(g.punti[i], g.punti[i + 1]));
const disLungo = g => g.archi.reduce((somma, _, i) => somma + disLungoLato(g, i), 0);
// disPostoA(giro, metri) -> il posto a una distanza data dall'inizio, misurata lungo il giro
function disPostoA(g, metri) {
  for (let i = 0; i < g.archi.length; i++) {
    const lungo = disLungoLato(g, i);
    if (metri <= lungo + 1e-9 && lungo > EPS) return i + Math.min(1, metri / lungo);
    metri -= lungo;
  }
  return g.archi.length;
}
// disPostoPunto(giro, s) -> il punto che sta in quel posto
const disPostoPunto = (g, s) => { const i = Math.min(Math.floor(s), g.archi.length - 1); return disPuntoLato(g, i, s - i); };
// disGiroPulito(giro) -> lo stesso senza lati di lunghezza zero
function disGiroPulito(g, minimo = 1e-7) {
  const punti = [g.punti[0]], archi = [];
  for (let i = 0; i < g.archi.length; i++) if (!pUguali(g.punti[i + 1], punti[punti.length - 1], minimo)) { punti.push(g.punti[i + 1]); archi.push(g.archi[i]); }
  return { punti, archi };
}
// disTratto(giro, s1, s2) -> il pezzo di giro fra due posti, con s1 < s2
function disTratto(g, s1, s2) {
  const ultimo = g.archi.length - 1, primo = Math.min(Math.floor(s1), ultimo), punti = [disPuntoLato(g, primo, s1 - primo)], archi = [];
  for (let i = primo; i <= ultimo && i < s2; i++) {
    const f1 = Math.max(0, s1 - i), f2 = Math.min(1, s2 - i);
    if (f2 - f1 <= 0) continue;
    punti.push(disPuntoLato(g, i, f2));
    archi.push(!disCurvo(g, i) ? 0 : f1 === 0 && f2 === 1 ? g.archi[i] : Math.tan((f2 - f1) * Math.atan(g.archi[i])));
  }
  return disGiroPulito({ punti, archi });
}
// disInverti(giro) -> percorso al contrario: ogni arco cambia segno.   disCuci(g1, g2) -> uno di seguito all'altro
const disInverti = g => ({ punti: [...g.punti].reverse(), archi: g.archi.map(b => (b ? -b : 0)).reverse() });
const disCuci = (g1, g2) => ({ punti: [...g1.punti, ...g2.punti.slice(1)], archi: [...g1.archi, ...g2.archi] });
// disSpezzata(giro, passo) -> i punti di una spezzata che lo segue, un tratto ogni "passo" gradi al massimo; dove il giro è dritto è esatta
function disSpezzata(g, passo = 6) {
  const punti = [g.punti[0]];
  for (let i = 0; i < g.archi.length; i++) {
    if (disCurvo(g, i)) { const n = Math.max(2, Math.ceil(disAmpiezza(g.archi[i]) / passo)); for (let k = 1; k < n; k++) punti.push(disPuntoLato(g, i, k / n)); }
    punti.push(g.punti[i + 1]);
  }
  return punti;
}

// ---------- area, dentro e fuori ----------
// disAreaGiro(giro) -> l'area chiusa dal giro, positiva se gira in senso antiorario. Esatta: il poligono più i segmenti di cerchio dei lati curvi.
// I conti si fanno dal primo punto: a coordinate grandi (quelle di una mappa) partire dall'origine costerebbe i decimali.
function disAreaGiro(g) {
  const o = g.punti[0];
  let doppia = 0;
  for (let i = 0; i < g.archi.length; i++) {
    doppia += pVettore(pMeno(g.punti[i], o), pMeno(g.punti[i + 1], o));
    if (disCurvo(g, i)) { const giro = 4 * Math.atan(g.archi[i]), r = pDist(g.punti[i], g.punti[i + 1]) / (2 * Math.sin(Math.abs(giro) / 2)); doppia += r * r * (giro - Math.sin(giro)); }
  }
  return doppia / 2;
}
const disAreaContorno = (punti, archi) => Math.abs(disAreaGiro(disGiro(punti, archi, true)));
const disLungoContorno = (punti, archi, chiusa = true) => disLungo(disGiro(punti, archi, chiusa));
// disMonotoni(giro) -> i lati divisi dove una curva smette di salire o di scendere: { a, b, c, r, destra }. Una retta orizzontale li taglia al
// più una volta, e il conto dentro o fuori resta esatto anche sui vertici.
function disMonotoni(g) {
  const pezzi = [];
  for (let i = 0; i < g.archi.length; i++) {
    const a = g.punti[i], b = g.punti[i + 1];
    if (!disCurvo(g, i)) { pezzi.push({ a, b }); continue; }
    const t = disTondo(a, b, g.archi[i]), ampia = disAmpiezza(g.archi[i]), da = t.orario ? t.a : t.da;
    const tagli = [90, 270].map(q => (t.orario ? aNorma(da - q) : aNorma(q - da)) / ampia).filter(f => f > 1e-12 && f < 1 - 1e-12).sort((x, y) => x - y), passi = [0, ...tagli, 1];
    for (let k = 0; k + 1 < passi.length; k++) {
      const angolo = f => (t.orario ? da - ampia * f : da + ampia * f), cima = f => { const q = aNorma(angolo(f)); return [t.c[0], t.c[1] + (q < 180 ? t.r : -t.r)]; };
      pezzi.push({ a: k ? cima(passi[k]) : a, b: k + 2 < passi.length ? cima(passi[k + 1]) : b, c: t.c, r: t.r, destra: Math.cos(disRad(angolo((passi[k] + passi[k + 1]) / 2))) > 0 });
    }
  }
  return pezzi;
}
// disTagliaRiga(pezzi monotoni, y) -> le X in cui la retta orizzontale a quella altezza attraversa il contorno
function disTagliaRiga(pezzi, y) {
  const incroci = [];
  for (const { a, b, c, r, destra } of pezzi) if ((a[1] > y) !== (b[1] > y)) {
    if (!c) { incroci.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); continue; }
    const mezza = Math.sqrt(Math.max(0, r * r - (y - c[1]) * (y - c[1])));
    incroci.push(destra ? c[0] + mezza : c[0] - mezza);
  }
  return incroci;
}
// disContiene(giro, p) -> true se p sta dentro il giro chiuso
const disContiene = (g, p) => disTagliaRiga(disMonotoni(g), p[1]).filter(x => x > p[0]).length % 2 === 1;
// disDentroPrim(primitiva piena, p) -> dentro il contorno e fuori dalle isole
const disDentroPrim = (prim, p) => disContiene(disGiro(prim.punti, prim.archi, true), p) !== (prim.isole || []).some(x => disContiene(disGiro(x.punti, x.archi, true), p));

// ---------- un giro dentro l'altro ----------
const DIS_NODO = 1e-4;   // un decimo di millimetro: due estremi più vicini di così si toccano
// disInterno(giro) -> un punto dentro la figura, il più comodo: a metà del tratto più largo fra alcune righe orizzontali
function disInterno(g) {
  const r = primIngombro({ p: 'linea', punti: g.punti, archi: [...g.archi, 0], chiusa: false }), pezzi = disMonotoni(g);
  let scelto = null, largo = 0;
  for (const f of [0.5, 0.31, 0.71, 0.13, 0.89, 0.03, 0.97]) {
    const y = r.y1 + (r.y2 - r.y1) * f, x = disTagliaRiga(pezzi, y).sort((a, b) => a - b);
    for (let i = 0; i + 1 < x.length; i += 2) if (x[i + 1] - x[i] > largo * 1.2) { largo = x[i + 1] - x[i]; scelto = [(x[i] + x[i + 1]) / 2, y]; }
  }
  return scelto;
}
// disSta(dentro, fuori) -> true se il primo giro sta tutto nel secondo, che può toccare ma non attraversare
function disSta(a, b) {
  if (!(Math.abs(disAreaGiro(a)) < Math.abs(disAreaGiro(b)) - 1e-9)) return false;
  const prova = a.archi.flatMap((_, i) => [a.punti[i], disPuntoLato(a, i, 0.5)]).filter(p => disPosto(b, p).d > DIS_NODO), dentro = disInterno(a);
  return prova.every(p => disContiene(b, p)) && !!dentro && disContiene(b, dentro);
}
// disNidi(giri chiusi) -> [{ giro, isole: [giro] }]: i giri a profondità pari fanno da contorno, quelli che stanno subito dentro sono le loro isole
function disNidi(giri) {
  const buoni = giri.filter(g => Math.abs(disAreaGiro(g)) > 1e-9), sopra = buoni.map(a => buoni.filter(b => b !== a && disSta(a, b)));
  return buoni.map((giro, i) => (sopra[i].length % 2 ? null : { giro, isole: buoni.filter((x, j) => sopra[j].length === sopra[i].length + 1 && sopra[j].includes(giro)) })).filter(Boolean);
}
// l'area netta di un tratteggio: il contorno meno le isole
const disAreaNetta = o => Math.max(0, disAreaContorno(o.contorno, o.archi) - (o.isole || []).reduce((somma, x) => somma + disAreaContorno(x.punti, x.archi), 0));
const disGiroDi = o => disGiro(o.contorno, o.archi, true);

// ---------- fare un arco ----------
// disPiegaTre(a, m, b) -> il numero del lato che va da a fino a b passando per m; 0 se i tre punti sono in fila
function disPiegaTre(a, m, b) {
  const u = pMeno(a, m), v = pMeno(b, m), croce = pVettore(u, v), scala = Math.hypot(...u) * Math.hypot(...v);
  if (scala < 1e-18 || Math.abs(croce) < 1e-9 * scala && pScalare(u, v) < 0) return 0;
  // l'angolo in m vede la corda: l'arco dalla parte opposta è il suo doppio, quindi quello percorso è 360 gradi meno il doppio
  const vede = Math.atan2(Math.abs(croce), pScalare(u, v)), giro = 2 * Math.PI - 2 * vede;
  return Math.tan(giro / 4) * (croce < 0 ? 1 : -1);
}
// disPiegaTangente(direzione, a, b) -> il numero del lato che parte da a in quella direzione (gradi) e arriva in b; null se dovrebbe tornare indietro
function disPiegaTangente(direzione, a, b) {
  const scarto = aNorma(pAngolo(a, b) - direzione + 180) - 180;
  return Math.abs(scarto) > 179.999 ? null : Math.tan(disRad(scarto) / 2);
}
// disDirezione(giro, i, fine) -> la direzione del lato (gradi) dove comincia, oppure dove finisce
function disDirezione(g, i, fine = false) {
  const mezza = 2 * disGradi(Math.atan(g.archi[i])), corda = pAngolo(g.punti[i], g.punti[i + 1]);
  return aNorma(fine ? corda + mezza : corda - mezza);
}
