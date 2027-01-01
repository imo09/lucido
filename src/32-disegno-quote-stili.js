// STILI DI QUOTA: quali ci sono, che cosa regolano, le misure pronte per disegnare, e come passano da un disegno all'altro.
// Motore, senza pagina: si prova con node (prove/disegno-stili.test.mjs). La forma è in docs/contratti.md, C2.

const DIS_SEGNI = ['tratto', 'freccia', 'punto', 'nessuno'], DIS_UNITA = { m: 1, cm: 100, mm: 1000 };
const DIS_QUOTA_CARTA = 1.8;   // altezza sulla carta del testo di una quota nuova, in millimetri
// i due stili che ci sono sempre: il primo è l'aspetto delle quote senza stile
const DIS_OBLIQUO = 'Tratto obliquo';
const DIS_PRONTI = [{ nome: DIS_OBLIQUO, altezzaCarta: DIS_QUOTA_CARTA, segno: 'tratto', unita: 'm', decimali: 2 }, { nome: 'Frecce', altezzaCarta: DIS_QUOTA_CARTA, segno: 'freccia', unita: 'm', decimali: 2 }];
// i campi facoltativi: genere (mm, colore, testo, sì), minimo e massimo delle misure
const DIS_STILE_CAMPI = {
  aperta: { genere: 'booleano' }, segnoLungo: { genere: 'mm', min: 0.1, max: 50 }, segnoPenna: { genere: 'mm', min: 0.05, max: 5 }, prosegue: { genere: 'mm', min: 0, max: 50 },
  penna: { genere: 'mm', min: 0.05, max: 5 }, colore: { genere: 'colore' }, pennaRif: { genere: 'mm', min: 0.05, max: 5 }, coloreRif: { genere: 'colore' },
  oltre: { genere: 'mm', min: 0, max: 50 }, distacco: { genere: 'mm', min: 0, max: 50 }, lungoRif: { genere: 'mm', min: 0.1, max: 500 },
  stacco: { genere: 'mm', min: 0, max: 50 }, prefisso: { genere: 'testo', max: 20 }, suffisso: { genere: 'testo', max: 20 }, coloreTesto: { genere: 'colore' }
};
// disStileCampo('oltre', 1.5) -> true se quel valore va bene per quel campo facoltativo
function disStileCampo(campo, v) {
  const c = DIS_STILE_CAMPI[campo];
  if (c.genere === 'mm') return Number.isFinite(v) && v >= c.min && v <= c.max;
  if (c.genere === 'colore') return INCHIOSTRI.includes(v) || /^#[0-9a-f]{6}$/i.test(v);
  return c.genere === 'testo' ? typeof v === 'string' && v.length > 0 && v.length <= c.max : v === true;
}
const disStileBuono = s => !!s && typeof s.nome === 'string' && !!s.nome.trim() && DIS_SEGNI.includes(s.segno) && !!DIS_UNITA[s.unita] && Number.isInteger(s.decimali) && s.decimali >= 0 && s.decimali <= 3 && s.altezzaCarta > 0;
const disStilePulito = s => Object.fromEntries(Object.entries(s).filter(([k, v]) => !Object.hasOwn(DIS_STILE_CAMPI, k) || disStileCampo(k, v)));

// disStiliScritti(doc) -> quelli scritti nel disegno; uno scritto male da un altro programma si salta. disStili(doc) -> tutti: prima i due pronti, poi
// gli altri. L'elenco di un disegno non si cambia mai sul posto, quindi si legge una volta.
const DIS_LETTI = new WeakMap();
function disStiliLetti(doc) {
  const elenco = doc && Array.isArray(doc.stiliQuota) ? doc.stiliQuota : NESSUNO;
  let x = DIS_LETTI.get(elenco);
  if (!x) {
    const scritti = [];
    for (const s of elenco) if (disStileBuono(s) && !scritti.some(y => y.nome === s.nome)) scritti.push(disStilePulito(s));
    const tutti = [...DIS_PRONTI.map(p => scritti.find(s => s.nome === p.nome) || p), ...scritti.filter(s => !DIS_PRONTI.some(p => p.nome === s.nome))];
    DIS_LETTI.set(elenco, x = { scritti, tutti, per: new Map(tutti.map(s => [s.nome, s])) });
  }
  return x;
}
const disStiliScritti = doc => disStiliLetti(doc).scritti;
const disStili = doc => disStiliLetti(doc).tutti;
// disStileDi(doc, 'Frecce') -> lo stile con quel nome, o undefined. disStileTrova fa lo stesso senza badare alle maiuscole
const disStileDi = (doc, nome) => disStiliLetti(doc).per.get(nome);
const disStileTrova = (doc, nome) => { const n = String(nome || '').trim(); return disStileDi(doc, n) || disStili(doc).find(s => s.nome.toLowerCase() === n.toLowerCase()); };
const disStileScritto = (doc, nome) => disStiliScritti(doc).some(s => s.nome === nome);
const disStilePronto = nome => DIS_PRONTI.some(s => s.nome === nome);
// disStile(doc, quota) -> { segno, unita, decimali, ... }: quello della quota, oppure quello di sempre (segno null: tratti, o frecce per angoli e raggi)
const DIS_STILE = { segno: null, unita: 'm', decimali: 2 };
const disStile = (doc, o) => (o.stile && disStileDi(doc, o.stile)) || DIS_STILE;
// disNomeStile(doc, quota) -> il nome da mostrare; disStileCorrente(doc) -> quello delle quote nuove
const disNomeStile = (doc, o) => (o.stile && disStileDi(doc, o.stile) ? o.stile : DIS_OBLIQUO);
const disStileCorrente = doc => (disStileDi(doc, doc.stileQuota) ? doc.stileQuota : DIS_OBLIQUO);

// ---------- misure ----------
// disProporzioni(segno) -> le misure che mancano, in altezze di testo
const DIS_LUNGO = { tratto: 1, freccia: 1.1, punto: 0.4, nessuno: 1 };
const disProporzioni = segno => ({ segnoLungo: DIS_LUNGO[segno], prosegue: segno === 'tratto' ? 0.5 : 0, oltre: 0.5, distacco: 0.5, stacco: 0.35 });
// disStileIntero(stile) -> lo stile con tutte le sue misure, in millimetri: quelle che mancano prendono la proporzione
function disStileIntero(s) { const p = disProporzioni(s.segno); return { ...Object.fromEntries(Object.entries(p).map(([k, n]) => [k, Math.round(n * s.altezzaCarta * 1e4) / 1e4])), ...s }; }
// disVeste(quota, doc, tonda) -> tutto ciò che serve a disegnarla, in metri alla scala di doc:
//   h altezza del testo; segno, aperta, a (la grandezza del segno: il tratto è lungo a, la freccia 1,1 a, il punto è largo 0,4 a), mezza (mezza
//   larghezza della freccia); prosegue, oltre, distacco, lungoRif, stacco; linea, rif, segnoStile, testo: colore e penna delle parti, solo se ci sono
//   giu e cresce: quanto la scritta scende sotto la base, in altezze, e quanto è più alta delle sole cifre (disVesteScritta)
//   alto e dentro: quanto il segno, con il suo spessore, sporge sopra la linea di quota e quanto entra lungo la linea
// tonda: su archi e raggi un tratto a 45 gradi non si legge, e al suo posto va una freccia
function disVeste(o, doc, tonda) {
  const s = disStile(doc, o), h = altezzaVera(o, doc), k = (doc && doc.scala > 0 ? doc.scala : 100) / 1000, suo = s.segno || 'tratto', mm = (campo, parte) => (s[campo] >= 0 ? s[campo] * k : h * parte);
  const segno = tonda && suo === 'tratto' ? 'freccia' : suo, a = s.segnoLungo > 0 ? s.segnoLungo * k / DIS_LUNGO[suo] : h, mezza = a * (s.aperta ? 0.295 : 0.2), tratto = (s.segnoPenna || s.penna || 0) * k / 2;
  const tinta = (colore, penna) => ({ ...(colore ? { colore } : {}), ...(penna ? { penna } : {}) });
  return { stile: s, h, segno, aperta: !!s.aperta, a, mezza, prosegue: segno === 'tratto' ? mm('prosegue', 0.5) : 0, oltre: mm('oltre', 0.5), distacco: mm('distacco', 0.5), lungoRif: s.lungoRif > 0 ? s.lungoRif * k : Infinity, stacco: mm('stacco', 0.35), giu: 0.2, cresce: 0,
    linea: tinta(s.colore, s.penna), rif: tinta(s.coloreRif, s.pennaRif), segnoStile: tinta(s.colore, s.segnoPenna || s.penna), testo: tinta(s.coloreTesto),
    alto: { tratto: a * 0.5 * Math.SQRT1_2, freccia: mezza, punto: a * 0.2, nessuno: 0 }[segno] + tratto, dentro: { tratto: a * 0.5 * Math.SQRT1_2, freccia: a * 1.1, punto: a * 0.2, nessuno: 0 }[segno] + tratto };
}
// disValore(4.4, stile) -> "4,40"; in centimetri, senza decimali e con il suffisso "440 cm"
const disValore = (metri, s) => (s.prefisso || '') + misura(metri * DIS_UNITA[s.unita], s.decimali) + (s.suffisso || '');
// disSegno(veste, punto, verso) -> le primitive del segno in fondo a una linea di quota; la freccia punta in direzione "verso" (gradi). Il tratto
// obliquo non passa di qui: lo disegna disQuotaPrimitive
function disSegno(w, q, verso) {
  if (w.segno === 'nessuno') return [];
  if (w.segno === 'punto') return [{ p: 'linea', punti: [pPolare(q, w.a * 0.2, 0), pPolare(q, w.a * 0.2, 180)], archi: [1, 1], chiusa: true, riempi: 'pieno', ...w.segnoStile }];
  const coda = pPolare(q, w.a * 1.1, verso + 180), lati = [pPolare(coda, w.mezza, verso + 90), pPolare(coda, w.mezza, verso - 90)];
  return [w.aperta ? { p: 'linea', punti: [lati[0], q, lati[1]], ...w.segnoStile } : { p: 'linea', punti: [q, ...lati], chiusa: true, riempi: 'pieno', ...w.segnoStile }];
}

// ---------- cambiare stile a tante quote insieme ----------
// disQuoteDentro(blocco, fa) -> il blocco con fa(quota) -> campi applicato alle sue quote, o null se non cambia nulla
function disQuoteDentro(b, fa) {
  let cambiate = 0;
  const via = oggetti => oggetti.map(o => { const campi = disEQuota(o) && fa(o); if (!campi) return o; cambiate++; return Object.fromEntries(Object.entries({ ...o, ...campi }).filter(([, v]) => v !== undefined)); });
  const campi = { oggetti: via(b.oggetti), ...(b.dettagli ? { dettagli: Object.fromEntries(Object.entries(b.dettagli).map(([k, v]) => [k, via(v)])) } : {}) };
  return cambiate ? { campi, cambiate } : null;
}
// disQuoteCambia(ctx, fa) -> quante: fa(quota) -> i campi da cambiare, o null. Anche sui lucidi bloccati e dentro i blocchi: è lo stile che cambia, non la quota
function disQuoteCambia(ctx, fa) {
  let quante = 0;
  for (const o of ctx.doc.oggetti.filter(disEQuota)) { const campi = fa(o); if (campi) { ctx.t.op({ su: 'oggetti', fa: 'cambia', id: o.id, campi }); quante++; } }
  for (const [nome, b] of Object.entries(ctx.doc.blocchi)) { const x = disQuoteDentro(b, fa); if (x) { ctx.t.op({ su: 'blocchi', fa: 'cambia', id: nome, campi: x.campi }); quante += x.cambiate; } }
  return quante;
}
// disQuoteTutte(doc) -> le quote del disegno e dei suoi blocchi; disStiliConta(doc) -> Map nome -> quante lo mostrano
const disQuoteTutte = doc => [...doc.oggetti, ...Object.values(doc.blocchi || {}).flatMap(b => [...b.oggetti, ...Object.values(b.dettagli || {}).flat()])].filter(disEQuota);
function disStiliConta(doc) { const conto = new Map(); for (const o of disQuoteTutte(doc)) { const nome = disNomeStile(doc, o); conto.set(nome, (conto.get(nome) || 0) + 1); } return conto; }
const disScriviStili = (ctx, stiliQuota, stileQuota) => ctx.t.op({ su: 'doc', fa: 'cambia', campi: { stiliQuota: stiliQuota.length ? stiliQuota : undefined, stileQuota: stileQuota || undefined } });
// disStileUsato(ctx, nome): uno stile pronto entra nel disegno la prima volta che una quota lo porta
function disStileUsato(ctx, nome) { if (nome && disStilePronto(nome) && !disStileScritto(ctx.doc, nome)) disScriviStili(ctx, [...disStiliScritti(ctx.doc), DIS_PRONTI.find(s => s.nome === nome)], ctx.doc.stileQuota); }
// disPrendeObliquo(quota, stile) -> i campi perché una quota senza stile segua "Tratto obliquo": con un'altezza diversa da quella di partenza la tiene
const disPrendeObliquo = o => (!o.stile && o.altezzaCarta > 0 ? { stile: DIS_OBLIQUO, altezzaCarta: Math.abs(o.altezzaCarta - DIS_QUOTA_CARTA) < 1e-9 ? undefined : o.altezzaCarta } : null);

// ---------- da un disegno all'altro ----------
// disStiliScelti(doc, oggetti, blocchi) -> { stiliQuota } con gli stili che le loro quote portano, o {}
function disStiliScelti(doc, oggetti, blocchi = []) {
  const nomi = new Set(disQuoteTutte({ oggetti, blocchi: Object.fromEntries(blocchi.map((b, i) => [i, b])) }).map(o => o.stile)), stiliQuota = disStili(doc).filter(s => nomi.has(s.nome));
  return stiliQuota.length ? { stiliQuota } : {};
}
// disStiliUguali(a, b) -> true se dicono le stesse cose, nome a parte; disStileFirma(doc, nome) -> le stesse cose in un testo
const disStileDice = s => JSON.stringify(Object.entries(s).filter(([k, v]) => k !== 'nome' && v !== undefined).sort(([i], [j]) => (i < j ? -1 : 1)));
const disStiliUguali = (a, b) => disStileDice(a) === disStileDice(b), disStileFirma = (doc, nome) => { const s = disStileDi(doc, nome); return s ? disStileDice(s) : null; };
// disStiliAccogli({ doc, t }, stili) -> (oggetto => oggetto): gli stili portati entrano nel disegno. Uno uguale si riusa; uno con lo stesso nome ma
// diverso entra con un nome nuovo, e la funzione che torna lo scrive nelle quote. Il suo campo rinominati dice quali.
function disStiliAccogli(ctx, stili) {
  const miei = [...disStiliScritti(ctx.doc)], nomi = new Map(), prima = miei.length, rinominati = [];
  for (const s of disStiliScritti({ stiliQuota: stili })) {
    const suo = nome => miei.find(x => x.nome.toLowerCase() === nome.toLowerCase()) || DIS_PRONTI.find(x => x.nome.toLowerCase() === nome.toLowerCase());
    let nome = s.nome;
    for (let n = 2; suo(nome) && !disStiliUguali(suo(nome), s); n++) nome = s.nome + ' ' + n;
    if (suo(nome)) nome = suo(nome).nome;
    if (!miei.some(x => x.nome === nome)) miei.push({ ...s, nome });
    if (nome !== s.nome) rinominati.push(nome);
    nomi.set(s.nome, nome);
  }
  if (miei.length > prima) disScriviStili(ctx, miei, ctx.doc.stileQuota);
  return Object.assign(o => (disEQuota(o) && nomi.has(o.stile) && nomi.get(o.stile) !== o.stile ? { ...o, stile: nomi.get(o.stile) } : o), { rinominati });
}
// un blocco della libreria personale porta con sé gli stili delle sue quote, nel campo stiliQuota: entrando in un disegno li lascia al disegno
const disConBlocco = (doc, b) => ({ ...b, ...disStiliScelti(doc, [], [b]) });
function disDaBlocco(ctx, b) {
  if (!b.stiliQuota) return b;
  const { stiliQuota, ...resto } = b, vesti = disStiliAccogli(ctx, stiliQuota), nuovo = disQuoteDentro(resto, o => { const v = vesti(o); return v === o ? null : { stile: v.stile }; });
  return nuovo ? { ...resto, ...nuovo.campi } : resto;
}
