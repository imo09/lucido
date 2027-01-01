// Prove delle VISTE senza browser: solidi chiusi e volumi, spigoli, linee nascoste, sezioni, comandi, viste che seguono il modello, IFC, descrizione.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { banchetto, semplice } from './carica.mjs';

const vicino = (a, b, detto = '', quanto = 1e-6) => assert.ok(Math.abs(a - b) < quanto, `${detto} ${a} invece di ${b}`);
function cantiere() { const b = banchetto({ TextDecoder, TextEncoder }); return { ...b, fai: (n, a) => { const e = b.esegui(n, a); assert.equal(e.ok, true, n + ': ' + e.errore); return e; } }; }
// una casa di 8 x 6 m, muri di 30 cm, una finestra a sud e un tetto piano di 20 cm
function casetta({ finestra = true, tetto = {} } = {}) {
  const b = cantiere();
  b.fai('muro', { punti: [[0, 0], [8, 0], [8, 6], [0, 6]], chiudi: true, spessore: 0.3, filo: 'destra' });
  if (finestra) b.fai('finestra', { punto: [3, 0], larghezza: 1.2, altezza: 1.4, davanzale: 0.9 });
  if (tetto) b.fai('tetto', { punto: [4, 3], spessore: 0.2, ...tetto });
  return b;
}
const solidi = b => b.m('vstSolidi')(b.doc), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const volume = celle => celle.reduce((t, c) => t + c.facce.reduce((s, f) => { for (let i = 1; i + 1 < f.punti.length; i++) s += dot(f.punti[0], croce(f.punti[i], f.punti[i + 1])) / 6; return s; }, 0), 0);
const di = (b, ruolo) => solidi(b).corpi.filter(c => c.ruolo === ruolo).flatMap(c => c.celle);
// ogni cella è chiusa: ogni lato di una faccia è il lato, girato, di un'altra
function chiusa(c) {
  const k = p => p.map(x => Math.round(x * 1e5)).join(), lati = new Map();
  for (const f of c.facce) f.punti.forEach((p, i) => { const q = f.punti[(i + 1) % f.punti.length], s = k(p) + '>' + k(q); assert.ok(!lati.has(s), 'lato doppio'); lati.set(s, 1); });
  for (const s of lati.keys()) assert.ok(lati.has(s.split('>').reverse().join('>')), 'lato aperto ' + s);
}
const esempio = m => m('elcControlla')(m('docNuovo')('Prova'), JSON.stringify(m('MDL_ESEMPIO')));

test('solidi: celle chiuse, volumi di muri, solai con foro, tetti e pilastri', () => {
  const b = casetta();
  const pieno = (8 * 6 - 7.4 * 5.4) * 2.7;
  vicino(volume(di(b, 'muro')), pieno - 1.2 * 1.4 * 0.3, 'muri'); vicino(volume(di(b, 'tetto')), 8 * 6 * 0.2, 'tetto');
  b.fai('solaio', { punto: [4, 3], spessore: 0.25 }); const s = b.doc.oggetti.find(o => o.tipo === 'solaio');
  b.fai('solaio', { azione: 'foro', solaio: s.id, punti: [[1, 1], [3, 1], [3, 2], [2, 2], [2, 4], [1, 4]] });   // un foro a L
  vicino(volume(di(b, 'solaio')), (48 - 4) * 0.25, 'solaio con foro');
  b.fai('pilastro', { punto: [4, 3], larghezza: 0.3, profondita: 0.4 }); vicino(volume(di(b, 'pilastro')), 0.12 * 2.7, 'pilastro');
  for (const c of solidi(b).corpi) c.celle.forEach(chiusa);
  // un tetto a falde taglia i muri: nessun punto dei muri sta sopra l'intradosso
  const f = casetta({ tetto: { forma: 'falde', pendenza: 40, timpani: 'corti', sporto: 0.5 } });
  solidi(f).corpi.forEach(c => c.celle.forEach(chiusa));
  const alto = Math.max(...di(f, 'muro').flatMap(c => c.facce.flatMap(x => x.punti.map(p => p[2])))); vicino(alto, 2.7 + 3 * 0.4, 'il timpano arriva al colmo');
  vicino(volume(di(f, 'tetto')), 9 * 7 * 0.2 * Math.hypot(1, 0.4), 'tetto a falde');
});

test('solidi: un edificio intero con scala; muri e pilastri curvi; una misura impossibile non ferma il resto', () => {
  const b = cantiere(), e = esempio(b.m), s = b.m('vstSolidi')(e.doc);
  assert.equal(e.errori.length, 0);
  for (const c of s.corpi) c.celle.forEach(chiusa);
  assert.deepEqual([...new Set(s.corpi.map(c => c.ruolo))].sort(), ['anta', 'muro', 'scala', 'solaio', 'telaio', 'tetto', 'vetro']);
  const q = b.m('vstScatola')(s.corpi); [-0.5, -0.5, -0.3].forEach((x, i) => vicino(q[0][i], x)); vicino(q[1][0], 10.5);
  // tutte le forme di scala e una rampa danno solidi chiusi, dal pavimento al piano d'arrivo
  for (const forma of semplice(b.m('SCA_FORME'))) {
    const c = cantiere(); c.fai('scalagradini', { punto: [0, 0], forma, altezza: 3, larghezza: 1, pozzo: forma === 'chiocciola' ? 0.3 : 0.2 });
    const celle = di(c, 'scala'); assert.ok(celle.length > 10, forma); celle.forEach(chiusa);
    const z = celle.flatMap(x => x.facce.flatMap(f => f.punti.map(p => p[2]))); assert.ok(Math.min(...z) >= -1e-6 && Math.max(...z) < 3 && Math.max(...z) > 2.7, forma);
  }
  const r = cantiere(); r.fai('rampa', { punto: [0, 0], lunghezza: 10, pendenza: 8, larghezza: 1.2 }); vicino(volume(di(r, 'scala')), 10 * 0.8 / 2 * 1.2, 'rampa');
  const t = cantiere(); t.fai('pilastro', { punto: [0, 0], forma: 'circolare', larghezza: 0.4 });
  const sp = t.m('vstSpigoli')(solidi(t).corpi); assert.equal(sp.filter(x => x.liscio).length, 24); assert.equal(sp.filter(x => !x.liscio).length, 48);
  const v = t.m('vstVista')(solidi(t).corpi, { verso: [0, 1, 0] }); assert.equal(v.linee.filter(l => Math.abs(l.a[0] - l.b[0]) < 1e-6).length, 2, 'un cilindro di fronte ha due profili, non ventiquattro');
});

test('spigoli: fra due pezzi dello stesso muro, fra muro e solaio a filo e fra muri che si incontrano non c\'è linea', () => {
  const b = casetta({ finestra: false }), cubo = b.m('vstSpigoli')(solidi(b).corpi.filter(c => c.ruolo === 'muro')).filter(s => !s.liscio);
  const lungo = cubo.reduce((t, s) => t + Math.hypot(...s.a.map((x, i) => x - s.b[i])), 0);
  vicino(lungo, 2 * (28 + 25.6) + 8 * 2.7, 'scatola aperta: due giri in basso e in alto, e otto spigoli in piedi', 1e-2);   // ogni spigolo si ferma un decimo di millimetro prima dell'altro
  b.fai('solaio', { punto: [4, 3] });
  const p = b.m('vstVista')(solidi(b).corpi.filter(c => c.ruolo !== 'tetto'), { verso: [0, 1, 0] });
  assert.equal(p.linee.length, 4, 'la facciata di muro e solaio è un rettangolo solo');
});

test('prospetto: ciò che sta dietro non si vede, e la finestra sì; la terra copre ciò che sta sotto', () => {
  const b = casetta(), V = b.m('vstCalcola'), sud = V(b.doc, { genere: 'prospetto', direzione: 90 }), nord = V(b.doc, { genere: 'prospetto', direzione: 270 });
  const dentro = v => v.linee.filter(l => [l.a, l.b].every(p => p[1] > 0.5 && p[1] < 2.6 && Math.abs(Math.abs(p[0]) - 4) < 3.5));
  assert.ok(dentro(sud).length >= 4); assert.equal(dentro(nord).length, 0, 'da nord la finestra a sud non c\'è');
  const e = semplice(sud.rq); [[e.x1, 0], [e.x2, 8], [e.y1, 0], [e.y2, 2.9]].forEach(([a, z]) => vicino(a, z, '', 2e-3));
  vicino(nord.rq.x1, -8, 'da nord si vede specchiato', 2e-3);
  b.fai('solaio', { punto: [4, 3] }); vicino(V(b.doc, { genere: 'prospetto', direzione: 90 }).rq.y1, 0, 'il solaio interrato non si vede', 2e-3);
  vicino(V(b.doc, { genere: 'prospetto', direzione: 90, terra: -0.5 }).rq.y1, -0.3, '', 2e-3);
  // i muri fuori dal taglio, dietro: la somma delle linee visibili non supera quella di tutti gli spigoli
  const asso = V(b.doc, { genere: 'assonometria', direzione: 45, alzata: 30 }); assert.ok(asso.linee.length > 10);
});

test('sezione: il tagliato è un contorno solo, con l\'area giusta; un taglio sul filo di un muro non lo prende', () => {
  const b = casetta(); b.fai('solaio', { punto: [4, 3], spessore: 0.25 });
  const s = b.fai('sezione', { da: [3.1, -1], a: [3.1, 7], guarda: [0, 3] }); assert.match(s.messaggio, /^Sezione A-A\. Il disegno non ha piani/);
  const v = b.doc.oggetti.find(o => o.tipo === 'vista'), c = b.m('vstCalcola')(b.doc, v), pieni = c.anelli.filter(a => ['muro', 'solaio', 'tetto'].includes(a.ruolo));
  assert.equal(pieni.length, 1, 'muri, solaio e tetto tagliati fanno un pieno solo, senza linee in mezzo');
  vicino(b.m('mdlArea')(pieni[0].punti), 0.3 * 2.7 * 2 - 1.4 * 0.3 + 6 * 0.25 + 6 * 0.2, 'area tagliata', 1e-3);
  assert.ok(Math.abs(c.rq.x1 - 0) < 2e-3 && Math.abs(c.rq.x2 - 6) < 2e-3, 'guardando a ovest la destra è il nord');
  const filo = (x, guarda) => { b.fai('sezione', { da: [x, -1], a: [x, 7], guarda }); return b.m('vstCalcola')(b.doc, b.doc.oggetti.findLast(o => o.tipo === 'vista')).anelli.reduce((t, a) => t + b.m('mdlArea')(a.punti) - a.isole.reduce((x, i) => x + b.m('mdlArea')(i.punti), 0), 0); };
  vicino(filo(0.3, [5, 3]), 0.3 * 2.7 * 2 + 6 * 0.45, 'sulla faccia interna del muro ovest, guardando dentro, si tagliano solo i due muri lunghi', 1e-3);
  assert.match(b.esegui('sezione', { da: [1, 1], a: [1, 1] }).errore, /coincidono/); assert.match(b.esegui('sezione', { da: [1, 1], a: [2, 1], nome: 'a' }).errore, /c'è già/);
});

test('le viste sono oggetti: seguono il modello, si mettono in fila fuori dalle piante, passano per annulla, tavole, DXF e legende', () => {
  const b = casetta(), { m } = b; b.fai('vista', {});
  const viste = () => b.doc.oggetti.filter(o => o.tipo === 'vista'); assert.deepEqual(semplice(viste().map(o => m('vstTitolo')(b.doc, o))), ['Prospetto ovest', 'Prospetto sud', 'Prospetto est', 'Prospetto nord']);
  const rq = viste().map(o => semplice(m('oggettoIngombro')(b.doc, o))); rq.forEach((r, i) => { assert.ok(r.y2 < 0, 'sotto la pianta'); if (i) assert.ok(r.x1 > rq[i - 1].x2, 'una accanto all\'altra'); });
  const sud = viste()[1], quante = () => m('oggettoPrimitive')(b.doc, sud).length, prima = quante();
  b.fai('finestra', { punto: [6, 0], larghezza: 1, altezza: 1.4, davanzale: 0.9 }); assert.ok(quante() > prima, 'una finestra nuova compare nel prospetto'); b.lavoro.registro.annulla(); assert.equal(quante(), prima);
  const quote = m('oggettoPrimitive')(b.doc, sud).filter(p => p.p === 'testo').map(p => p.testo); assert.deepEqual(semplice(quote), ['±0,00', '+2,90', 'Prospetto sud']);
  assert.match(m('dxfScrivi')(b.doc).testo, /Prospetto sud/); b.fai('legenda', { punto: [20, 0] });
  assert.equal(solidi(b).corpi.some(c => viste().some(o => o.id === c.id)), false, 'una vista non è un pezzo dell\'edificio');
  // una linea di sezione tolta lascia una vista che lo dice; una spostata cambia la sezione
  b.fai('sezione', { da: [4, -1], a: [4, 7] }); const linea = b.doc.oggetti.find(o => o.tipo === 'sezione'), sez = viste().at(-1), P = () => JSON.stringify(m('oggettoPrimitive')(b.doc, sez)), p0 = P();
  b.fai('sposta', { oggetti: [linea.id], da: [0, 0], a: [-0.5, 0] }); assert.notEqual(P(), p0);
  b.fai('cancella', { oggetti: [linea.id] }); assert.match(P(), /non taglia nessun piano/);
  assert.match(cantiere().esegui('vista', {}).errore, /non c'è ancora un edificio/); assert.match(b.esegui('vista', { quale: 'sopra' }).errore, /Vale prospetti, sud/);
});

test('IFC: identificativi fermi, riferimenti tutti risolti, piani, aperture e vani al loro posto', () => {
  const b = cantiere(), e = esempio(b.m), senza = t => t.replace(/FILE_NAME.*\n/, ''), a = b.m('vstIfc')(e.doc);
  assert.equal(senza(a), senza(b.m('vstIfc')(e.doc)), 'rifarlo non cambia nulla');
  const righe = new Map([...a.matchAll(/^#(\d+)=(\w+)\((.*)\);$/gm)].map(r => [r[1], [r[2], r[3]]])), conta = t => [...righe.values()].filter(r => r[0] === t).length;
  for (const [n, [tipo, v]] of righe) for (const r of v.replace(/'(?:[^']|'')*'/g, '').matchAll(/#(\d+)/g)) assert.ok(righe.has(r[1]) && Number(r[1]) < Number(n), tipo + ' cita #' + r[1]);
  const id = [...righe.values()].map(r => /^'([0-9A-Za-z_$]{22})',/.exec(r[1])).filter(Boolean).map(r => r[1]); assert.equal(new Set(id).size, id.length); assert.ok(id.every(x => /^[0-3]/.test(x)));
  assert.deepEqual(['IFCBUILDINGSTOREY', 'IFCWALL', 'IFCDOOR', 'IFCWINDOW', 'IFCOPENINGELEMENT', 'IFCRELVOIDSELEMENT', 'IFCRELFILLSELEMENT', 'IFCSPACE', 'IFCSLAB', 'IFCROOF', 'IFCSTAIR'].map(conta), [2, 12, 4, 3, 8, 8, 7, 6, 2, 1, 1]);
  assert.match(a, /IFCQUANTITYAREA\('NetFloorArea',\$,\$,40\.88,\$\)/); assert.equal(b.m('ifcTesto')("Città d'acqua"), "'Citt\\X2\\00E0\\X0\\ d''acqua'");
  const c = casetta({ finestra: false }); c.fai('finestra', { punto: [3, 0] }); assert.match(c.m('vstIfc')(c.doc), /'Misure presunte, da confermare',\$,IFCLABEL\('davanzale, altezza'\)/);
  assert.throws(() => c.m('vstIfc')(c.m('docNuovo')('Vuoto')), /non c'è ancora un edificio/);
});

test('descrizione e terminale: viste e sezioni dalla descrizione, IFC fra i formati', () => {
  const b = cantiere(), casa = semplice(b.m('MDL_ESEMPIO')), prova = d => semplice(b.m('elcControlla')(b.doc, JSON.stringify(d)).errori).map(e => e.dove + ': ' + e.testo);
  const { doc } = esempio(b.m); assert.deepEqual([doc.oggetti.filter(o => o.tipo === 'vista').length, doc.oggetti.filter(o => o.tipo === 'sezione').length], [5, 1]);
  assert.match(prova({ ...casa, viste: ['sopra'] })[0], /^viste 1: "sopra" non si conosce/); assert.match(prova({ ...casa, sezioni: [{ da: [0, 0] }] })[0], /^sezioni 1: servono i punti/); assert.match(prova({ ...casa, sezioni: [{ da: [0, 0], a: [1, 1], lato: 3 }] })[0], /"lato" non si conosce/);
  const dove = fs.mkdtempSync(path.join(os.tmpdir(), 'lucido-viste-')), file = path.join(dove, 'casa.json'); fs.writeFileSync(file, JSON.stringify(casa));
  const r = spawnSync(process.execPath, [path.join(import.meta.dirname, '..', 'motore', 'lucido.mjs'), 'edificio', file, '--cartella', dove, '--formati', 'ifc,png'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(fs.readFileSync(path.join(dove, 'Casa di prova.ifc'), 'utf8'), /^ISO-10303-21;/); fs.rmSync(dove, { recursive: true });
});
