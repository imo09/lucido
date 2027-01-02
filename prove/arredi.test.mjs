// Prove degli ARREDI IN TRE DIMENSIONI: altezze, ingombro uguale alla pianta, poche linee, viste, IFC, lucido spento.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { nucleo, banchetto, semplice, RADICE } from './carica.mjs';

const m = nucleo(), ALTEZZE = m('ARR_ALTEZZE'), nomi = Object.keys(ALTEZZE), conForma = nomi.filter(n => m('arrFormaDi')(m('libBlocco')(n)));
const punti = parti => parti.flatMap(p => p.celle.flatMap(c => c.facce.flatMap(f => f.punti))), estremi = (P, i) => [Math.min(...P.map(p => p[i])), Math.max(...P.map(p => p[i]))];
const corpi = (nome, l) => m('arrDelBlocco')(m('libBlocco')(nome), l).map(p => ({ ...p, ruolo: 'arredo', famiglia: p.gruppo, id: 'a' }));
const numero = t => (t ? Number(t.replace(',', '.')) : 0);

test('le altezze sono quelle della tabella con le fonti, e tutte le voci di sanitari, cucina e arredi ci sono', () => {
  const righe = fs.readFileSync(path.join(RADICE, 'docs/misure/altezze.csv'), 'utf8').trim().split('\n').slice(1).map(r => r.match(/("([^"]|"")*"|[^;]*)(;|$)/g).map(c => c.replace(/;$/, '').replace(/^"|"$/g, '')));
  assert.equal(righe.length, nomi.length);
  for (const r of righe) { const a = ALTEZZE[r[0]]; assert.ok(a, r[0]); assert.deepEqual([a[0], a[1], a[2].split(' ')[0]], [numero(r[5]), numero(r[6]), r[8]], r[0]); }
  const voci = m('LIB_CATALOGO').filter(v => ['sanitari', 'cucina', 'arredi'].includes(v[2])).map(v => v[0]);
  assert.equal(voci.filter(v => !ALTEZZE[v]).join(), '');
  assert.equal(nomi.filter(n => !conForma.includes(n) && !/-FRONTE$/.test(n)).join(), '', 'senza forma restano solo le voci già disegnate di fronte');
});

test('ingombro: la forma sta dove sta il simbolo in pianta, e alta quanto dice la tabella, a ogni livello', () => {
  for (const nome of conForma) {
    const b = m('libBlocco')(nome), pieni = b.oggetti.filter(o => o.tipoLinea !== 'tratteggiata' && o.tipo !== 'testo'), segni = pieni.length ? pieni : b.oggetti;   // ciò che è tratteggiato è lo spazio intorno, o il pezzo aperto
    const q = segni.flatMap(o => m('TIPI')[o.tipo].primitive(o, { scala: 100, blocchi: {} })).map(x => m('primIngombro')(x)).reduce((a, c) => m('rqUnisci')(a, c));
    for (const l of [50, 100, 200]) {
      const P = punti(corpi(nome, l)), [x1, x2] = estremi(P, 0), [y1, y2] = estremi(P, 1), [z1, z2] = estremi(P, 2), [alta, quota] = ALTEZZE[nome];
      [[x1, q.x1], [x2, q.x2], [y1, q.y1], [y2, q.y2], [z1, quota], [z2, quota + alta]].forEach(([a, c], i) => assert.ok(Math.abs(a - c) < 0.012, nome + ' a 1:' + l + ', lato ' + i + ': ' + a + ' invece di ' + c));
    }
  }
});

test('solidi: celle chiuse e convesse, gruppi con nomi diversi', () => {
  for (const nome of conForma) for (const p of [m('arrDelBlocco')(m('libBlocco')(nome), 50)]) {
    assert.equal(new Set(p.map(x => x.gruppo)).size, p.length, nome + ': due parti con lo stesso nome');
    for (const x of p) { assert.ok(x.materia); for (const c of x.celle) {
      const P = c.facce.flatMap(f => f.punti), lati = new Map();
      for (const f of c.facce) { for (const q of P) assert.ok(m('v3Scalare')(f.n, m('v3Meno')(q, f.punti[0])) < 1e-5, nome + '/' + x.gruppo + ': cella non convessa');
        f.punti.forEach((a, i) => { const k = [a, f.punti[(i + 1) % f.punti.length]].map(q => q.map(v => v.toFixed(5)).join()).sort().join('|'); lati.set(k, (lati.get(k) || 0) + 1); }); }
      assert.ok([...lati.values()].every(n => n === 2), nome + '/' + x.gruppo + ': cella aperta');
    } }
  }
});

test('poche linee: un massimo per pezzo, e mai due linee a meno di 0,30 mm sulla carta', () => {
  const massimo = { 50: 46, 100: 42, 200: 26 }, perPosto = { 50: 8, 100: 7, 200: 3 };   // un tavolo con le sue sedie sono più pezzi
  for (const nome of conForma) for (const l of [50, 100, 200]) for (const verso of [[0, 1, 0], [0, -1, 0], [1, 0, 0]]) {
    const passo = 0.3 * l / 1000, L = m('vstSfoltisci')(m('vstVista')(corpi(nome, l), { verso }).linee, [], passo), sedie = corpi(nome, l).filter(c => /seduta/.test(c.gruppo)).length;
    const tante = L.filter(x => Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) > 0.06).length;   // i tratti corti sono quelli di un cerchio, che è una linea sola
    assert.ok(tante <= massimo[l] + sedie * perPosto[l], nome + ' a 1:' + l + ': ' + tante + ' linee');
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], u = [a.b[0] - a.a[0], a.b[1] - a.a[1]], n = Math.hypot(...u), w = [b.b[0] - b.a[0], b.b[1] - b.a[1]];
      if (Math.abs(u[0] * w[1] - u[1] * w[0]) > 1e-3 * n * Math.hypot(...w)) continue;
      const lungo = p => ((p[0] - a.a[0]) * u[0] + (p[1] - a.a[1]) * u[1]) / n, s = [lungo(b.a), lungo(b.b)].sort((x, y) => x - y), d = Math.abs(u[0] * (b.a[1] - a.a[1]) - u[1] * (b.a[0] - a.a[0])) / n;
      if (Math.min(s[1], n) - Math.max(s[0], 0) > 0.01) assert.ok(d > passo - 1e-4, nome + ' a 1:' + l + ': due linee a ' + (d / l * 1000).toFixed(2) + ' mm');
    }
  }
});

// una stanza di 4 x 3 m con un letto girato, un lavabo specchiato e un ambiente composto
function stanza() {
  const b = banchetto(), fai = (n, a) => { const r = b.esegui(n, a); assert.ok(r.ok, n + ': ' + r.errore); return r; };
  fai('muro', { punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiudi: true, spessore: 0.1, filo: 'sinistra' });
  fai('piano', { zona: [[-1, -1], [5, 4]], quota: 3, altezza: 2.7 });
  return { ...b, fai };
}
const scatola = (b, id) => m('vstScatola')(b.m('vstSolidi')(b.doc).corpi.filter(c => c.id === id)).map(p => [...p].map(x => Math.round(x * 100) / 100));

test('nel disegno: posto, angolo, specchio, scala e quota del piano; spostarlo cambia la vista, spegnere il lucido lo toglie', () => {
  const b = stanza(), r = b.fai('inserisci', { blocco: 'LETTO-SINGOLO', punto: [0, 1.5], angolo: -90 }), id = r.esito.id || b.oggetti().find(o => o.tipo === 'inserimento').id;
  assert.deepEqual(semplice(scatola(b, id)), [[0, 1.05, 3], [2, 1.95, 3.9]]);
  const k = b.fai('inserisci', { blocco: 'WC-ACCESSIBILE', punto: [3, 0], angolo: 0, specchio: true }), altro = b.oggetti().filter(o => o.tipo === 'inserimento')[1].id; assert.ok(k);
  const maniglione = b.m('vstSolidi')(b.doc).corpi.find(c => c.id === altro && /maniglione/.test(c.famiglia)), xs = maniglione.celle[0].facce.flatMap(f => f.punti.map(p => p[0]));
  assert.ok(Math.min(...xs) > 3.38, 'specchiato, il maniglione sta dall\'altra parte');
  for (const c of b.m('vstSolidi')(b.doc).corpi) for (const x of c.celle) { const P = x.facce.flatMap(f => f.punti); for (const f of x.facce) for (const q of P) assert.ok(m('v3Scalare')(f.n, m('v3Meno')(q, f.punti[0])) < 1e-5, 'facce verso fuori anche specchiate'); }
  b.fai('sezione', { da: [-0.5, 0.8], a: [4.5, 0.8], guarda: [2, 2] });
  const vista = () => JSON.stringify(b.m('oggettoPrimitive')(b.doc, b.doc.oggetti.find(o => o.tipo === 'vista'))), prima = vista();
  b.fai('sposta', { oggetti: [id], da: [0, 0], a: [0.5, 0] }); const dopo = vista(); assert.notEqual(dopo, prima);
  const lucido = b.doc.lucidi.find(l => l.id === b.oggetti().find(o => o.id === id).lucido).nome;
  b.fai('lucido', { azione: 'imposta', nome: lucido, visibile: false });
  assert.equal(b.m('vstSolidi')(b.doc).corpi.some(c => c.ruolo === 'arredo'), false); assert.notEqual(vista(), dopo);
});

test('un blocco fatto di altri blocchi porta le forme di ciò che ha dentro', () => {
  const b = stanza(); b.fai('inserisci', { blocco: 'BAGNO-DOCCIA', punto: [0, 0] });
  const materie = new Set(b.m('vstSolidi')(b.doc).corpi.filter(c => c.ruolo === 'arredo').map(c => c.materia));
  assert.ok(materie.has('ceramica') && materie.has('metallo'));
});

test('sezione: un arredo tagliato ha il contorno, senza fondo; gli spigoli pronti sono gli stessi cercati da capo', () => {
  const b = stanza(); b.fai('inserisci', { blocco: 'ARMADIO-2-ANTE', punto: [2, 3], angolo: 180 }); b.fai('sezione', { da: [-0.5, 2.7], a: [4.5, 2.7], guarda: [2, 2.9] });
  const s = b.m('vstSolidi')(b.doc), v = b.m('vstCalcola')(b.doc, b.doc.oggetti.find(o => o.tipo === 'vista'));
  assert.ok(v.anelli.some(a => a.ruolo === 'arredo') && v.tagliate.some(l => l.ruolo === 'arredo'));
  const fondi = b.m('oggettoPrimitive')(b.doc, b.doc.oggetti.find(o => o.tipo === 'vista')).filter(x => x.riempi === 'campitura'); assert.equal(fondi.length, v.anelli.filter(a => a.ruolo !== 'arredo').length);
  const chiave = e => [e.a, e.b].map(p => p.map(x => x.toFixed(3)).join()).sort().join('|'), pronti = s.corpi.filter(c => c.ruolo === 'arredo');
  assert.deepEqual(m('vstSpigoli')(pronti).map(chiave).sort(), m('vstSpigoli')(pronti.map(({ spigoli, ...c }) => c)).map(chiave).sort());
});

test('IFC e proprietà: ogni arredo con la sua classe e la sua altezza; una tipica lo dice', () => {
  const b = stanza(); for (const [k, x] of [['WC', 0.5], ['LAVATRICE', 1.3], ['TAVOLINO', 2.4], ['LETTO-SINGOLO', 3.4]]) b.fai('inserisci', { blocco: k, punto: [x, 0.5] });
  const t = b.m('vstIfc')(b.doc);
  for (const c of [/IFCSANITARYTERMINAL\(.*\.TOILETPAN\.\)/, /IFCELECTRICAPPLIANCE\(.*\.WASHINGMACHINE\.\)/, /IFCFURNITURE\(.*'Tavolino'.*\.TABLE\.\)/, /IFCFURNITURE\(.*\.BED\.\)/]) assert.match(t, c);
  assert.equal((t.match(/Misure presunte, da confermare/g) || []).length, 1, 'solo il tavolino ha un\'altezza senza fonte');
  const di = nome => semplice(b.m('TIPI').inserimento.misure(b.doc.oggetti.find(o => o.blocco === nome), b.doc));
  assert.deepEqual(di('WC'), [{ titolo: 'Altezza', valore: 0.79, unita: 'm' }]); assert.equal(di('TAVOLINO')[0].titolo, 'Altezza tipica');
});
