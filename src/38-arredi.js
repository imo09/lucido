// ARREDI, SECONDA PARTE: dai pezzi inseriti in pianta ai solidi di viste, 3D e IFC. Motore, senza pagina (prove/arredi.test.mjs). Contratti, O7.
//   arrParti(doc, inserimento, livello) -> [{ materia, gruppo, celle }] nelle coordinate del disegno, z dal pavimento; vuoto se il blocco non ha una forma
//   arrAlta('LAVABO') -> { altezza, quota, fonte, tipica }, o null
// Un blocco che contiene altri blocchi (un ambiente tipo) porta le forme di ciò che ha dentro.

function arrAlta(b) {
  const nome = typeof b === 'string' ? b : b.nome, k = [nome, b.origine && b.origine.nome].find(n => n && Object.hasOwn(ARR_ALTEZZE, n));
  if (!k) return null;
  const [altezza, quota, fonte] = ARR_ALTEZZE[k];
  return { altezza, quota, fonte, tipica: fonte === 'tipica' };
}
// di fronte, di fianco, in sezione: la voce è già un disegno in alzato, non un oggetto da mettere in pianta
const ARR_ALZATI = /-(FRONTE|FIANCO|SEZIONE)(-|$)/;
const arrFormaDi = b => (b && !ARR_ALZATI.test(b.nome) && arrAlta(b) && (ARR_FORME[b.nome] || ARR_FORME[(b.origine || {}).nome] || ARR_FORME[b.famiglia])) || null;
// Di certe cose l'altezza cambia da una all'altra: un albero, un lampione, un cancello, una porta. Il pezzo porta la sua, in Proprietà; gli altri hanno quella della tabella
const ARR_REGOLA = ['albero', 'conifera', 'arbusto', 'PALMA', 'lampione', 'cancello', 'PORTONE-SCORREVOLE-300', 'PORTONE-A-LIBRO-300', 'PORTONE-LATERALE-250', 'porta-speciale', 'porta-girevole', 'PARETE-PIEGHEVOLE-300'];
const arrRegola = b => !!b && !!arrFormaDi(b) && (ARR_REGOLA.includes(b.nome) || ARR_REGOLA.includes(b.famiglia));
const arrSua = (b, o) => (o.altezza && arrRegola(b) ? o.altezza / (o.scala || 1) : null);
const ARR_PRONTE = new WeakMap();   // blocco -> livello e altezza -> parti nelle coordinate del blocco
function arrDelBlocco(b, l, sua = null) {
  let pronte = ARR_PRONTE.get(b);
  if (!pronte) ARR_PRONTE.set(b, pronte = {});
  const k = l + '/' + (sua || '');
  if (!pronte[k]) {
    const a = arrAlta(b), [w, h] = b.misure, tondo = x => Math.round(x * 1e6) / 1e6;
    pronte[k] = arrFormaDi(b)({ nome: ARR_ALTEZZE[b.nome] ? b.nome : b.origine.nome, w, h, l, z0: a.quota, z1: tondo(a.quota + (sua || a.altezza)), oggetti: b.oggetti }).filter(p => p.celle.length)
      .map(p => ({ ...p, spigoli: vstSpigoli([{ ...p, famiglia: p.gruppo }]) }));   // gli spigoli di un mobile sono sempre quelli: si cercano una volta, poi si spostano con lui
  }
  return pronte[k];
}
const arrMatrice = (b, o) => { const base = b.base || [0, 0]; return matComponi(matTrasla(-base[0], -base[1]), matScala(o.scala || 1), o.specchio ? [-1, 0, 0, 1, 0, 0] : matIdentita(), matRuota(o.angolo || 0), matTrasla(o.pos[0], o.pos[1])); };
const arrSposta = (spigoli, f, n) => spigoli.map(s => ({ ...s, a: f(s.a), b: f(s.b), ...(n && s.liscio ? { liscio: s.liscio.map(n) } : {}) }));
function arrParti(doc, o, l = 50, fondo = 0) {
  const b = libDi(doc, o.blocco);
  if (!b || fondo > 4) return [];
  const suoi = arrFormaDi(b) ? arrDelBlocco(b, l, arrSua(b, o)) : b.oggetti.filter(x => x.tipo === 'inserimento').flatMap((x, i) => arrParti(doc, x, l, fondo + 1).map(p => ({ ...p, gruppo: i + '.' + p.gruppo })));
  if (!suoi.length) return suoi;
  const m = arrMatrice(b, o), k = o.scala || 1, zero = matPunto(m, [0, 0]), f = p => [...matPunto(m, [p[0], p[1]]), p[2] * k], n = p => { const q = matPunto(m, [p[0], p[1]]); return [(q[0] - zero[0]) / k, (q[1] - zero[1]) / k, p[2]]; };
  return suoi.map(p => ({ ...p, celle: p.celle.map(c => arrMappa(c, f, !!o.specchio)), spigoli: arrSposta(p.spigoli, f, n) }));
}
// arrHaForma(doc, inserimento) -> true se in 3D si vede qualcosa
const arrHaForma = (doc, o, fondo = 0) => { const b = o.tipo === 'inserimento' && libDi(doc, o.blocco); return !!b && fondo <= 4 && (!!arrFormaDi(b) || b.oggetti.some(x => x.tipo === 'inserimento' && arrHaForma(doc, x, fondo + 1))); };
// Chi spegne il lucido degli arredi li toglie anche da viste e 3D: sono ciò che riempie l'edificio, non l'edificio
const arrSiVede = (doc, o) => { const l = doc.lucidi.find(x => x.id === o.lucido); return !l || l.visibile !== false; };
const arrSuoi = doc => doc.oggetti.filter(o => o.tipo === 'inserimento' && arrSiVede(doc, o) && arrHaForma(doc, o));
// arrTetto(x, punto) -> [z, dz/dx, dz/dy]: il piano su cui poggia un lucernario. Il manto del tetto che ha sotto, con la sua pendenza; senza un tetto, la cima del piano
function arrTetto(x, punto) {
  const t = x.tetti.find(t => poligonoContiene(t.t.contorno, punto));
  if (!t) return [x.piano.quota + x.piano.altezza, 0, 0];
  const z = p => t.imposta + t.t.z(p) + mdlTettoSpesso(t.o), q = z(punto), e = 0.001;
  return [q, (z([punto[0] + e, punto[1]]) - q) / e, (z([punto[0], punto[1] + e]) - q) / e];
}
vstForma('inserimento', (o, x) => {
  const b = libDi(x.doc, o.blocco), sopra = b && ARR_SUL_TETTO.test(b.nome) && arrTetto(x, o.pos);
  if (sopra) return (arrSiVede(x.doc, o) ? arrParti(x.doc, o, x.livello) : []).map(p => ({ ruolo: 'arredo', materia: p.materia, famiglia: o.id + '/' + p.gruppo, celle: p.celle.map(c => arrMappa(c, q => [q[0], q[1], q[2] + sopra[0] + (q[0] - o.pos[0]) * sopra[1] + (q[1] - o.pos[1]) * sopra[2]])) }));
  const su = q => [q[0], q[1], q[2] + x.piano.quota];
  return (arrSiVede(x.doc, o) ? arrParti(x.doc, o, x.livello) : []).map(p => ({ ruolo: 'arredo', materia: p.materia, famiglia: o.id + '/' + p.gruppo, celle: p.celle.map(c => vstMossa(c, su)), spigoli: arrSposta(p.spigoli, su) }));
});

// ---------- IFC ----------
// arrIfc(blocco) -> [entità, genere]: che cosa è, per un programma che legge l'IFC
const ARR_IFC = { vaso: ['IFCSANITARYTERMINAL', 'TOILETPAN'], bidet: ['IFCSANITARYTERMINAL', 'BIDET'], lavabo: ['IFCSANITARYTERMINAL', 'WASHHANDBASIN'], doccia: ['IFCSANITARYTERMINAL', 'SHOWER'], vasca: ['IFCSANITARYTERMINAL', 'BATH'], lavello: ['IFCSANITARYTERMINAL', 'SINK'],
  lavatrice: ['IFCELECTRICAPPLIANCE', 'WASHINGMACHINE'], lavastoviglie: ['IFCELECTRICAPPLIANCE', 'DISHWASHER'], frigorifero: ['IFCELECTRICAPPLIANCE', 'FRIDGE_FREEZER'], 'CONGELATORE-POZZETTO': ['IFCELECTRICAPPLIANCE', 'FREEZER'], 'piano-cottura': ['IFCELECTRICAPPLIANCE', 'ELECTRICCOOKER'], elettrodomestico: ['IFCELECTRICAPPLIANCE', 'NOTDEFINED'],
  letto: ['IFCFURNITURE', 'BED'], 'letto-salvaspazio': ['IFCFURNITURE', 'BED'], CULLA: ['IFCFURNITURE', 'BED'], 'LETTINO-BAMBINO': ['IFCFURNITURE', 'BED'], tavolo: ['IFCFURNITURE', 'TABLE'], 'tavolo-da-ristorante': ['IFCFURNITURE', 'TABLE'], tavolino: ['IFCFURNITURE', 'TABLE'], 'TAVOLO-ALLUNGABILE': ['IFCFURNITURE', 'TABLE'],
  sedia: ['IFCFURNITURE', 'CHAIR'], SGABELLO: ['IFCFURNITURE', 'CHAIR'], divano: ['IFCFURNITURE', 'SOFA'], scrivania: ['IFCFURNITURE', 'DESK'], scaffale: ['IFCFURNITURE', 'SHELF'],
  ...Object.fromEntries(['albero', 'conifera', 'arbusto', 'aiuola', 'PALMA', 'FIORIERA'].map(k => [k, ['IFCGEOGRAPHICELEMENT', 'NOTDEFINED']])),
  ...Object.fromEntries(['ascensore', 'ascensore-pubblico', 'MONTACARICHI-1000', 'MONTAVIVANDE-60'].map(k => [k, ['IFCTRANSPORTELEMENT', 'ELEVATOR']])), 'scala-mobile': ['IFCTRANSPORTELEMENT', 'ESCALATOR'], 'PIATTAFORMA-ELEVATRICE': ['IFCTRANSPORTELEMENT', 'LIFTINGGEAR'],
  'banco-di-scuola': ['IFCFURNITURE', 'DESK'], 'posto-in-sala': ['IFCFURNITURE', 'CHAIR'], 'letto-di-cura': ['IFCFURNITURE', 'BED'], 'scaffale-da-negozio': ['IFCFURNITURE', 'SHELF'], 'scaffalatura-da-magazzino': ['IFCFURNITURE', 'SHELF'], archivio: ['IFCFURNITURE', 'FILECABINET'],
  'doccia-accessibile': ['IFCSANITARYTERMINAL', 'SHOWER'], FONTANELLA: ['IFCSANITARYTERMINAL', 'SANITARYFOUNTAIN'], 'banco-frigo': ['IFCELECTRICAPPLIANCE', 'FRIDGE_FREEZER'],
  // ciò che non ha una classe sua resta un elemento generico con il suo nome: persone, mezzi, porte e finestre messe come simbolo
  ...Object.fromEntries(['automobile', 'mezzo-pesante', 'due-ruote', 'casa-mobile', 'contenitore', 'barca', 'persona-pianta', 'carrozzina', 'carrozzina-occupata', 'PASSEGGINO', 'AUTO-PORTE-APERTE', 'porta-speciale', 'porta-girevole', 'finestra-in-pianta', 'persiana', 'finestra-da-tetto', 'lucernario', 'PARETE-PIEGHEVOLE-300', 'cancello', 'portone', 'pergola', 'piscina', 'GAZEBO', 'PENSILINA', 'tettoia-bici', 'SCALA-PASSI-ALTERNI', 'SCALA-A-PIOLI-PIANTA', 'carico-merci', 'maniglione'].map(k => [k, ['IFCBUILDINGELEMENTPROXY', 'NOTDEFINED']])) };
const arrIfc = b => ARR_IFC[b.nome] || ARR_IFC[b.famiglia] || ['IFCFURNITURE', 'NOTDEFINED'];

// ---------- proprietà ----------
// quanto è alto il pezzo scelto; un'altezza senza una fonte lo dice
const ARR_NOMI = new Set(LIB_CATALOGO.filter(v => ARR_REGOLA.includes(v[0]) || ARR_REGOLA.includes((v[8] || {}).famiglia)).map(v => v[0]));
tipoOggetto({ ...TIPI.inserimento, tocca: 'arredi', campi: { ...TIPI.inserimento.campi, altezza: { tipo: 'verticale', titolo: 'Altezza', facoltativo: true, se: o => ARR_NOMI.has(o.blocco) } }, misure: (o, doc) => { const b = doc && libDi(doc, o.blocco), a = b && arrFormaDi(b) && arrAlta(b), k = o.scala || 1; return a ? [...(arrSua(b, o) ? [] : [{ titolo: a.tipica ? 'Altezza tipica' : 'Altezza', valore: a.altezza * k, unita: 'm' }]), ...(a.quota ? [{ titolo: 'Da terra', valore: a.quota * k, unita: 'm' }] : [])] : []; } });
