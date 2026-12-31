// TEXTURE PROPRIE, ELENCO E FILE: ciò che sta fra le texture pronte, quelle del dispositivo e il disegno. Motore, senza pagina: si prova con node.
// Le proprie stanno in una voce di localStorage tutta loro, con la storia di ognuna per unire due dispositivi (la stessa di 37-libreria-unione.js:
// il valore è { versione, blocchi: { NOME: definizione }, storia }). Il file per scambiarle:
//   { formato: 'lucido-texture', versione: 1, texture: [definizioni] }     oppure un file .pat, se le texture sono di soli tratti dritti

const TEX_CHIAVE = '{{NOME}}-texture', TEX_FORMATO = 'lucido-texture', TEX_VERSIONE = 1;
const TEX_PERSONALI = { voci: {}, fuori: [] };
// texBuone(elenco) -> { texture, scartate: [nomi] }: ognuna passa dal controllo delle definizioni di un disegno
function texBuone(elenco) {
  const texture = [], scartate = [];
  for (const d of elenco) { try { if (d && Object.hasOwn(TEX_PRONTE, d.nome)) throw new Error('nome'); texture.push(texControlla(d)); } catch (e) { scartate.push(d && typeof d.nome === 'string' ? d.nome : 'senza nome'); } }
  return { texture, scartate };
}
// texGrezze() -> il valore com'è scritto adesso, con quelle che questa versione non sa leggere; null se non c'è nulla. Lancia un errore se non si legge.
function texGrezze() {
  const dep = libDeposito(), testo = dep && dep.getItem(TEX_CHIAVE);
  if (!testo) return null;
  const d = JSON.parse(testo);
  if (!d || d.formato !== TEX_FORMATO || !Array.isArray(d.texture) || d.versione > TEX_VERSIONE) throw new Error('texture illeggibili');
  return { versione: LIB_VALORE, blocchi: Object.fromEntries(d.texture.filter(b => b && typeof b.nome === 'string').map(b => [b.nome, b])), storia: d.storia && typeof d.storia === 'object' ? d.storia : {} };
}
const texQui = () => { try { return texGrezze() || { blocchi: {}, storia: {} }; } catch (e) { return { blocchi: {}, storia: {} }; } };
function texAccogliVoci(blocchi) {
  const { texture, scartate } = texBuone(Object.values(blocchi));
  TEX_PERSONALI.voci = Object.fromEntries(texture.map(d => [d.nome, d])); TEX_PERSONALI.fuori = scartate;
}
function texPersonaliLeggi() { delete TEX_PERSONALI.guasto; try { const v = texGrezze(); texAccogliVoci(v ? v.blocchi : {}); return true; } catch (e) { texAccogliVoci({}); try { TEX_PERSONALI.guasto = libDeposito().getItem(TEX_CHIAVE); } catch (x) { /* il deposito è chiuso */ } return false; } }
// texGrezzeScrivi(valore): lo scrive e lo rilegge in memoria. Un testo che non si leggeva si mette da parte, non si perde.
function texGrezzeScrivi(valore) {
  const dep = libDeposito();
  if (dep && TEX_PERSONALI.guasto) dep.setItem(TEX_CHIAVE + '-da-parte', TEX_PERSONALI.guasto);
  if (dep) dep.setItem(TEX_CHIAVE, JSON.stringify({ formato: TEX_FORMATO, versione: TEX_VERSIONE, texture: Object.values(valore.blocchi), storia: valore.storia }));
  delete TEX_PERSONALI.guasto;
  texAccogliVoci(valore.blocchi);
  notizia('texture-cambiate');
}
// texPersonaliScrivi(texture) -> le mette al posto di quelle di prima; se non c'è spazio non cambia nulla
function texPersonaliScrivi(texture) {
  try { const qui = texQui(), fuori = Object.fromEntries(TEX_PERSONALI.fuori.filter(n => qui.blocchi[n]).map(n => [n, qui.blocchi[n]])); texGrezzeScrivi(libConStoria(qui, { ...fuori, ...texture })); }
  catch (e) { throw erroreUtente('Sul dispositivo non c\'è posto per le texture personali: esportale e togline qualcuna'); }
  notizia('sincronizza-voce', 'texture');
}
const texPropria = d => { const { origine, ...resto } = d, prima = TEX_PERSONALI.voci[d.nome]; return texControlla({ ...resto, origine: { libreria: 'personale', nome: d.nome, edizione: prima ? libEdizione(prima) + 1 : 1 } }); };
// texAggiornabile(definizione del disegno) -> quella di oggi, o null se è già l'ultima. Senza origine vale quella personale con lo stesso nome
function texAggiornabile(d) {
  const o = d.origine || { libreria: 'personale', nome: d.nome }, nuova = o.libreria === 'personale' ? TEX_PERSONALI.voci[o.nome] : texPronta(o.nome);
  return nuova && !texUguali(nuova, d) && (o.libreria === 'personale' || libEdizione(nuova) > libEdizione(d)) ? nuova : null;
}

// ---------- copia di sicurezza ----------
const texCopia = () => { let v = null; try { v = texGrezze(); } catch (e) { /* la porta com'è chi esporta */ } return v && Object.keys(v.blocchi).length ? v : undefined; };
const texCopiaGuasta = () => { try { texGrezze(); return []; } catch (e) { return [{ id: 'texture', testo: libDeposito().getItem(TEX_CHIAVE) }]; } };
const texQuante = v => (v ? conta(Object.keys(v.blocchi).length, 'texture personale', 'texture personali') : '');
const texCopiaUnita = valore => libUnisci(valore, texQui(), { ritorna: true });
function texCopiaNovita(valore) {
  if (!valore) return '';
  const qui = texQui().blocchi, poi = texCopiaUnita(valore).blocchi, nomi = Object.keys(poi), nuove = nomi.filter(n => !qui[n]).length, cambiate = nomi.filter(n => qui[n] && libContenuto(qui[n]) !== libContenuto(poi[n])).length;
  return [nuove && conta(nuove, 'texture personale nuova', 'texture personali nuove'), cambiate && conta(cambiate, 'texture personale aggiornata', 'texture personali aggiornate')].filter(Boolean).join(', ');
}
function texCopiaMetti(valore, sostituisci) {
  try { texGrezzeScrivi(sostituisci ? libConStoria(texQui(), valore.blocchi) : texCopiaUnita(valore)); } catch (e) { return false; }
  notizia('sincronizza-voce', 'texture');
  return true;
}
const texCopiaBuona = v => !!v && typeof v === 'object' && !!v.blocchi && typeof v.blocchi === 'object' && !Array.isArray(v.blocchi) && !(v.versione > LIB_VALORE);

// ---------- l'elenco ----------
// Una voce è tutto ciò che può riempire un'area, da qualunque parte venga: { chiave, genere, nome, titolo, categoria, misura, def, propria, nelDisegno }
//   genere 'texture'      una definizione: del disegno, propria o pronta
//   genere 'superficie'   quelle di LIB_SUPERFICI, che cambiano con la scala (misura: 'scala')
//   genere 'motivo'       linee, incrociato, pieno, e i motivi senza una superficie loro
const TEX_MOTIVI = { linee: 'Linee', incrociato: 'Linee incrociate', pieno: 'Pieno', mattoni: 'Mattoni', solchi: 'Solchi' };
function texVociPronte(doc) {
  const sue = (doc && doc.texture) || {}, nomi = new Set([...Object.keys(TEX_PRONTE), ...Object.keys(TEX_PERSONALI.voci), ...Object.keys(sue)]);
  return [
    ...Object.entries(TEX_MOTIVI).map(([nome, titolo]) => ({ chiave: 'motivo:' + nome, genere: 'motivo', nome, titolo, categoria: 'tratteggi', misura: 'vera' })),
    ...[...nomi].map(nome => { const propria = Object.hasOwn(TEX_PERSONALI.voci, nome), nelDisegno = Object.hasOwn(sue, nome), v = nelDisegno ? sue[nome] : propria ? TEX_PERSONALI.voci[nome] : TEX_PRONTE[nome]; return { chiave: 'texture:' + nome, genere: 'texture', nome, titolo: v.titolo, categoria: v.categoria, misura: v.misura, propria, nelDisegno }; }),
    ...Object.entries(LIB_SUPERFICI).map(([nome, s]) => ({ chiave: 'superficie:' + nome, genere: 'superficie', nome, titolo: s.titolo, categoria: 'esterni', misura: 'scala' }))];
}
const texDef = (doc, nome) => texDi(doc, nome) || (Object.hasOwn(TEX_PERSONALI.voci, nome) ? TEX_PERSONALI.voci[nome] : texPronta(nome));
// texTrova(doc, testo) -> la voce indicata da una chiave, da un nome o da un titolo; un errore a parole se non c'è o se ce n'è più d'una
function texTrova(doc, testo) {
  const voci = texVociPronte(doc), cerca = String(testo || '').trim(), chiave = libChiave(cerca);
  const prendi = v => v && { ...v, ...(v.genere === 'texture' ? { def: texDef(doc, v.nome) } : {}) };
  const esatta = voci.find(v => v.chiave === cerca) || voci.find(v => v.nome === texChiave(cerca) || (v.genere !== 'texture' && libChiave(v.nome) === chiave)) || voci.find(v => libChiave(v.titolo) === chiave);
  if (esatta) return prendi(esatta);
  const simili = chiave ? voci.filter(v => libChiave(v.titolo).includes(chiave) || v.nome.toUpperCase().includes(chiave)) : [];
  if (simili.length === 1) return prendi(simili[0]);
  throw erroreUtente(!simili.length ? 'Nessuna texture si chiama ' + (cerca || 'così') + '. L\'elenco lo dà TXP, oppure il menu delle texture' : 'Più di una texture somiglia a ' + cerca + ': ' + simili.slice(0, 6).map(v => v.nome).join(', '), 'argomento');
}
// texCampi(voce, modi, di) -> i campi di un tratteggio che la usa.   modi: { scala, angolo, misura, partenza, fondo };   di: il tratteggio che c'è già
function texCampi(voce, { scala, angolo, misura: come, partenza, fondo } = {}, di = {}) {
  const k = scala === undefined ? 1 : scala, dove = partenza || di.partenza, comuni = { texture: undefined, superficie: undefined, fattore: undefined, carta: undefined, specchiata: undefined, passoCarta: undefined, partenza: dove, fondo: fondo === undefined ? di.fondo : fondo === 'nessuno' ? undefined : fondo };
  if (voce.genere === 'texture') return { ...comuni, texture: voce.nome, motivo: 'linee', passo: 0.1, angolo: angolo === undefined ? 0 : angolo, fattore: k, carta: come === undefined ? voce.def.misura === 'carta' : come === 'carta', partenza: dove || [0, 0] };
  if (voce.genere === 'superficie') { const fase = LIB_SUPERFICI[voce.nome].fasi[0]; return { ...comuni, superficie: voce.nome, motivo: fase.motivo, passo: arrotonda((fase.passo || 100) * (fase.carta ? 0.1 : 1)), angolo: angolo === undefined ? 0 : angolo, ...(k === 1 ? {} : { fattore: k }) }; }
  return { ...comuni, motivo: voce.nome, passo: Math.max(1e-6, 0.1 * k), angolo: angolo === undefined ? (['linee', 'incrociato'].includes(voce.nome) ? 45 : 0) : angolo, ...(come === 'carta' && voce.nome !== 'pieno' ? { passoCarta: k } : {}) };
}
const texSenzaVuoti = campi => Object.fromEntries(Object.entries(campi).filter(([, v]) => v !== undefined));
// texModi(tratteggio) -> { voce, scala, angolo, misura, partenza, fondo }: come rifarlo con texCampi
function texModi(doc, o) {
  const chiave = o.texture ? 'texture:' + o.texture : o.superficie ? 'superficie:' + o.superficie : 'motivo:' + o.motivo, def = o.texture && texDi(doc, o.texture);
  return { chiave, scala: o.texture || o.superficie ? o.fattore || 1 : (o.passoCarta || o.passo * 10), angolo: o.angolo, misura: (def ? texCarta(def, o) : !!o.passoCarta) ? 'carta' : 'vera', partenza: o.partenza, fondo: o.fondo || 'nessuno' };
}
// texMetti(ctx, voce): la definizione entra nel disegno, se non c'è
function texMetti(ctx, voce) { if (voce.genere === 'texture' && !texDi(ctx.doc, voce.nome)) texScrivi(ctx, { ...(ctx.doc.texture || {}), [voce.nome]: copia(voce.def) }); }

// ---------- file ----------
const texFileScrivi = texture => JSON.stringify({ formato: TEX_FORMATO, versione: TEX_VERSIONE, texture });
// texFileLeggi(testo, nome) -> { texture, scartate }: un file di texture dell'app, oppure un .pat
function texFileLeggi(testo, nome = '') {
  if (/^\s*\{/.test(testo)) {
    let d;
    try { d = JSON.parse(testo); } catch (e) { throw erroreUtente('Il file delle texture non si legge'); }
    if (d.formato !== TEX_FORMATO || !Array.isArray(d.texture)) throw erroreUtente('Il file non contiene texture di {{NOME}}');
    if (d.versione > TEX_VERSIONE) throw erroreUtente('Il file è di una versione più nuova: aggiorna l\'app');
    return texBuone(d.texture);
  }
  return texPatLeggi(testo, nome);
}
// texPatLeggi(testo) -> { texture, scartate }. Un .pat è fatto di motivi: una riga *NOME, descrizione; poi una riga per famiglia:
//   angolo, x, y, delta-x, delta-y, tratto, -vuoto, ...     delta-x lungo la retta, delta-y di traverso; 0 è un punto; dopo ; un commento
// Le unità non sono scritte: le misure si prendono come millimetri sulla carta. Un motivo di AutoCAD in pollici è riconoscibile dai valori molto piccoli
// e si porta in millimetri.
function texPatLeggi(testo, nome = '') {
  const texture = [], scartate = [], visti = new Set();
  let ora = null;
  const chiudi = () => {
    if (!ora) return;
    try {
      if (ora.errore) throw new Error(ora.errore);
      if (!ora.righe.length) throw new Error('non ha righe');
      const def = texDaRighe(ora.nome, ora.descrizione, ora.righe);
      let n = def.nome; for (let i = 2; visti.has(n) || Object.hasOwn(TEX_PRONTE, n); i++) n = def.nome.slice(0, 36) + '-' + i;
      visti.add(n); texture.push({ ...def, nome: n });
    } catch (e) { scartate.push(ora.nome + ' (riga ' + ora.riga + ': ' + e.message.replace(/^texture [^:]*: /, '') + ')'); }
  };
  testo.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).forEach((grezza, i) => {
    const riga = grezza.replace(/;.*$/, '').trim();
    if (!riga) return;
    if (riga[0] === '*') { chiudi(); const [n, ...d] = riga.slice(1).split(','); ora = { nome: n.trim() || 'motivo', descrizione: d.join(',').trim(), righe: [], riga: i + 1 }; return; }
    if (!ora) throw erroreUtente('Non è un file .pat: alla riga ' + (i + 1) + ' manca il nome del motivo, che comincia con un asterisco');
    if (ora.errore) return;
    const v = riga.split(',').map(x => (x.trim() === '' ? NaN : Number(x)));
    if (v.length < 5 || !v.every(Number.isFinite)) { ora.errore = 'alla riga ' + (i + 1) + ' servono almeno cinque numeri separati da virgole'; return; }
    if (Math.abs(v[4]) < 1e-9) { ora.errore = 'alla riga ' + (i + 1) + ' le rette hanno distanza zero'; return; }
    const tratti = texTrattiPat(v.slice(5)), giro = matRuota(v[0]);
    if (!tratti) { ora.errore = 'alla riga ' + (i + 1) + ' i tratti non si ripetono'; return; }
    const base = pPolare([v[1], v[2]], tratti.inizio, v[0]);
    ora.righe.push([aNorma(v[0]), base[0], base[1], ...matPunto(giro, [v[3], v[4]]), tratti.tratti]);
  });
  chiudi();
  if (!texture.length && !scartate.length) throw erroreUtente('Nel file ' + (nome || '.pat') + ' non c\'è nessun motivo: una riga con un asterisco e il nome, poi una riga per ogni famiglia di rette');
  return { texture, scartate };
}
// i numeri dopo la quinta colonna, pieni positivi e vuoti negativi, come pieno, vuoto, pieno, vuoto...; inizio: di quanto spostare la partenza
function texTrattiPat(v) {
  if (!v.length) return { inizio: 0, tratti: [] };
  const giro = [];
  let inizio = 0;
  for (const t of v) { const pieno = t >= 0, u = giro[giro.length - 1]; if (u && u.pieno === pieno && !(pieno && (t === 0 || u.l === 0))) u.l += Math.abs(t); else { if (u && u.pieno === pieno) giro.push({ pieno: false, l: 0 }); giro.push({ pieno, l: Math.abs(t) }); } }
  if (!giro.some(t => t.pieno)) return null;
  if (!giro.some(t => !t.pieno)) return { inizio: 0, tratti: [] };
  if (!giro[0].pieno) { const primo = giro.shift(); inizio = primo.l; if (giro[giro.length - 1].pieno) giro.push(primo); else giro[giro.length - 1].l += primo.l; }
  if (giro[giro.length - 1].pieno) { const u = giro.pop(); giro[0].l += u.l; inizio -= u.l; }
  return { inizio, tratti: giro.map(t => t.l) };
}
// texDaRighe(nome, descrizione, righe, misura) -> la definizione di un motivo fatto solo di famiglie. Il modulo dichiarato è il passo più grande delle famiglie:
// serve all'anteprima e al nome, il disegno sta tutto nelle righe.
function texDaRighe(nome, descrizione, righe, misura = 'carta') {
  let k = 1;
  const passo = r => Math.abs(r[4] * Math.cos(disRad(r[0])) - r[3] * Math.sin(disRad(r[0]))), periodo = r => r[5].reduce((a, b) => a + b, 0), grande = Math.max(...righe.map(r => Math.max(passo(r), periodo(r))));
  if (misura === 'carta' && grande < 1.5) k = 25.4;   // in pollici
  const righeK = righe.map(([a, x, y, dx, dy, t]) => [a, x * k, y * k, dx * k, dy * k, t.map(v => v * k)]), lato = grande * k;
  return texControlla({ nome: texChiave(nome) || 'MOTIVO', titolo: descrizione && descrizione.length < 60 ? descrizione : nome, categoria: 'tratteggi', misura, largo: lato, alto: lato, sfalso: 0, righe: righeK });
}
const TEX_NUMERO = v => { const t = (Math.abs(v) < 5e-9 ? 0 : v).toFixed(8).replace(/0+$/, '').replace(/\.$/, ''); return t === '-0' ? '0' : t; };
// texPatScrivi(texture) -> { testo, saltate }: i motivi fatti di soli tratti dritti che si ripetono; gli altri restano fuori, con il loro nome.
// In un .pat ci sono solo numeri: quelli di una texture vera sono metri, di una sulla carta millimetri, e lo dice il commento.
function texPatScrivi(texture) {
  const saltate = [], righe = ['; motivi scritti da {{NOME}}. L\'unità di ogni motivo è scritta sopra il suo nome'];
  for (const d of texture) {
    const f = texFamiglie(d);
    if (f.sciolti.length) { saltate.push(d.titolo); continue; }
    righe.push('; ' + (d.misura === 'carta' ? 'millimetri sulla carta' : 'metri'), '*' + d.nome + ', ' + d.titolo.replace(/[\r\n;]/g, ' '));
    for (const r of f.rette) { const s = matPunto(matRuota(-r.angolo), r.salto); righe.push([r.angolo, r.base[0], r.base[1], s[0], s[1], ...r.tratti.map((t, i) => (i % 2 ? -t : t))].map(TEX_NUMERO).join(', ')); }
  }
  return { testo: righe.join('\r\n') + '\r\n', saltate };
}
