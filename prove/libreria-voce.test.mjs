// Prove della LIBRERIA PERSONALE CHE VIAGGIA, senza browser: due e tre dispositivi contro un Dropbox finto, e la copia di sicurezza.
// Quello che conta è che nessun blocco vada perso e che uno tolto non ritorni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, magazzinoFinto, depositoFinto, semplice } from './carica.mjs';
import { dropboxFinto, CHIAVE_PROVA } from './sincronizza-banco.mjs';

const APP = 'https://lucido.esempio.it/';
const uguale = (a, b, detto) => assert.deepEqual(semplice(a), b, detto);
async function dispositivo(finto) {
  const locale = depositoFinto(), pagina = { href: APP }, u = () => new URL(pagina.href);
  const location = { get origin() { return u().origin; }, get pathname() { return u().pathname; }, get search() { return u().search; }, get hash() { return u().hash; } };
  const m = nucleo({ localStorage: locale, fetch: (...a) => finto.fetch(...a), crypto, TextEncoder, TextDecoder, Blob, URL, URLSearchParams, Response, AbortSignal, btoa, location, history: { state: null, replaceState(s, _, x) { pagina.href = new URL(x, pagina.href).href; } }, setTimeout, clearTimeout });
  m('magazzinoUsa')(magazzinoFinto()); m('SINC_CHIAVE = "' + CHIAVE_PROVA + '"'); m('(fn => { sincAttendi = fn; })')(async () => {});
  const d = { m, locale };
  if (finto) { let dove; await m('sincCollega')(x => { dove = x; }); pagina.href = finto.permetti(dove); m('sincContoNuovo')((await m('sincCompleta')(m('sincRitorno')())).conto); }
  d.giro = async () => semplice(await m('sincGiro')());
  d.suoi = () => m('LIB_PERSONALI').blocchi;
  d.leggi = () => m('libPersonaliLeggi')();
  // un blocco: un cerchio grande quanto detto, con dentro i blocchi nominati
  d.salva = (nome, raggio, dentro = []) => { d.leggi(); const suoi = d.suoi(); m('libPersonaliScrivi')({ ...suoi, [nome]: m('libPersonaleDa')({ nome, base: [0, 0], oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio }, ...dentro.map(blocco => ({ tipo: 'inserimento', blocco, pos: [0, 0] }))] }) }); };
  d.togli = nome => { d.leggi(); const { [nome]: via, ...resto } = d.suoi(); m('libPersonaliScrivi')(resto); };
  d.raggi = () => { d.leggi(); return Object.fromEntries(Object.values(d.suoi()).map(b => [b.nome.replace(/copia del .*\)/, 'copia)'), b.oggetti[0].raggio]).sort()); };
  return d;
}
const insieme = async (...d) => { for (let i = 0; i < 2; i++) for (const x of d) { const e = await x.giro(); assert.deepEqual([e.problemi, e.ancora], [[], false]); } };

test('va e viene: un blocco nuovo arriva, uno cambiato supera quello di prima, uno tolto sparisce anche altrove e può tornare', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  await insieme(a, b);
  assert.deepEqual(finto.nomi('voci'), [], 'senza blocchi personali non viaggia nulla');
  a.salva('PORTONE', 1); b.salva('CASSA', 2); await insieme(a, b);
  uguale([a.raggi(), b.raggi()], [{ CASSA: 2, PORTONE: 1 }, { CASSA: 2, PORTONE: 1 }], 'due librerie nate per conto loro si sommano');
  a.salva('PORTONE', 3); b.salva('SCALEO', 4); await insieme(a, b);
  uguale([a.raggi(), b.raggi()], [{ CASSA: 2, PORTONE: 3, SCALEO: 4 }, { CASSA: 2, PORTONE: 3, SCALEO: 4 }], 'cambi su blocchi diversi: nessuna copia');
  a.togli('CASSA'); b.salva('LAMPADA', 5); await insieme(a, b);
  uguale([a.raggi(), b.raggi()], [{ LAMPADA: 5, PORTONE: 3, SCALEO: 4 }, { LAMPADA: 5, PORTONE: 3, SCALEO: 4 }], 'tolto da una parte e non toccato dall\'altra');
  b.salva('CASSA', 2); a.salva('SCALEO', 6); await insieme(b, a);
  uguale([a.raggi(), b.raggi()], [{ CASSA: 2, LAMPADA: 5, PORTONE: 3, SCALEO: 6 }, { CASSA: 2, LAMPADA: 5, PORTONE: 3, SCALEO: 6 }], 'rifatto uguale dopo averlo tolto: resta');
  for (const n of Object.keys(a.raggi())) a.togli(n);
  await insieme(a, b);
  uguale([a.raggi(), b.raggi()], [{}, {}], 'lo svuotamento si propaga');
  finto.partite.length = 0; await insieme(a, b);
  assert.equal(finto.partite.filter(p => /upload|download/.test(p.rotta)).length, 0, 'fermi, non si scambia nulla');
});

test('lo stesso blocco cambiato su due dispositivi: restano tutti e due, e un terzo rimasto indietro si allinea', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), c = await dispositivo(finto);
  a.salva('BAGNO', 1); await insieme(a, b, c);
  a.salva('BAGNO', 2); a.salva('BAGNO', 3); b.salva('BAGNO', 9);
  await insieme(a, b);
  uguale([a.raggi(), b.raggi()], [{ BAGNO: 3, 'BAGNO (copia)': 9 }, { BAGNO: 3, 'BAGNO (copia)': 9 }], 'il primo arrivato tiene il nome');
  c.salva('TAVOLO', 5); await insieme(c, a, b);
  uguale([a.raggi(), b.raggi(), c.raggi()], Array(3).fill({ BAGNO: 3, 'BAGNO (copia)': 9, TAVOLO: 5 }), 'chi aveva la versione di partenza prende il nuovo, senza altre copie');
  // cambiato da una parte e tolto dall'altra: resta; uguale da tutte e due: nessuna copia
  a.togli('BAGNO'); b.salva('BAGNO', 4); a.salva('NUOVO', 7); b.salva('NUOVO', 7); await insieme(a, b, c);
  uguale([a.raggi(), c.raggi()], Array(2).fill({ BAGNO: 4, 'BAGNO (copia)': 9, NUOVO: 7, TAVOLO: 5 }));
  assert.match(Object.keys(a.suoi()).find(n => /copia/.test(n)), /^BAGNO \(copia del \d\d-\d\d-\d{4} \d\d\.\d\d\)$/);
});

test('blocchi dentro altri blocchi: la copia porta con sé i suoi, e uno che serve non sparisce', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), dentro = (d, n) => d.suoi()[n].oggetti[1].blocco;
  a.salva('PEZZO', 1); a.salva('TUTTO', 1, ['PEZZO']); await insieme(a, b);
  a.salva('PEZZO', 2); b.salva('PEZZO', 3); b.salva('TUTTO', 3, ['PEZZO']); await insieme(a, b);
  const copia = Object.keys(a.suoi()).find(n => /copia/.test(n));
  uguale([a.raggi(), dentro(a, 'TUTTO') === copia, dentro(b, 'TUTTO') === copia], [{ PEZZO: 2, 'PEZZO (copia)': 3, TUTTO: 3 }, true, true]);
  a.togli('TUTTO'); a.togli(copia); b.salva('TUTTO', 8, [copia]); await insieme(a, b);
  uguale([a.raggi(), b.raggi()], Array(2).fill({ PEZZO: 2, 'PEZZO (copia)': 3, TUTTO: 8 }), 'tolto da una parte, ma l\'altra lo usa ancora');
});

test('ciò che non si legge non si sovrascrive, né qui né su Dropbox, e un blocco che questa versione non sa usare non si perde', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), CHIAVE = '{{NOME}}-libreria';
  a.salva('BAGNO', 1); await insieme(a, b);
  const buono = a.locale.getItem(CHIAVE);
  a.locale.setItem(CHIAVE, 'rotto'); b.salva('BAGNO', 2); await b.giro();
  uguale([(await a.giro()).problemi.map(p => [p.nome, p.tipo]), a.locale.getItem(CHIAVE)], [[['Libreria personale', 'illeggibile']], 'rotto']);
  a.locale.setItem(CHIAVE, buono); await a.giro(); uguale(a.raggi(), { BAGNO: 2 });
  // un blocco di domani: qui non si usa, ma resta scritto anche salvandone un altro, e viaggia
  const d = JSON.parse(a.locale.getItem(CHIAVE)); d.blocchi.push({ nome: 'STRANO', oggetti: 'altra forma' }); a.locale.setItem(CHIAVE, JSON.stringify(d));
  a.salva('SCALEO', 3); await insieme(a, b);
  uguale([a.raggi(), JSON.parse(b.locale.getItem(CHIAVE)).blocchi.map(x => x.nome).sort()], [{ BAGNO: 2, SCALEO: 3 }, ['BAGNO', 'SCALEO', 'STRANO']]);
  // una libreria scritta da un'app più nuova si lascia com'è
  const f = [...finto.file.values()].find(x => /voci/.test(x.percorso)), j = JSON.parse(f.dati); j.valore.versione = 9; finto.metti(f.percorso, j);
  a.salva('SCALEO', 4);
  uguale([(await a.giro()).problemi.map(p => p.tipo), finto.json(f.percorso).valore.versione, a.raggi().SCALEO], [['piuNuovo'], 9, 4]);
  // dispositivo pieno: si dice, e quello che c'era resta
  j.valore.versione = 1; j.valore.blocchi = {}; finto.metti(f.percorso, j); b.locale.pieno = true;
  await b.giro().catch(() => {}); b.locale.pieno = false;
  uguale(b.raggi(), { BAGNO: 2, SCALEO: 3 });
});

test('una libreria di prima, senza storia, si unisce senza perdere nulla', () => {
  const m = nucleo({ localStorage: depositoFinto({ '{{NOME}}-libreria': JSON.stringify({ formato: 'lucido-libreria', versione: 1, blocchi: [{ nome: 'BAGNO', base: [0, 0], oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio: 1 }], origine: { libreria: 'personale', nome: 'BAGNO', edizione: 2 } }] }) }) });
  const qui = m('libGrezza')(), altro = { versione: 1, blocchi: { BAGNO: { ...semplice(qui.blocchi.BAGNO), oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio: 5 }] } }, storia: {} };
  const u = m('libUnisci')(qui, altro);
  uguale(Object.values(u.blocchi).map(b => b.oggetti[0].raggio), [5, 1]);
  uguale(Object.keys(m('libUnisci')(qui, qui).blocchi), ['BAGNO']);
});

test('copia di sicurezza: porta i blocchi personali; Unisci li aggiunge e fa tornare quelli tolti, Sostituisci lascia solo i suoi, le copie di prima si aprono', async () => {
  const a = await dispositivo(null), { m } = a, prefs = m('datiNuovi')(), testo = lib => m('pacchetto')(prefs, [], [], undefined, lib);
  assert.equal(m('libCopia')(), undefined);
  assert.equal('libreria' in JSON.parse(testo(m('libCopia')())), false);
  a.salva('BAGNO', 1); a.salva('SCALEO', 2);
  const copia = m('apriPacchetto')(testo(m('libCopia')())).libreria;
  assert.equal(m('libCopiaNovita')(copia), '');
  a.togli('SCALEO'); a.salva('BAGNO', 3); a.salva('LUCE', 4);
  assert.equal(m('libCopiaNovita')(copia), '1 blocco personale nuovo');
  assert.equal(m('libCopiaMetti')(copia, false), true);
  uguale(a.raggi(), { BAGNO: 3, LUCE: 4, SCALEO: 2 }, 'quello cambiato dopo la copia resta il mio, quello tolto torna');
  assert.equal(m('libCopiaMetti')(copia, true), true);
  uguale(a.raggi(), { BAGNO: 1, SCALEO: 2 });
  assert.equal(m('apriPacchetto')(testo()).libreria, undefined);
  assert.throws(() => m('apriPacchetto')(testo({ versione: 2, blocchi: {} })), /più nuova/);
  // Sostituisci si propaga: chi aveva LUCE la toglie, anche se era avanti
  const finto = dropboxFinto(), b = await dispositivo(finto), c = await dispositivo(finto);
  b.salva('BAGNO', 9); b.salva('LUCE', 4); await insieme(b, c);
  b.m('libCopiaMetti')(copia, true); await insieme(b, c);
  uguale([b.raggi(), c.raggi()], Array(2).fill({ BAGNO: 1, SCALEO: 2 }));
});
