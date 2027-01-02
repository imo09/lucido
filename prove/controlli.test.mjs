// Prove dei CONTROLLI: le regole di progetto sugli ambienti tipo, su piante con difetti messi apposta e sulla casa d'esempio.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { nucleo, banchetto, semplice, RADICE } from './carica.mjs';

const m = nucleo(), leggi = f => fs.readFileSync(path.join(RADICE, f), 'utf8');
const tipi = [...m('LIB_AMBIENTI'), ...m('LIB_EDIFICI')].filter(v => /^ambiente/.test((v[8] || {}).famiglia || ''));

// stanza(largo, lungo, nome, { porta, finestra }) -> un locale con la porta in basso, misure interne
function stanza(largo, lungo, nome, { porta = { punto: [largo / 2 - 0.4, 0] }, alto } = {}) {
  const b = banchetto(), fai = (n, a) => { const r = b.esegui(n, a); assert.ok(r.ok, n + ': ' + r.errore); return r; };
  fai('muro', { punti: [[0, 0], [largo, 0], [largo, lungo], [0, lungo]], chiudi: true, spessore: 0.1, filo: 'sinistra' });
  if (porta) fai('porta', { larghezza: 0.8, altezza: 2.1, ...porta });
  if (alto) fai('piano', { zona: [[-1, -1], [largo + 1, lungo + 1]], altezza: alto });
  const metti = (blocco, x, y, angolo = 0) => fai('inserisci', { blocco, punto: [x, y], angolo });
  const prova = (o = {}) => { const r = fai('controlli', o); return semplice(r.esito); };
  const nomina = () => fai('etichettavani', { punto: [largo / 2, lungo / 2], nome });
  return { ...b, fai, metti, prova, nomina };
}
const righe = (r, regola) => r.esiti.filter(e => e.regola === regola);

test('banco: nessun ambiente tipo ha un errore, e gli avvisi sono quelli conosciuti', () => {
  assert.ok(tipi.length > 170, 'ambienti tipo: ' + tipi.length);
  const avvisi = [];
  for (const v of tipi) for (const e of m('ctlProvaStanza')(m('ctlAmbiente')(v[0]), { accessibile: /ACCESS/.test(v[0]) })) {
    assert.notEqual(e.esito, 'errore', v[0] + ': ' + e.testo);
    if (e.esito === 'avviso') avvisi.push(v[0] + ' ' + e.regola);
  }
  // esempi stretti del manuale stesso, o regole di due capitoli diversi: docs/moduli/controlli.md, D
  assert.deepEqual(avvisi.sort(), ['BAGNO-ACCESSIBILE-DOCCIA PORTE-12', 'BAGNO-ACCESSIBILE-VASCA PORTE-12', 'BAGNO-ACCESSIBILE-VASCA PORTE-13', 'CAMERA-SINGOLA-ACCESSIBILE PORTE-12', 'CUCINA-ISOLA CUCINA-01', 'CUCINA-L-TAVOLO PRANZO-05', 'SOGGIORNO-COMPATTO PRANZO-05', 'UFFICIO-AFFIANCATE UFFICIO-05']);
});

test('ogni regola di genere controllo è provata, oppure è nell\'elenco di quelle che non si misurano', () => {
  const tabella = leggi('docs/misure/regole.csv').trim().split('\n').slice(1), doc = leggi('docs/moduli/controlli.md').split('## C.')[1].split('\n## ')[0], usate = new Set(m('CTL_CONTROLLI').flatMap(c => [...(c.regole || [])]));
  const controllo = tabella.filter(r => /;controllo;/.test(r)).map(r => r.split(';')[0]), lasciate = [...doc.matchAll(/`([A-Z]+-\d+)`/g)].map(x => x[1]);
  assert.ok(controllo.length >= 60);
  for (const c of controllo) assert.ok(usate.has(c) !== lasciate.includes(c), c + ': o si prova, o si dichiara fuori');
  for (const c of usate) { assert.ok(m('ctlRegola')(c), c); assert.ok(m('ctlValori')(c).every(v => v > 0) && m('ctlValori')(c).length, 'valori di ' + c); }
  const sorgente = leggi('src/37-controlli-regole.js');   // una regola usata nel codice è anche dichiarata nel suo controllo, e al contrario
  for (const c of new Set([...sorgente.matchAll(/'([A-Z]+-\d+)'/g)].map(x => x[1]))) assert.ok(usate.has(c), c + ' non è dichiarata');
});

test('geometria: pezzi uno sull\'altro, pezzo nel muro, porta che non si apre', () => {
  const s = stanza(2.2, 2.4, 'Bagno', { porta: { punto: [0.7, 0], larghezza: 0.8 } });
  s.metti('WC', 0.5, 2.4, 180); s.metti('BIDET', 0.6, 2.4, 180); s.metti('LAVABO', 1.1, 0.5);
  const e = s.prova().esiti.filter(x => x.esito === 'errore');
  assert.ok(e.some(x => /Vaso con cassetta e Bidet stanno uno sull'altro per 0,\d\d m/.test(x.testo)), e.map(x => x.testo).join(' | '));
  assert.ok(e.some(x => x.regola === 'PORTE-17' && /^Porta bloccata/.test(x.testo) && x.serve === 0.55 && x.ids.length === 2), e.map(x => x.testo).join(' | '));
  const t = stanza(2.2, 2.4, 'Bagno'); t.metti('VASCA-170X70', 1.1, 2.6, 180);
  assert.ok(t.prova().esiti.some(x => x.esito === 'errore' && x.testo === 'Vasca entra nel muro per 0,20 m'), t.prova().esiti.map(x => x.testo).join(' | '));
});

test('un esito dice regola, fonte, dove, quanto c\'è e quanto manca', () => {
  const s = stanza(1.7, 1.3, 'Bagno', { porta: { punto: [0.5, 0] } });
  s.metti('WC', 1.3, 1.3, 180); s.nomina();
  const [e] = righe(s.prova(), 'BAGNO-09');
  assert.deepEqual([e.esito, e.stanza, e.misura], ['consiglio', 'Bagno', 0.4]); assert.equal(e.manca, Math.round((e.serve - 0.4) * 100) / 100);
  assert.match(e.fonte, /Neufert.*pag\. \d+/); assert.equal(e.ids.length, 1); assert.equal(e.punto.length, 2);
  const [v] = righe(s.prova(), 'BAGNO-14'); assert.equal(v.esito, 'avviso'); assert.ok(v.misura < 0.75 && v.serve === 0.75);
});

test('bagno, cucina, camera, corridoio: sotto misura si dice, a misura no', () => {
  const prova = (l, p, nome, pezzi, regola, o) => { const s = stanza(l, p, nome, o); for (const x of pezzi) s.metti(...x); s.nomina(); return righe(s.prova(), regola)[0]; };
  assert.equal(prova(3.2, 3.4, 'Camera', [['LETTO-MATRIMONIALE', 1.6, 3.4, 180]], 'STANZE-01').esito, 'consiglio');
  assert.equal(prova(3.6, 3.6, 'Camera', [['LETTO-MATRIMONIALE', 1.8, 3.6, 180]], 'STANZE-01'), undefined);
  assert.equal(prova(3.5, 3.1, 'Camera dei ragazzi', [['LETTO-SINGOLO', 0.45, 3.1, 180], ['LETTO-SINGOLO', 3.05, 3.1, 180]], 'STANZE-07'), undefined);
  assert.equal(prova(0.8, 4, 'Corridoio', [], 'CORRIDOI-01', { porta: { punto: [0.8, 2], larghezza: 0.7 } }).esito, 'avviso');
  assert.equal(prova(1.5, 4, 'Corridoio', [], 'CORRIDOI-01'), undefined);
  assert.equal(prova(2, 2, 'Cucina', [], 'CUCINA-12').misura, 4);
  assert.equal(prova(3, 3, 'Cucina', [], 'CUCINA-16', { alto: 2.3 }).esito, 'avviso');
  assert.equal(prova(3, 3, 'Cucina', [], 'CUCINA-16', { alto: 2.7 }), undefined);
  assert.equal(prova(0.9, 0.9, 'Ripostiglio', [], 'STANZE-06', { porta: { punto: [0.15, 0], larghezza: 0.6 } }).esito, 'consiglio');
});

test('scale: le misure della casa e quelle degli altri edifici', () => {
  const b = banchetto(); const r = b.esegui('scalagradini', { punto: [0, 0], larghezza: 0.7, alzate: 14, altezza: 2.94, pedata: 0.22 }); assert.ok(r.ok, r.errore);
  const casa = semplice(b.esegui('controlli', {}).esito).esiti.map(e => e.regola), altro = semplice(b.esegui('controlli', { casa: false }).esito).esiti.map(e => e.regola);
  for (const c of ['SCALE-01', 'SCALE-02', 'SCALE-03']) assert.ok(casa.includes(c), c + ' in ' + casa);
  for (const c of ['SCALE-04', 'SCALE-05', 'SCALE-06']) assert.ok(altro.includes(c) && !casa.includes(c), c + ' in ' + altro);
});

test('accessibilità: solo se la si chiede', () => {
  const s = stanza(1.4, 2, 'Bagno', { porta: { punto: [0.35, 0], larghezza: 0.7 } }); s.metti('WC', 0.45, 2, 180); s.nomina();
  assert.equal(s.prova().esiti.some(e => /^ACCESSIBILITA/.test(e.regola || '')), false);
  const c = new Set(s.prova({ accessibile: true }).esiti.map(e => e.regola));
  for (const r of ['ACCESSIBILITA-01', 'ACCESSIBILITA-05', 'ACCESSIBILITA-19']) assert.ok(c.has(r), r + ' in ' + [...c]);
  assert.ok(s.prova({ accessibile: true }).esiti.filter(e => /^ACCESSIBILITA/.test(e.regola || '')).every(e => e.daVerificare), 'finché non c\'è la norma lo dicono');
});

test('comando: sola lettura, un vano per nome, disegno senza locali, altezze presunte', () => {
  const s = stanza(1.7, 1.3, 'Bagno'); s.nomina();
  const prima = JSON.stringify(s.oggetti()), r = s.esegui('controlli', { vano: 'bagno' });
  assert.equal(JSON.stringify(s.oggetti()), prima); assert.equal(r.esito.controllate, 1); assert.match(r.messaggio, /^Controlli: .* in 1 locale/);
  assert.match(s.esegui('controlli', { vano: 'Cantina' }).errore, /Il vano Cantina non c'è\. Ci sono: Bagno/);
  assert.match(banchetto().esegui('controlli', {}).messaggio, /servono locali chiusi/);
  const p = stanza(3, 3, 'Cucina', { porta: { punto: [1.5, 0], altezza: undefined } }); p.nomina();
  assert.match(p.prova().avvisi.join(), /senza altezza/);
});

test('la casa d\'esempio non ha né errori né avvisi', () => {
  const b = banchetto(), p = m('elcControlla')(m('docNuovo')('Casa'), JSON.stringify(m('MDL_ESEMPIO'))); assert.ok(b);
  const r = semplice(m('ctlProva')(m('docControlla')(JSON.parse(JSON.stringify(p.doc)))));
  assert.deepEqual([r.controllate, r.conta.errore, r.conta.avviso], [6, 0, 0]);
});
