// Bozze dei blocchi Z, N, N2, Z2 e della verifica termica: ricava dal modello di oggi i dati veri che le bozze mostrano.
//   node docs/bozze/genera.mjs [cartella di uscita] [dati]
// Legge casa.json (una descrizione dell'edificio), la passa al motore e scrive bozze.html, montando pagina.html con:
//   computo   quantità per lavorazione, dagli strati delle tipologie e dalle misure del modello
//   piante    le piante di ogni piano divise per tema (architettonico, strutture, elettrico, idrico), come SVG
//   fasi      l'assonometria dell'edificio a ogni fase di costruzione, come SVG
//   immagini  quelle di img/, fatte da schermate.mjs con la vista 3D dell'app
// Non è codice dell'app: è la prova di che cosa si può già leggere dal modello, prima di scrivere i blocchi.
import fs from 'node:fs';
import path from 'node:path';
import { motore, RADICE } from '../../motore/carica.mjs';

const QUI = import.meta.dirname, USCITA = process.argv[2] || QUI;
const m = motore();
const descrizione = JSON.parse(fs.readFileSync(path.join(QUI, 'casa.json'), 'utf8'));

// ---------- dal testo al disegno, come fa `node motore/lucido.mjs edificio` ----------
const vuoto = m('docNuovo')(descrizione.nome);
vuoto.scala = descrizione.scalaDisegno || vuoto.scala;
const prova = m('elcControlla')(vuoto, JSON.stringify(descrizione));
if (prova.errori.length) { console.error(m('elcErrori')(prova.errori, prova.totale)); process.exit(1); }
const doc = m('docControlla')(JSON.parse(JSON.stringify(prova.doc)));
const quadro = m('mdlQuadro')(doc), piani = quadro.piani;
const tipologia = o => m('tplDi')(doc, o.tipologia);
const materiale = id => (m('LIB_MATERIALI')[id] || [id])[0];
const due = n => Math.round(n * 100) / 100;
const area = punti => Math.abs(punti.reduce((t, p, i) => { const q = punti[(i + 1) % punti.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const lungo = o => Math.hypot(o.a[0] - o.da[0], o.a[1] - o.da[1]);

// ---------- computo ----------
// Una riga: { codice, piano, descrizione, um, quantita, da } dove "da" dice come si è misurato.
const gruppi = [];
const gruppo = (titolo, nota) => { const g = { titolo, nota, righe: [] }; gruppi.push(g); return g; };
const perTipologia = (tipo, di) => {
  const mappa = new Map();
  for (const { piano, oggetti } of piani) for (const o of oggetti) if (o.tipo === tipo) {
    const t = tipologia(o);
    if (di && (!t || t.di !== di)) continue;
    const k = (t ? t.codice : 'senza tipologia') + '|' + piano.codice;
    if (!mappa.has(k)) mappa.set(k, { t, piano, oggetti: [] });
    mappa.get(k).oggetti.push(o);
  }
  return [...mappa.values()];
};
// muri: lunghezza sul filo disegnato per l'altezza del piano, meno le aperture con la loro altezza
for (const di of ['muro', 'tramezzo']) for (const { t, piano, oggetti } of perTipologia('muro', di)) {
  const aperture = piano && quadro.piani.find(x => x.piano === piano).oggetti.filter(a => (a.tipo === 'porta' || a.tipo === 'finestra') && oggetti.some(o => o.id === a.muro));
  const lorda = oggetti.reduce((s, o) => s + lungo(o) * m('mdlAlzato')(doc, o, piano).a, 0);
  const vuoti = aperture.reduce((s, a) => { const h = m('mdlAlzato')(doc, a, piano); return s + a.larghezza * (h.a - h.da); }, 0);
  const g = gruppo(`${t.codice} ${t.titolo}, ${piano.titolo.toLowerCase()}`, `${oggetti.length} tratti, ${due(oggetti.reduce((s, o) => s + lungo(o), 0)).toFixed(2).replace('.', ',')} m sul filo disegnato; superficie lorda ${due(lorda).toFixed(2).replace('.', ',')} m², aperture ${due(vuoti).toFixed(2).replace('.', ',')} m²`);
  t.strati.filter(s => s.spessore > 0).forEach((s, i) => {
    const spesso = s.spessore >= 0.08;
    g.righe.push({ codice: `${t.codice}.${piano.codice}.${i + 1}`, piano: piano.codice, descrizione: `${s.titolo || materiale(s.materiale)}, ${(s.spessore * 100).toFixed(2).replace('.', ',')} cm`, um: 'm²', quantita: due(lorda - vuoti), volume: spesso ? due((lorda - vuoti) * s.spessore) : null, materiale: s.materiale, fase: di === 'muro' ? (spesso && s.materiale !== 'EPS' ? 'murature' : s.materiale === 'EPS' ? 'cappotto' : 'intonaci') : (spesso ? 'tramezzi' : 'intonaci') });
  });
}
// solai: superficie del contorno meno i fori
for (const { t, piano, oggetti } of perTipologia('solaio')) {
  const netta = oggetti.reduce((s, o) => s + area(o.contorno) - (o.fori || []).reduce((f, x) => f + area(x.punti), 0), 0);
  const g = gruppo(`${t.codice} ${t.titolo}, ${piano.titolo.toLowerCase()}`, `superficie del contorno meno i fori: ${due(netta).toFixed(2).replace('.', ',')} m²`);
  t.strati.filter(s => s.spessore > 0).forEach((s, i) => g.righe.push({ codice: `${t.codice}.${piano.codice}.${i + 1}`, piano: piano.codice, descrizione: `${s.titolo || materiale(s.materiale)}, ${(s.spessore * 100).toFixed(2).replace('.', ',')} cm`, um: 'm²', quantita: due(netta), volume: null, materiale: s.materiale,
    fase: ['PIGNATTE', 'CLS-LEGGERO'].includes(s.materiale) ? 'solai' : s.materiale === 'INTONACO' ? 'intonaci' : s.materiale === 'PIASTRELLE' ? 'pavimenti' : 'massetti' }));
}
// tetto: le falde in pianta per il fattore della pendenza
{
  const g = gruppo('Copertura', null);
  for (const { piano, oggetti } of piani) for (const o of oggetti) if (o.tipo === 'tetto') {
    const f = m('mdlTetto')(o), k = Math.hypot(1, f.k || 0), inPianta = f.falde.reduce((s, x) => s + area(x.punti), 0);
    g.nota = `${f.falde.length} falde, pendenza ${o.pendenza} %, sporto ${o.sporto.toFixed(2).replace('.', ',')} m: ${due(inPianta).toFixed(2).replace('.', ',')} m² in pianta`;
    g.righe.push({ codice: 'TET.1', piano: piano.codice, descrizione: `Tetto a falde, pacchetto da ${(o.spessore * 100).toFixed(2).replace('.', ',')} cm, senza strati dichiarati`, um: 'm²', quantita: due(inPianta * k), volume: null, fase: 'copertura' });
  }
}
// struttura: pilastri e travi, sezione per lunghezza
{
  const g = gruppo('Struttura di calcestruzzo armato', 'misure di disegno, senza calcolo');
  for (const { piano, oggetti } of piani) {
    const pil = oggetti.filter(o => o.tipo === 'pilastro'), tra = oggetti.filter(o => o.tipo === 'trave');
    if (pil.length) g.righe.push({ codice: `PIL.${piano.codice}`, piano: piano.codice, descrizione: `Pilastri ${pil[0].larghezza * 100} x ${(pil[0].profondita || pil[0].larghezza) * 100} cm, n. ${pil.length}`, um: 'm³', quantita: due(pil.reduce((s, o) => s + o.larghezza * (o.profondita || o.larghezza) * m('mdlAlzato')(doc, o, piano).a, 0)), volume: null, fase: 'struttura-' + piano.codice });
    if (tra.length) g.righe.push({ codice: `TRA.${piano.codice}`, piano: piano.codice, descrizione: `Travi ${tra[0].larghezza * 100} x ${tra[0].altezza * 100} cm, ${due(tra.reduce((s, o) => s + lungo(o), 0)).toFixed(2).replace('.', ',')} m`, um: 'm³', quantita: due(tra.reduce((s, o) => s + lungo(o) * o.larghezza * o.altezza, 0)), volume: null, fase: 'struttura-' + piano.codice });
  }
}
// serramenti: pezzi uguali insieme
{
  const g = gruppo('Serramenti', 'contati dal disegno; le tipologie di porte e finestre danno codice e materiale quando ci sono'), mappa = new Map();
  for (const { piano, oggetti } of piani) for (const o of oggetti) if (o.tipo === 'porta' || o.tipo === 'finestra') {
    const h = m('mdlAlzato')(doc, o, piano), alto = due(h.a - h.da), nome = o.tipo === 'finestra' ? 'Finestra' : o.anta === 'nessuna' ? 'Vano senza serramento' : o.vetrata ? 'Portafinestra' : 'Porta';
    const k = [nome, o.anta || '', o.larghezza, alto].join('|');
    if (!mappa.has(k)) mappa.set(k, { nome, anta: o.anta, larghezza: o.larghezza, alto, n: 0 });
    mappa.get(k).n++;
  }
  [...mappa.values()].forEach((v, i) => g.righe.push({ codice: 'SER.' + (i + 1), piano: '', descrizione: `${v.nome}${v.anta && v.anta !== 'nessuna' && v.nome !== 'Finestra' ? ' ' + v.anta : ''}, ${v.larghezza.toFixed(2).replace('.', ',')} x ${v.alto.toFixed(2).replace('.', ',')} m`, um: 'n.', quantita: v.n, volume: null, fase: v.nome === 'Vano senza serramento' ? null : 'serramenti' }));
}
// scale
{
  const g = gruppo('Scale', null);
  for (const { piano, oggetti } of piani) for (const o of oggetti) if (o.tipo === 'scala') g.righe.push({ codice: 'SCA.' + piano.codice, piano: piano.codice, descrizione: `Scala a ${o.forma}, ${o.alzate} alzate, larga ${o.larghezza.toFixed(2).replace('.', ',')} m, pedata ${o.pedata.toFixed(2).replace('.', ',')} m`, um: 'n.', quantita: 1, volume: null, fase: 'solai' });
}
// apparecchi e punti degli impianti: i blocchi inseriti, con il titolo della libreria
const libreria = new Map(m('libElenco')(doc).map(v => [v.nome, v]));
{
  const nomi = { sanitari: 'Apparecchi sanitari', cucina: 'Cucina', elettrico: 'Impianto elettrico, punti', idrico: 'Impianto idrico e termico, apparecchi' };
  for (const [categoria, titolo] of Object.entries(nomi)) {
    const mappa = new Map();
    for (const o of doc.oggetti) if (o.tipo === 'inserimento' && (libreria.get(o.blocco) || {}).categoria === categoria) mappa.set(o.blocco, (mappa.get(o.blocco) || 0) + 1);
    if (!mappa.size) continue;
    const g = gruppo(titolo, 'blocchi della libreria contati nel disegno');
    [...mappa].forEach(([nome, n]) => g.righe.push({ codice: nome, piano: '', descrizione: libreria.get(nome).titolo, um: 'n.', quantita: n, volume: null, fase: categoria === 'elettrico' ? 'elettrico' : categoria === 'cucina' ? 'arredi' : 'idrico' }));
  }
}
// vani: la superficie netta, che oggi il disegno sa già
const vani = m('comandoEsegui')(m('lavoroNuovo')(doc), 'vani', {}).esito;
const superfici = vani.vani.map(v => ({ nome: v.nome, piano: (m('mdlPianoA')(doc, v.centro) || {}).codice || '', area: due(v.area), perimetro: due(v.perimetro) }));

// ---------- piante per tema ----------
const inchiostro = nome => (/^#/.test(nome) ? nome : `var(--ink-${nome || 'nero'})`);
const solo = (oggetti, zona, colori) => m('espSvg')({ ...doc, oggetti }, { zona, colori }).svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>[^<]*<\/title>/, '');
const TEMI = {
  architettonico: { titolo: 'Architettonico', base: o => !['vista', 'sezione', 'trave'].includes(o.tipo) && !['elettrico', 'idrico'].includes((libreria.get(o.blocco) || {}).categoria), sopra: () => false },
  strutture: { titolo: 'Strutture', base: o => ['muro', 'porta', 'finestra', 'scala'].includes(o.tipo), sopra: o => ['pilastro', 'trave'].includes(o.tipo) },
  elettrico: { titolo: 'Impianto elettrico', base: o => ['muro', 'porta', 'finestra', 'scala', 'pilastro'].includes(o.tipo), sopra: o => (libreria.get(o.blocco) || {}).categoria === 'elettrico' },
  idrico: { titolo: 'Impianto idrico e termico', base: o => ['muro', 'porta', 'finestra', 'scala', 'pilastro'].includes(o.tipo), sopra: o => ['sanitari', 'cucina', 'idrico'].includes((libreria.get(o.blocco) || {}).categoria) }
};
const piante = piani.map(({ piano, oggetti }) => {
  const [x1, y1, x2, y2] = piano.zona, zona = { x1: x1 + 0.6, y1: y1 + 0.9, x2: x2 - 0.6, y2: y2 - 0.6 };
  const temi = {};
  for (const [nome, t] of Object.entries(TEMI)) temi[nome] = { titolo: t.titolo, base: solo(oggetti.filter(t.base), zona, nome === 'architettonico' ? inchiostro : () => 'var(--tenue)'), sopra: solo(oggetti.filter(t.sopra), zona, nome === 'strutture' ? () => 'var(--ink-rosso)' : inchiostro) };
  return { codice: piano.codice, titolo: piano.titolo, origine: piano.origine, zona, largo: due(zona.x2 - zona.x1), alto: due(zona.y2 - zona.y1), temi,
    punti: oggetti.filter(o => o.tipo === 'inserimento').map(o => ({ blocco: o.blocco, categoria: (libreria.get(o.blocco) || {}).categoria, pos: o.pos.map(due) })),
    pilastri: oggetti.filter(o => o.tipo === 'pilastro').map(o => o.pos.map(due)) };
});

// ---------- fasi: l'assonometria con ciò che c'è a ogni passo ----------
const FASI = [
  ['solaio-PT', 'Solaio a terra', (o, p) => o.tipo === 'solaio' && p === 'PT'],
  ['struttura-PT', 'Pilastri e travi del piano terra', (o, p) => ['pilastro', 'trave'].includes(o.tipo) && p === 'PT'],
  ['murature-PT', 'Murature del piano terra', (o, p, t) => p === 'PT' && ((o.tipo === 'muro' && t && t.di === 'muro') || o.tipo === 'porta' || o.tipo === 'finestra')],
  ['solaio-P1', 'Solaio del piano primo e scala', (o, p) => (o.tipo === 'solaio' && p === 'P1') || o.tipo === 'scala'],
  ['struttura-P1', 'Pilastri e travi del piano primo', (o, p) => ['pilastro', 'trave'].includes(o.tipo) && p === 'P1'],
  ['murature-P1', 'Murature del piano primo', (o, p, t) => p === 'P1' && ((o.tipo === 'muro' && t && t.di === 'muro') || o.tipo === 'porta' || o.tipo === 'finestra')],
  ['copertura', 'Copertura', o => o.tipo === 'tetto'],
  ['tramezzi', 'Tramezzi', (o, p, t) => o.tipo === 'muro' && t && t.di === 'tramezzo']
];
const asso = doc.oggetti.find(o => o.tipo === 'vista' && o.genere === 'assonometria');
const ingombro = m('oggettoIngombro')(doc, asso), zonaAsso = { x1: ingombro.x1 - 0.5, y1: ingombro.y1 - 0.2, x2: ingombro.x2 + 0.5, y2: ingombro.y2 + 0.5 };
const spenti = doc.lucidi.map(l => ({ ...l, visibile: l.id === asso.lucido }));
const dentro = new Set(), fasi = [];
for (const [id, titolo, prende] of FASI) {
  for (const { piano, oggetti } of piani) for (const o of oggetti) {
    const suo = o.muro ? doc.oggetti.find(x => x.id === o.muro) : o;
    if (prende(o, piano.codice, tipologia(suo))) dentro.add(o.id);
  }
  const parziale = { ...doc, lucidi: spenti, oggetti: [...doc.oggetti.filter(o => dentro.has(o.id)), { ...asso, titolo: ' ' }] };
  fasi.push({ id, titolo, oggetti: dentro.size, svg: m('espSvg')(parziale, { zona: zonaAsso, colori: inchiostro }).svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>[^<]*<\/title>/, '') });
}

// ---------- uscita ----------
const dati = { nome: doc.nome, scala: doc.scala, piani: piani.map(x => ({ codice: x.piano.codice, titolo: x.piano.titolo, quota: due(x.piano.quota), altezza: x.piano.altezza })),
  tipologie: m('tplTutte')(doc).map(t => ({ codice: t.codice, di: t.di, titolo: t.titolo, strati: (t.strati || []).map(s => ({ materiale: s.materiale, titolo: s.titolo || materiale(s.materiale), spessore: s.spessore })), fonte: t.fonte })),
  computo: gruppi.filter(g => g.righe.length), superfici, totaleNetto: due(vani.totale), piante, fasi, zonaFasi: { largo: due(zonaAsso.x2 - zonaAsso.x1), alto: due(zonaAsso.y2 - zonaAsso.y1) } };
console.log(`${dati.computo.length} gruppi, ${dati.computo.reduce((s, g) => s + g.righe.length, 0)} righe di computo, ${piante.length} piani, ${fasi.length} fasi`);
for (const g of dati.computo) { console.log('\n' + g.titolo + (g.nota ? ' (' + g.nota + ')' : '')); for (const r of g.righe) console.log('  ' + r.codice.padEnd(14) + String(r.quantita.toFixed(2)).padStart(8) + ' ' + r.um.padEnd(3) + ' ' + r.descrizione); }

if (process.argv[3] === 'dati') fs.writeFileSync(path.join(USCITA, 'dati.json'), JSON.stringify(dati));   // per chi vuole i dati a parte, come foglio.py

// ---------- la pagina delle bozze: modello, dati, immagini e caratteri in un file solo ----------
const modello = path.join(QUI, 'pagina.html');
if (fs.existsSync(modello)) {
  const stile = fs.readFileSync(path.join(RADICE, 'src/10-stile.css'), 'utf8'), temi = stile.slice(stile.indexOf(':root {'), stile.indexOf('/* ---------- base'));
  const carattere = (nome, peso, file) => `@font-face { font-family: "${nome}"; font-weight: ${peso}; font-display: swap; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(RADICE, 'font', file)).toString('base64')}) format("woff2"); }`;
  const figura = nome => 'data:image/png;base64,' + fs.readFileSync(path.join(QUI, 'img', nome)).toString('base64');
  const mappe = JSON.parse(fs.readFileSync(path.join(QUI, 'img', 'mappe.json'), 'utf8'));
  const immagini = { oggi: figura('mappa-oggi.png'), render: figura('mappa-render.png'), distanze: figura('mappa-distanze.png'), oggetti: figura('mappa-oggetti.png'), ...mappe };
  const pagina = fs.readFileSync(modello, 'utf8')
    .replace('/*CARATTERI*/', () => [carattere('Space Grotesk', 400, 'SpaceGrotesk-400.woff2'), carattere('Space Grotesk', 600, 'SpaceGrotesk-600.woff2'), carattere('Space Mono', 400, 'SpaceMono-400.woff2')].join('\n'))
    .replace('/*TEMI*/', () => temi)
    .replace('/*DATI*/null', () => JSON.stringify(dati).replaceAll('</', '<\\/'))
    .replace('/*IMMAGINI*/null', () => JSON.stringify(immagini));
  fs.writeFileSync(path.join(USCITA, 'bozze.html'), pagina);
  console.log('\nbozze.html: ' + Math.round(pagina.length / 1024) + ' KB');
}
