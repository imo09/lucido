// LIBRERIA PERSONALE SU PIÙ DISPOSITIVI: la forma scritta, la storia di ogni blocco e l'unione di due librerie. Senza pagina: si prova con node.
// Il valore, uguale nel deposito, nella copia di sicurezza e su Dropbox (voci/libreria.json):
//   { versione: 1, blocchi: { NOME: blocco }, storia: { NOME: { viste: [versioni superate], ultima: 3, quando: ms, tolto: true } } }
// Una versione è "edizione-impronta del contenuto". La storia dice quali versioni sono già state superate o tolte: così, senza guardare gli orologi,
// si distingue chi è rimasto indietro (prende il nuovo) da chi ha cambiato per conto suo (e allora restano tutti e due).

const LIB_VALORE = 1, LIB_STORIA = 40, LIB_GIORNI = 90;   // versioni ricordate per blocco; giorni in cui si ricorda un'eliminazione, come per i disegni
function libImpronta(testo) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < testo.length; i++) { const c = testo.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const libContenuto = ({ origine, categoria, libreria, ...b }) => sincTesto(b);
const libEdizione = b => (b && b.origine && b.origine.edizione) || 1;
const libVersione = b => libEdizione(b) + '-' + libImpronta(libContenuto(b));
const libConEdizione = (b, edizione) => ({ ...b, origine: { ...b.origine, libreria: 'personale', nome: b.nome, edizione } });
const libServono = b => { try { return libDentro(b); } catch (e) { return []; } };   // un blocco che qui non si legge si conserva com'è
const libViste = (...elenchi) => [...new Set(elenchi.flat())].slice(-LIB_STORIA);

// ---------- nel deposito ----------
// libGrezza() -> il valore com'è scritto adesso, anche da un'altra scheda, con i blocchi che questa versione non sa leggere; null se non c'è mai stato nulla.
// Lancia un errore se il testo non si legge: chi chiama non ci scrive sopra.
function libGrezza() {
  const dep = libDeposito(), testo = dep && dep.getItem(LIB_CHIAVE);
  if (!testo) return null;
  const d = JSON.parse(testo);
  if (!d || d.formato !== LIB_FORMATO || !Array.isArray(d.blocchi) || d.versione > LIB_VERSIONE) throw new Error('libreria illeggibile');
  return { versione: LIB_VALORE, blocchi: Object.fromEntries(d.blocchi.filter(b => b && typeof b.nome === 'string').map(b => [b.nome, b])), storia: d.storia && typeof d.storia === 'object' ? d.storia : {} };
}
// libGrezzaScrivi(valore): lo scrive e lo rilegge in memoria. Lancia l'errore del deposito, e allora non è cambiato nulla.
function libGrezzaScrivi(valore) {
  const dep = libDeposito();
  if (dep) dep.setItem(LIB_CHIAVE, JSON.stringify({ formato: LIB_FORMATO, versione: LIB_VERSIONE, blocchi: Object.values(valore.blocchi), storia: valore.storia }));
  delete LIB_PERSONALI.guasto;
  libPersonaliAccogli(Object.values(valore.blocchi));
  notizia('libreria-cambiata');
}
// libConStoria(vecchio, blocchi) -> il valore in cui i blocchi sono questi: ciò che cambia supera la versione di prima, ciò che manca è tolto
function libConStoria(vecchio, blocchi, adesso = Date.now()) {
  const v = vecchio || { blocchi: {}, storia: {} }, fuori = { versione: LIB_VALORE, blocchi: {}, storia: libPotata(v.storia, adesso) };
  for (const n of new Set([...Object.keys(v.blocchi), ...Object.keys(blocchi)])) {
    const prima = v.blocchi[n], dopo = blocchi[n], s = fuori.storia[n] || { viste: [], ultima: prima ? libEdizione(prima) : 0 };
    if (prima && dopo && libVersione(prima) === libVersione(dopo)) { fuori.blocchi[n] = prima; continue; }
    const viste = libViste(s.viste, prima ? libVersione(prima) : []);
    if (dopo) { const edizione = Math.max(libEdizione(dopo), s.ultima + 1); fuori.blocchi[n] = libConEdizione(dopo, edizione); fuori.storia[n] = { viste, ultima: edizione, quando: adesso }; }
    else fuori.storia[n] = { viste, ultima: s.ultima, quando: adesso, tolto: true };
  }
  return fuori;
}
const libPotata = (storia, adesso) => Object.fromEntries(Object.entries(storia || {}).filter(([, s]) => s && Array.isArray(s.viste) && !(s.tolto && adesso - (s.quando || 0) > LIB_GIORNI * 86400000)).map(([n, s]) => [n, { ...s, ultima: s.ultima || 1 }]));

// ---------- due librerie ----------
// libUnisci(mio, altro) -> la libreria con tutto. Blocco per blocco: chi è rimasto indietro prende il nuovo; se è cambiato da tutte e due le parti
// tiene il nome quello di altro, e il mio resta con la data nel nome; tolto da una parte, sparisce solo se dall'altra non è cambiato.
// ritorna: true (copia di sicurezza): le eliminazioni non contano, ciò che c'è da una parte sola torna.
function libUnisci(mio, altro, { ritorna = false, adesso = Date.now() } = {}) {
  const A = { b: mio.blocchi, s: libPotata(mio.storia, adesso) }, B = { b: altro.blocchi, s: libPotata(altro.storia, adesso) };
  const blocchi = {}, storia = {}, miei = new Set(), copie = {};
  for (const n of new Set([...Object.keys(B.b), ...Object.keys(A.b), ...Object.keys(B.s), ...Object.keys(A.s)])) {
    const a = A.b[n], b = B.b[n], sa = A.s[n] || { viste: [] }, sb = B.s[n] || { viste: [] };
    const va = a && libVersione(a), vb = b && libVersione(b), s = storia[n] = { viste: libViste(sa.viste, sb.viste), ultima: Math.max(sa.ultima || 0, sb.ultima || 0, a ? libEdizione(a) : 0, b ? libEdizione(b) : 0), quando: Math.max(sa.quando || 0, sb.quando || 0) };
    const prendi = (x, perso) => { blocchi[n] = x; if (x === a && x !== b) miei.add(n); if (perso) s.viste = libViste(s.viste, perso); };
    if (a && b) {
      const vecchioA = sb.viste.includes(va), vecchioB = sa.viste.includes(vb);
      if (va === vb) prendi(b);
      else if (libContenuto(a) === libContenuto(b)) prendi(libEdizione(a) > libEdizione(b) ? a : b, libEdizione(a) > libEdizione(b) ? vb : va);
      else if (vecchioA !== vecchioB) prendi(vecchioA ? b : a);
      else { prendi(b, va); copie[n] = a; }
    } else if (a || b) {
      const v = va || vb, tolto = a ? sb : sa;
      if (!ritorna && tolto.tolto && tolto.viste.includes(v)) s.tolto = true; else prendi(a || b);
    } else if (sa.tolto || sb.tolto) s.tolto = true;
  }
  // le copie: nome con la data, e quelli fra i miei che le contengono continuano a contenere loro
  const nomi = {};
  for (const n of Object.keys(copie)) {
    const base = sincNomeCopia(n, (A.s[n] && A.s[n].quando) || adesso), uguale = x => blocchi[x] && libContenuto({ ...blocchi[x], nome: n }) === libContenuto(copie[n]);
    let nome = base;
    for (let i = 2; Object.values(nomi).includes(nome) || ((blocchi[nome] || copie[nome]) && !uguale(nome)); i++) nome = base + ' ' + i;
    nomi[n] = nome;
  }
  const punta = b => { const giro = o => (Array.isArray(o) ? o.map(x => x && x.tipo === 'inserimento' && nomi[x.blocco] ? { ...x, blocco: nomi[x.blocco] } : x) : o); return { ...b, oggetti: giro(b.oggetti), ...(b.dettagli ? { dettagli: Object.fromEntries(Object.entries(b.dettagli).map(([k, v]) => [k, giro(v)])) } : {}) }; };
  const avanza = (n, b) => { const s = storia[n], v = blocchi[n] && libVersione(blocchi[n]); s.viste = libViste(s.viste, v || []); blocchi[n] = libConEdizione(b, ++s.ultima); delete s.tolto; s.quando = adesso; };
  for (const n of miei) if (libServono(blocchi[n]).some(x => nomi[x])) avanza(n, punta(blocchi[n]));
  for (const [n, nome] of Object.entries(nomi)) if (!blocchi[nome]) {
    const { origine, ...b } = punta(copie[n]);
    blocchi[nome] = libConEdizione({ ...b, nome, ...(b.titolo ? { titolo: b.titolo + nome.slice(n.length) } : {}) }, 1);
    storia[nome] = { viste: [], ultima: 1, quando: (A.s[n] && A.s[n].quando) || adesso };
  }
  // un blocco tolto da una parte ma che serve a uno che resta, resta
  for (let ancora = true; ancora;) {
    ancora = false;
    for (const n of new Set(Object.values(blocchi).flatMap(libServono))) if (!blocchi[n] && (A.b[n] || B.b[n])) { avanza(n, A.b[n] || B.b[n]); ancora = true; }
  }
  for (const n of Object.keys(blocchi)) if (storia[n].viste.includes(libVersione(blocchi[n]))) avanza(n, blocchi[n]);   // tornato dopo essere stato tolto: è una versione nuova
  return { versione: LIB_VALORE, blocchi, storia };
}

// ---------- copia di sicurezza ----------
// libCopia() -> ciò che la copia di sicurezza porta con sé, o undefined se non ci sono blocchi personali
function libCopia() { let v = null; try { v = libGrezza(); } catch (e) { /* la porta com'è chi esporta */ } return v && Object.keys(v.blocchi).length ? v : undefined; }
const libCopiaGuasta = () => { try { libGrezza(); return []; } catch (e) { return [{ id: 'libreria', testo: libDeposito().getItem(LIB_CHIAVE) }]; } };
const libQui = () => { try { return libGrezza() || { blocchi: {}, storia: {} }; } catch (e) { return { blocchi: {}, storia: {} }; } };
const libQuanti = v => (v ? conta(Object.keys(v.blocchi).length, 'blocco personale', 'blocchi personali') : '');
// libCopiaUnita(valore del file) -> la libreria di qui con quella del file; a cambi da tutte e due le parti il nome resta a quella di qui
const libCopiaUnita = valore => libUnisci(valore, libQui(), { ritorna: true });
// libCopiaNovita(valore) -> che cosa porterebbe unirla, a parole: "1 blocco personale nuovo, 2 aggiornati"
function libCopiaNovita(valore) {
  if (!valore) return '';
  const qui = libQui().blocchi, poi = libCopiaUnita(valore).blocchi, nomi = Object.keys(poi), nuovi = nomi.filter(n => !qui[n]).length, cambiati = nomi.filter(n => qui[n] && libContenuto(qui[n]) !== libContenuto(poi[n])).length;
  return [nuovi && conta(nuovi, 'blocco personale nuovo', 'blocchi personali nuovi'), cambiati && conta(cambiati, 'blocco personale aggiornato', 'blocchi personali aggiornati')].filter(Boolean).join(', ');
}
// libCopiaMetti(valore, sostituisci) -> true se è stata scritta. Sostituisci: restano solo i blocchi del valore, e gli altri risultano tolti anche altrove.
function libCopiaMetti(valore, sostituisci) {
  try { libGuastaDaParte(); libGrezzaScrivi(sostituisci ? libConStoria(libQui(), valore.blocchi) : libCopiaUnita(valore)); } catch (e) { return false; }
  notizia('sincronizza-voce', 'libreria');
  return true;
}
