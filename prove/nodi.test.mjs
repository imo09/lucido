// Nodi che seguono gli strati: inserire con le tipologie, cambiare, seguire, annullare, copiare altrove, riaprire. Senza browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, banchetto, semplice } from './carica.mjs';

const uguale = (a, b, detto) => assert.deepEqual(semplice(a), semplice(b), detto);
const MIO = 'intonaco 1; eps 10; BLOCCHI-LATERIZIO 30; intonaco 1,5', GROSSO = 'intonaco 1; eps 20; BLOCCHI-LATERIZIO 30; intonaco 1,5', NODO = 'NODO-SOLAIO-CAPPOTTO', DUE = NODO + '-2';
const testi = b => [...b.oggetti, ...Object.values(b.dettagli).flat()].filter(o => o.tipo === 'testo').map(o => o.testo);
const avvisi = b => semplice(b.lavoro.registro.fatti.at(-1).avvisi || []);
// un disegno con la tipologia M01 e un nodo che la usa
function conNodo(ruoli = 'parete M01; solaio S-XLAM') {
  const b = banchetto(), fai = (...a) => { const e = b.esegui(...a); assert.ok(e.ok, e.errore); return e.esito; };
  fai('tipologia', { azione: 'nuova', titolo: 'Muro mio', strati: MIO });
  const esito = fai('nodo', { nodo: NODO, ruoli, punto: [3, 0] });
  return { ...b, fai, esito, nodo: () => b.doc.blocchi[DUE], k: b.doc.tipologie[0].id };
}

test('ogni nodo accetta gli strati di partenza, e con ognuno di quelli che dichiara di accettare si disegna', () => {
  const m = nucleo(), rotto = v => (typeof v === 'number' ? !Number.isFinite(v) : Array.isArray(v) ? v.some(rotto) : !!v && typeof v === 'object' && Object.values(v).some(rotto));
  let nodi = 0;
  for (const v of m('LIB_CATALOGO')) {
    if (!m('nosVoce')(v[0])) continue;
    nodi++;
    for (const c of Object.entries(v[8].serve || {})) { assert.ok(c[0] in v[8].ruoli, v[0] + ': serve parla del ruolo ' + c[0]); for (const x of c[1].split(' ').filter(Boolean)) assert.ok(x in m('NOS_CRITERI'), v[0] + ': criterio ' + x); }
    for (const [ruolo, id] of Object.entries(v[8].ruoli)) {
      const { libreria } = m('nosScelte')(null, v, ruolo);
      assert.ok(libreria.includes(id), v[0] + ', ' + ruolo + ': ' + m('nosManca')(v, ruolo, m('tplPronta')(id).strati));
      for (const altra of libreria) for (const l of [5, 20, 50]) {
        const segni = v[7](l, { [ruolo]: m('tplPronta')(altra) }).map(m('oggettoControlla'));
        assert.ok(segni.length && !rotto(segni) && segni.every(o => o.tipo !== 'testo' || o.testo), v[0] + ', ' + ruolo + ' ' + altra + ', 1:' + l);
      }
    }
  }
  assert.ok(nodi > 50, nodi + ' nodi con dei ruoli');
});

test('i richiami seguono lo strato: restano, cambiano nome o spariscono', () => {
  const m = nucleo(), di = m('nosDi'), muro = { materiale: 'BLOCCHI-LATERIZIO', spessore: 0.25 }, cls = { materiale: 'CLS-ARMATO', spessore: 0.2 };
  uguale([di('Muratura portante', muro, 'murature'), di('Muratura portante', cls, 'murature'), di('Muratura portante', { ...cls, titolo: 'Setto' }, 'murature'), di('Isolante', undefined), di('Isolante', { materiale: 'XPS', spessore: 0 }), di('Guaina', { materiale: 'GUAINA', spessore: 0 }, 'GUAINA')],
    ['Muratura portante', 'Calcestruzzo armato', 'Setto', null, null, 'Guaina']);
  const parole = (nome, ruoli) => testi(m('nosBlocco')({ tipologie: [] }, nome, { ...m('nosVoce')(nome)[8].ruoli, ...ruoli }));
  assert.ok(parole(NODO, {}).includes('Muratura portante'));
  assert.ok(!parole(NODO, { parete: 'M-CLS-CAPPOTTO' }).includes('Muratura portante'));
  assert.ok(!parole('NODO-BASE-DOPPIO-STRATO', { parete: 'M-DOPPIO-ISOLATO' }).includes('Intercapedine, libera dalla malta'));
});

test('inserire con le tipologie: blocco con nome, origine, ruoli, texture e descrizione suoi; lo stesso nodo non si ripete', () => {
  const b = conNodo(), n = b.nodo(), { doc, m } = b;
  uguale([b.esito.blocco, n.titolo, n.origine.nodo, n.ruoli, n.tipologie.map(t => t.codice), n.libreria], [DUE, 'Solaio e parete con cappotto 2', NODO, { parete: b.k, solaio: 'S-XLAM' }, ['M01'], undefined]);
  assert.match(n.descrizione, /parete: M01 Muro mio; solaio: Solaio di pannelli incrociati/);
  assert.ok(testi(n).includes('Pannello di legno a strati incrociati, 16,00 cm'));
  assert.ok(Object.hasOwn(doc.texture, 'LEGNO-INCROCIATO') && !n.texture);
  assert.equal(m('docLucido')(doc, doc.oggetti[0].lucido).nome, 'DETTAGLI');
  b.fai('nodo', { nodo: NODO, ruoli: 'solaio: S-XLAM; parete: muro mio', punto: [6, 0] });
  b.fai('nodo', { nodo: NODO, punto: [9, 0] });                     // senza ruoli è quello della libreria
  b.fai('nodo', { nodo: DUE, ruoli: 'solaio S-PREDALLES', punto: [9, 0] });   // da uno del disegno si parte con i suoi strati
  uguale([doc.oggetti.map(o => o.blocco), doc.blocchi[NODO].libreria, doc.blocchi[NODO + '-3'].ruoli], [[DUE, DUE, NODO, NODO + '-3'], true, { parete: b.k, solaio: 'S-PREDALLES' }]);
  assert.ok(m('libElenco')(doc, { categoria: 'disegno' }).some(v => v.nome === DUE && v.ruoli.parete === b.k));
});

test('errori a parole: strati che non vanno, genere sbagliato, ruolo che manca, nodo senza strati', () => {
  const b = conNodo(), no = (argomenti, re) => assert.match(b.esegui('nodo', { nodo: NODO, punto: [0, 0], ...argomenti }).errore, re);
  no({ ruoli: 'parete M-MONOSTRATO-LEGGERO' }, /parete: Blocchi leggeri intonacati non va, serve un isolante a cappotto/);
  no({ ruoli: 'parete S-XLAM' }, /del gruppo muri/);
  no({ ruoli: 'M01' }, /manca il ruolo.*parete, solaio/);
  no({ ruoli: 'parete M07' }, /M07 non c'è/);
  no({ nodo: 'NODO-GRADINO' }, /si mette con il comando Inserisci/);
  no({ nodo: 'LAVABO' }, /non ha stratigrafie/);
  no({ azione: 'cambia', ruoli: 'parete M01' }, /Servono i nodi/);
  assert.equal(b.doc.oggetti.length, 1);
});

test('la tipologia cambia: il nodo si rifà nello stesso passo, un Annulla riporta tutto, e una proposta non tocca il disegno', () => {
  const b = conNodo(), { doc, m, lavoro } = b, prima = semplice(doc), passi = lavoro.registro.fatti.length;
  b.fai('tipologia', { azione: 'modifica', tipologia: 'M01', strati: GROSSO });
  const dopo = semplice(doc.blocchi);
  uguale([lavoro.registro.fatti.length, b.nodo().tipologie[0].strati[1].spessore, avvisi(b)], [passi + 1, 0.2, ['1 nodo rifatto con gli strati nuovi: ' + DUE]]);
  assert.notDeepEqual(dopo[DUE].oggetti, prima.blocchi[DUE].oggetti);
  assert.ok(Math.abs(dopo[DUE].misure[0] - prima.blocchi[DUE].misure[0] - 0.1) < 1e-9, 'dieci centimetri di isolante in più');
  lavoro.registro.annulla();
  uguale([doc.blocchi, doc.tipologie], [prima.blocchi, prima.tipologie]);
  lavoro.registro.ripeti(); uguale(doc.blocchi, dopo); lavoro.registro.annulla();
  // la stessa cosa in una proposta: accettata vale un passo solo
  const p = m('propostaApri')(lavoro.registro, { titolo: 'Prova' });
  assert.ok(b.esegui('tipologia', { azione: 'modifica', tipologia: 'M01', strati: GROSSO }, { proposta: p }).ok);
  uguale(doc.blocchi, prima.blocchi); p.accetta(); uguale(doc.blocchi, dopo);
  lavoro.registro.annulla(); uguale(doc.blocchi, prima.blocchi);
});

test('un cambio che il nodo non sa disegnare lo lascia com\'era; eliminata la tipologia, resta', () => {
  const b = conNodo(), { doc } = b, com = semplice(b.nodo());
  b.fai('tipologia', { azione: 'modifica', tipologia: 'M01', strati: 'BLOCCHI-LATERIZIO 30' });
  uguale(b.nodo(), com); assert.match(avvisi(b)[0], /resta com'era.*serve un isolante a cappotto/);
  assert.match(b.esegui('nodo', { azione: 'rifai', oggetti: [doc.oggetti[0].id] }).errore, /serve un isolante a cappotto/);
  b.fai('tipologia', { azione: 'modifica', tipologia: 'M01', strati: GROSSO });
  assert.equal(b.nodo().tipologie[0].strati[1].spessore, 0.2, 'tornata buona, il nodo riprende a seguirla');
  const ora = semplice(b.nodo());
  b.fai('tipologia', { azione: 'elimina', tipologia: 'M01' });
  uguale([b.nodo(), doc.tipologie], [ora, undefined]);
  b.fai('nodo', { azione: 'rifai', oggetti: [doc.oggetti[0].id] });
  uguale(b.nodo(), ora, 'si rifà con gli strati che porta con sé');
});

test('cambiare un nodo già inserito: da solo tiene il nome, con altri inserimenti ne nasce uno nuovo, e torna quello della libreria', () => {
  const b = conNodo(), { doc } = b, id = doc.oggetti[0].id;
  b.fai('nodo', { azione: 'cambia', oggetti: [id], ruoli: 'solaio S-PREDALLES' });
  uguale([doc.oggetti[0].blocco, b.nodo().ruoli.solaio], [DUE, 'S-PREDALLES']);
  assert.match(b.esegui('nodo', { azione: 'cambia', oggetti: [id], ruoli: 'solaio S-PREDALLES' }).errore, /già quegli strati/);
  const due = b.fai('inserisci', { blocco: DUE, punto: [9, 9] }).creati[0];
  b.fai('nodo', { azione: 'cambia', oggetti: [due], ruoli: 'solaio S-XLAM' });
  uguale(doc.oggetti.map(o => o.blocco), [DUE, NODO + '-3']);
  b.fai('nodo', { azione: 'cambia', oggetti: [due], ruoli: 'parete M-CAPPOTTO-LATERIZIO; solaio S-INTERPIANO-PIGNATTE' });
  b.fai('nodo', { azione: 'cambia', oggetti: [due], ruoli: 'parete M01; solaio S-PREDALLES' });
  uguale([doc.oggetti.map(o => o.blocco), doc.blocchi[NODO].libreria], [[DUE, DUE], true]);
});

test('una stratigrafia della libreria di qualsiasi genere entra nel disegno, si modifica, e il nodo la segue', () => {
  const b = conNodo('parete M01'), { doc } = b;
  uguale(['S-XLAM', 'C-PIANO-CALDO', 'F-CANTINA'].map(t => b.fai('tipologia', { azione: 'nuova', tipologia: t }).codice), ['S01', 'C01', 'CT01']);
  assert.match(b.fai('tipologia', { azione: 'nuova', tipologia: 's-xlam' }).messaggio, /c'è già S01/);
  assert.equal(doc.tipologie.length, 4);
  assert.match(b.esegui('tipologia', { azione: 'nuova', tipologia: 'SOLAIO-CHE-NON-C-E' }).errore, /non c'è/);
  b.fai('nodo', { azione: 'cambia', oggetti: [doc.oggetti[0].id], ruoli: 'solaio S01' });
  b.fai('tipologia', { azione: 'modifica', tipologia: 'S01', strati: 'parquet 2; massetto 6; anticalpestio 1; XLAM 20' });
  assert.ok(testi(b.nodo()).includes('Massetto, 6,00 cm'));
});

test('un nodo con i suoi strati al posto di altri blocchi, che restano dove sono', () => {
  const b = conNodo(), { doc } = b, id = b.fai('inserisci', { blocco: 'LAVABO', punto: [5, 5], angolo: 90 }).creati[0];
  b.fai('nodo', { azione: 'cambia', oggetti: [id], nodo: 'NODO-BATTISCOPA', ruoli: 'solaio S-XLAM' });
  uguale([doc.oggetti[1].blocco, doc.oggetti[1].pos, doc.oggetti[1].angolo], ['NODO-BATTISCOPA-2', [5, 5], 90]);
  b.fai('nodo', { azione: 'cambia', oggetti: [id], nodo: NODO });
  uguale([doc.oggetti[1].blocco, doc.blocchi[NODO].libreria], [NODO, true]);
});

test('aggiorna i blocchi: un nodo di un\'edizione prima si rifà con i suoi strati, non con quelli di partenza', () => {
  const b = conNodo(), { doc, lavoro } = b, ora = semplice(b.nodo());
  lavoro.registro.esegui('vecchio', t => t.blocco.cambia(DUE, { origine: { ...ora.origine, edizione: 1 }, oggetti: ora.oggetti.slice(0, 1) }));
  uguale(b.fai('aggiornablocchi', {}).blocchi, [DUE]);
  uguale(b.nodo(), ora);
  uguale(b.fai('aggiornablocchi', {}).blocchi, []);
});

test('guida a passi: nome, un ruolo alla volta, punto; una risposta che non va si chiede di nuovo; Cambia sulla selezione', () => {
  const b = conNodo(), { doc, lavoro } = b;
  b.riga('NOD', NODO, 'M-MONOSTRATO-LEGGERO');
  assert.match(b.storia().at(-1), /serve un isolante a cappotto/);
  const a = b.riga('M01', '');
  assert.match(a.richiesta.messaggio, /Punto d'inserimento/);
  assert.ok(a.richiesta.anteprima([0, 0]).length > 5);
  b.riga('Ruota', '5;5');
  uguale([doc.oggetti[1].blocco, doc.oggetti[1].angolo, doc.blocchi[NODO + '-3'].ruoli], [NODO + '-3', 90, { parete: b.k, solaio: 'S-INTERPIANO-PIGNATTE' }]);
  lavoro.selezione.solo([doc.oggetti[1].id]);
  b.riga('NOD', 'Cambia', '', 'S-XLAM');
  uguale([b.riga(), doc.oggetti[1].blocco], [null, DUE]);
});

test('copia e incolla in un altro disegno: stesso aspetto, la tipologia arriva con il nodo e da lì lo guida', () => {
  const b = conNodo(), { m, doc } = b, appunti = JSON.stringify(m('modPrendi')(doc, [doc.oggetti[0].id], [0, 0]));
  const altro = m('lavoroNuovo')(m('docNuovo')('Altro')), incolla = () => altro.registro.esegui('Incolla', t => m('modPosa')({ doc: altro.doc, t }, m('modAppuntiLeggi')(appunti), [1, 1])), fai = a => { const e = m('comandoEsegui')(altro, 'tipologia', a); assert.ok(e.ok, e.errore); };
  // qui M01 e il suo id ci sono già, e sono un'altra cosa
  while (altro.doc.prossimo < Number(b.k.slice(1))) m('docIdNuovo')(altro.doc);
  fai({ azione: 'nuova', titolo: 'Altro muro', strati: 'forati 8' });
  assert.equal(altro.doc.tipologie[0].id, b.k);
  incolla();
  const n = altro.doc.blocchi[DUE];
  uguale([n.oggetti.map(({ lucido, ...o }) => o), altro.doc.tipologie.map(t => t.codice + ' ' + t.titolo), n.ruoli.parete], [b.nodo().oggetti.map(({ lucido, ...o }) => o), ['M01 Altro muro', 'M02 Muro mio'], altro.doc.tipologie[1].id]);
  incolla();
  uguale([Object.keys(altro.doc.blocchi), altro.doc.tipologie.length], [[DUE], 2]);
  fai({ azione: 'modifica', tipologia: 'M01', strati: 'forati 12' });
  assert.equal(altro.doc.blocchi[DUE], n, 'l\'altra M01 non lo riguarda');
  fai({ azione: 'modifica', tipologia: 'M02', strati: GROSSO });
  assert.equal(altro.doc.blocchi[DUE].tipologie[0].strati[1].spessore, 0.2);
  for (let i = 0; i < 5; i++) altro.registro.annulla();
  uguale([altro.doc.blocchi, altro.doc.tipologie], [{}, undefined]);
});

test('aprire un disegno salvato: il nodo resta intero, segue ancora, e uno scritto male non ferma nulla', () => {
  const b = conNodo(), { m } = b, doc = m('docControlla')(JSON.parse(JSON.stringify(b.doc))), altro = m('lavoroNuovo')(doc);
  uguale(doc.blocchi, b.doc.blocchi);
  assert.ok(m('comandoEsegui')(altro, 'tipologia', { azione: 'modifica', tipologia: 'M01', strati: GROSSO }).ok);
  assert.equal(doc.blocchi[DUE].tipologie[0].strati[1].spessore, 0.2);
  for (const guasto of [{ tipologie: 'x' }, { ruoli: { parete: 'k99' } }, { origine: { nodo: 'NODO-SPARITO' } }]) {
    const d = m('docControlla')({ ...JSON.parse(JSON.stringify(b.doc)), blocchi: { [DUE]: { ...JSON.parse(JSON.stringify(b.nodo())), ...guasto } } }), l = m('lavoroNuovo')(d);
    assert.ok(m('comandoEsegui')(l, 'tipologia', { azione: 'modifica', tipologia: 'M01', strati: GROSSO }).ok, JSON.stringify(guasto));
  }
});

test('una tipologia senza strati, data da Ricava, non si propone per un nodo e si rifiuta con una frase', () => {
  const b = banchetto(), m = b.m;
  b.esegui('muro', { punti: [[0, 0], [4, 0]] }); b.esegui('tipologia', { azione: 'ricava' });
  assert.equal(b.doc.tipologie[0].strati, undefined);
  for (const v of m('LIB_CATALOGO')) if (m('nosVoce')(v[0])) for (const ruolo of Object.keys(v[8].ruoli)) assert.equal(m('nosScelte')(b.doc, v, ruolo).disegno.length, 0);
  assert.match(b.esegui('nodo', { nodo: 'NODO-SOLAIO-CAPPOTTO', ruoli: 'parete M01', punto: [0, 0] }).errore, /strati/);
});
