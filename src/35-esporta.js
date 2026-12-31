// ESPORTA: il disegno come immagine vettoriale (SVG). Nucleo, senza pagina: si prova con node.
// Lo stesso SVG serve a tre cose: il file .svg da scaricare, il foglio della stampa (65-formati.js) e, per chi lo vuole, un'anteprima.
// L'immagine a punti (PNG) si fa invece con la stessa resa della tela e sta in 65-formati.js, perché ha bisogno del browser.
//
//   espZona(doc, 'estensioni' | 'vista' | { x1, y1, x2, y2 }, vista) -> il riquadro del disegno da esportare, o null se non c'è nulla
//   espSvg(doc, opzioni) -> { svg, zona, largo, alto, oggetti, avvisi }
// opzioni:
//   zona        il riquadro da mostrare (predefinito: tutto ciò che sta sui lucidi visibili, con un piccolo margine)
//   perMetro    quante unità dell'SVG vale un metro (predefinito 1: le coordinate sono in metri). La stampa usa i millimetri di carta.
//   unita       'mm' scrive larghezza e altezza in millimetri veri (per la stampa); altrimenti largoPx dà la larghezza in pixel
//   penne       { mm: true } le penne valgono i loro millimetri sulla carta; altrimenti sono in scala con il disegno (doc.scala)
//   colori      nome di inchiostro o '#rrggbb' -> il colore da scrivere. Senza, tutto è nel colore del testo di chi mostra l'SVG (nero)
//   fondo       colore del fondo, o niente

const ESP_TRATTI = { continua: null, tratteggiata: [3, 1.5], puntinata: [0.4, 1.2], 'tratto-punto': [5, 1.5, 0.4, 1.5] };   // millimetri sulla carta
const ESP_SPAZIO = 'http://www.w3.org/2000/svg';
const ESP_CARATTERE = '\'Space Grotesk\', Arial, Helvetica, sans-serif';
const espXml = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const espN = n => String(Math.round(n * 1e4) / 1e4);

function espZona(doc, zona, vista) {
  if (zona && typeof zona === 'object' && Number.isFinite(zona.x1)) return rqDaPunti([[zona.x1, zona.y1], [zona.x2, zona.y2]]);
  if (zona === 'vista' && vista) return vistaRiquadro(vista);
  const tutto = docIngombro(doc);
  if (rqEVuoto(tutto)) return null;
  return rqAllarga(tutto, Math.max(tutto.x2 - tutto.x1, tutto.y2 - tutto.y1, 0.1) * 0.03);
}

// espPrimitiva(primitiva, { X, Y, k, mm, colore, tipoLinea }) -> il pezzo di SVG, o '' se non lascia segno.
//   una primitiva può avere colore e penna suoi (contratti, C4): con tinta(nome) il colore diventa quello dell'SVG
//   X, Y   dal punto alla coordinata scritta;   k   quante unità dell'SVG vale un'unità del disegno;   mm   quante ne vale un millimetro di carta
function espPrimitiva(prim, { X, Y, k, mm, colore: base, tipoLinea, tinta }) {
  const proprio = !!(prim.colore && tinta), colore = proprio ? tinta(prim.colore) : base;
  const tratto = ESP_TRATTI[prim.tipoLinea || tipoLinea], altro = (proprio ? ` stroke="${colore}"` : '') + (prim.penna && tinta ? ` stroke-width="${espN(Math.max(prim.penna * mm, 1e-4))}"` : '') + (tratto ? ` stroke-dasharray="${tratto.map(t => espN(t * mm)).join(' ')}"` : '') + (prim.tenue ? ' stroke-opacity="0.55"' : '');
  if (prim.p === 'linea') {
    if (prim.punti.length < 2) return '';
    const riempi = prim.riempi === 'pieno' ? ` fill="${colore}"` : prim.riempi === 'campitura' ? ` fill="${colore}" fill-opacity="0.12"` : '';
    if (prim.tipoLinea === 'nessuna' && !riempi) return '';   // una campitura senza bordo e senza riempimento non lascia segno
    if (primCurva(prim)) {   // lati curvi e isole: un percorso solo, con i vuoti lasciati vuoti
      const giro = (punti, archi, chiusa) => { const g = disGiro(punti, archi, chiusa); return `M${X(punti[0])} ${Y(punti[0])}` + g.archi.map((b, i) => { const q = g.punti[i + 1], r = disCurvo(g, i) && espN(disTondo(g.punti[i], q, b).r * k); return r ? `A${r} ${r} 0 ${Math.abs(b) > 1 ? 1 : 0} ${b > 0 ? 0 : 1} ${X(q)} ${Y(q)}` : `L${X(q)} ${Y(q)}`; }).join('') + (chiusa ? 'Z' : ''); };
      return `<path d="${giro(prim.punti, prim.archi, prim.chiusa)}${(prim.isole || []).map(x => giro(x.punti, x.archi, true)).join('')}"${riempi && riempi + ' fill-rule="evenodd"'}${prim.tipoLinea === 'nessuna' ? ' stroke="none"' : altro}/>`;
    }
    return `<${prim.chiusa ? 'polygon' : 'polyline'} points="${prim.punti.map(p => X(p) + ',' + Y(p)).join(' ')}"${riempi}${prim.tipoLinea === 'nessuna' ? ' stroke="none"' : altro}/>`;
  }
  if (prim.tipoLinea === 'nessuna') return '';   // la primitiva è solo campitura (i muri), il tratto non si disegna
  if (prim.p === 'cerchio') return `<circle cx="${X(prim.c)}" cy="${Y(prim.c)}" r="${espN(prim.r * k)}"${altro}/>`;
  if (prim.p === 'arco') {
    const da = pPolare(prim.c, prim.r, prim.da), a = pPolare(prim.c, prim.r, prim.a), r = espN(prim.r * k);
    return `<path d="M${X(da)} ${Y(da)}A${r} ${r} 0 ${arcoAmpiezza(prim.da, prim.a) > 180 ? 1 : 0} 0 ${X(a)} ${Y(a)}"${altro}/>`;
  }
  if (prim.p !== 'testo') return '';
  const ancora = prim.all === 'centro' ? 'middle' : prim.all === 'dx' ? 'end' : 'start', giro = prim.angolo ? ` transform="rotate(${espN(-prim.angolo)} ${X(prim.pos)} ${Y(prim.pos)})"` : '';
  return `<text x="${X(prim.pos)}" y="${Y(prim.pos)}" font-size="${espN(prim.h * k / 0.72)}" text-anchor="${ancora}" fill="${colore}" stroke="none"${giro}>${espXml(prim.testo)}</text>`;
}
// espOggetti(doc, oggetti, { X, Y, k, mm, tinta }) -> { pezzi, quanti }: gli oggetti dati, ognuno nel suo gruppo con colore e penna
function espOggetti(doc, oggetti, { X, Y, k, mm, tinta }) {
  const pezzi = [];
  for (const o of oggetti) {
    const stile = oggettoStile(doc, o), colore = tinta(stile.colore), dentro = oggettoPrimitive(doc, o).map(prim => espPrimitiva(prim, { X, Y, k, mm, colore, tinta, tipoLinea: stile.tipoLinea })).join('');
    if (dentro) pezzi.push(`<g stroke="${colore}" stroke-width="${espN(Math.max(stile.penna * mm, 1e-4))}">${dentro}</g>`);
  }
  return { pezzi, quanti: pezzi.length };
}

function espSvg(doc, opzioni = {}) {
  const zona = opzioni.zona || espZona(doc, 'estensioni') || { x1: 0, y1: 0, x2: 10, y2: 7 }, k = opzioni.perMetro || 1;
  const largo = (zona.x2 - zona.x1) * k, alto = (zona.y2 - zona.y1) * k;
  const X = p => espN((p[0] - zona.x1) * k), Y = p => espN((zona.y2 - p[1]) * k);
  const mm = opzioni.penne && opzioni.penne.mm ? (opzioni.penne.perMm || 1) : k * doc.scala / 1000;   // quante unità dell'SVG vale un millimetro di penna
  const tinta = nome => opzioni.colori ? opzioni.colori(nome) || 'currentColor' : 'currentColor';
  const nascosto = new Set(doc.lucidi.filter(l => !l.visibile).map(l => l.id));
  const visibili = doc.oggetti.filter(o => { if (nascosto.has(o.lucido)) return false; const ingombro = oggettoIngombro(doc, o); return !rqEVuoto(ingombro) && rqSiToccano(ingombro, zona); });
  const { pezzi, quanti } = espOggetti(doc, visibili, { X, Y, k, mm, tinta });
  const misure = opzioni.unita === 'mm' ? ` width="${espN(largo)}mm" height="${espN(alto)}mm"` : opzioni.largoPx ? ` width="${Math.round(opzioni.largoPx)}" height="${Math.round(opzioni.largoPx * alto / largo)}"` : '';
  const svg = `<svg xmlns="${ESP_SPAZIO}" viewBox="0 0 ${espN(largo)} ${espN(alto)}"${misure} fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="${ESP_CARATTERE}">`
    + `<title>${espXml(doc.nome)}</title>` + (opzioni.fondo ? `<rect width="${espN(largo)}" height="${espN(alto)}" fill="${opzioni.fondo}" stroke="none"/>` : '') + pezzi.join('') + '</svg>';
  const avvisi = [];
  const senzaDisegno = doc.oggetti.filter(o => !nascosto.has(o.lucido) && !TIPI[o.tipo]).length;
  if (senzaDisegno) avvisi.push(conta(senzaDisegno, 'oggetto di un tipo che l\'app non sa disegnare è rimasto fuori', 'oggetti di tipi che l\'app non sa disegnare sono rimasti fuori') + '.');
  if (doc.sottofondi && doc.sottofondi.some(s => s.visibile)) avvisi.push('I sottofondi (immagini, PDF, disegni collegati) non entrano nell\'SVG.');
  return { svg, zona, largo, alto, oggetti: quanti, avvisi };
}

// ---------- il foglio della stampa ----------
// stampaFoglio(doc, { foglio: 'A3', orientamento: 'orizzontale', scala: 100 | null, zona, margine: 10 }) -> le misure del foglio e della parte
// di disegno che ci va sopra. scala null: la più grande fra quelle tonde che fa stare la zona nel foglio ("Adatta").
//   { largoMm, altoMm, scala, zona (il riquadro del disegno che copre il foglio dentro i margini), dentro (true se la zona chiesta ci sta) }
const STAMPA_SCALE = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
function stampaFoglio(doc, { foglio = 'A3', orientamento = 'orizzontale', scala = null, zona = null, margine = 10 } = {}) {
  const [corto, lungo] = FOGLI[foglio] || FOGLI.A3, verticale = orientamento === 'verticale';
  const largoMm = verticale ? corto : lungo, altoMm = verticale ? lungo : corto, utileX = largoMm - 2 * margine, utileY = altoMm - 2 * margine;
  const chiesta = zona || espZona(doc, 'estensioni') || { x1: 0, y1: 0, x2: 1, y2: 1 }, lx = chiesta.x2 - chiesta.x1, ly = chiesta.y2 - chiesta.y1;
  const giusta = STAMPA_SCALE.find(s => lx * 1000 / s <= utileX + 1e-9 && ly * 1000 / s <= utileY + 1e-9) || STAMPA_SCALE[STAMPA_SCALE.length - 1];
  const s = scala > 0 ? scala : giusta, c = rqCentro(chiesta), mx = utileX / 1000 * s / 2, my = utileY / 1000 * s / 2;
  return { foglio, orientamento, largoMm, altoMm, margine, scala: s, adatta: !(scala > 0), zona: { x1: c[0] - mx, y1: c[1] - my, x2: c[0] + mx, y2: c[1] + my },
    dentro: lx * 1000 / s <= utileX + 1e-6 && ly * 1000 / s <= utileY + 1e-6, disegnoMm: [lx * 1000 / s, ly * 1000 / s] };
}
// stampaSvg(doc, foglio, { colori }) -> l'SVG del foglio, in millimetri veri: penne in millimetri di carta, margini compresi
function stampaSvg(doc, f, opzioni = {}) {
  const perMetro = 1000 / f.scala, bordo = f.margine / perMetro;
  return espSvg({ ...doc, scala: f.scala }, { zona: rqAllarga(f.zona, bordo), perMetro, unita: 'mm', penne: { mm: true }, colori: opzioni.colori });
}
