// Prove della SINCRONIZZAZIONE, senza browser: più dispositivi finti, ognuno con il suo archivio, contro un solo Dropbox finto.
// Quello che conta è che nessun disegno vada perso: ogni prova finisce guardando che cosa c'è davvero da tutte le parti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, magazzinoFinto, depositoFinto, semplice } from './carica.mjs';
import { dropboxFinto, CHIAVE_PROVA } from './sincronizza-banco.mjs';

const RADICE_APP = 'https://lucido.esempio.it/';
// un dispositivo: nucleo, magazzino e localStorage suoi. scarto = di quanto il suo orologio è fuori ora, in millisecondi
async function dispositivo(finto, { scarto = 0, collegato = true } = {}) {
  const locale = depositoFinto(), dep = magazzinoFinto(), pagina = { href: RADICE_APP };
  const location = { get origin() { return new URL(pagina.href).origin; }, get pathname() { return new URL(pagina.href).pathname; }, get search() { return new URL(pagina.href).search; }, get hash() { return new URL(pagina.href).hash; } };
  const history = { state: null, replaceState(s, _, u) { history.state = s; pagina.href = new URL(u, pagina.href).href; } };
  class Data extends Date { constructor(...a) { super(...(a.length ? a : [Date.now() + scarto])); } static now() { return Date.now() + scarto; } }
  const m = nucleo({ localStorage: locale, fetch: (...a) => finto.fetch(...a), crypto, TextEncoder, TextDecoder, Blob, URL, URLSearchParams, Response, AbortSignal, btoa, location, history, Date: scarto ? Data : Date, setTimeout, clearTimeout });
  m('magazzinoUsa')(dep);
  m('SINC_CHIAVE = "' + CHIAVE_PROVA + '"');
  const attese = [];
  m('(fn => { sincAttendi = fn; })')(async ms => { attese.push(ms); });
  const d = { m, dep, locale, pagina, attese };
  d.collega = async () => {
    let dove = null;
    await m('sincCollega')(u => { dove = u; });
    pagina.href = finto.permetti(dove);
    const conto = await m('sincCompleta')(m('sincRitorno')());
    m('sincContoNuovo')(conto.conto);
    return conto;
  };
  d.giro = async () => semplice(await m('sincGiro')());
  d.ferma = async () => { try { await m('sincGiro')(); } catch (e) { return e; } assert.fail('il giro doveva fermarsi'); };
  d.nomi = async () => semplice((await m('magazzinoElenco')()).disegni.map(v => v.nome)).sort();
  d.leggi = async id => semplice((await m('magazzinoLeggi')(id)).doc);
  d.crea = async (nome, cambia) => { const doc = m('docNuovo')(nome); disegna(m, doc, 1); if (cambia) await cambia(doc); assert.equal(await m('magazzinoSalva')(doc), true); return doc.id; };
  // una modifica: una linea in più, lunga quanto detto. Il tempo passa davvero: due salvataggi non hanno mai la stessa ora
  d.cambia = async (id, lunga) => { await new Promise(ok => setTimeout(ok, 2)); const { doc } = await m('magazzinoLeggi')(id); disegna(m, doc, lunga); assert.equal(await m('magazzinoSalva')(doc), true); };
  d.elimina = async id => assert.equal(await m('magazzinoElimina')(id), true);
  d.linee = async id => { const doc = await d.leggi(id); return doc ? doc.oggetti.map(o => o.a[0]) : null; };
  d.memoria = () => semplice(m('sincStato')());
  if (collegato) await d.collega();
  return d;
}
function disegna(m, doc, lunga) { m('registroNuovo')(doc).esegui('Linea', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [lunga, 0] })); }
const niente = esito => assert.deepEqual(Object.entries(esito).filter(([, v]) => Array.isArray(v) ? v.length : v), [], 'un giro a vuoto non fa nulla');
const richieste = (finto, che) => finto.partite.filter(p => che.test(p.rotta)).length;

// ---------- collegamento ----------
test('collegamento: PKCE senza segreto, ritorno che ripulisce l\'indirizzo e rimette il percorso con #, gettoni in una voce loro', async () => {
  const finto = dropboxFinto(), d = await dispositivo(finto, { collegato: false }), { m } = d;
  d.pagina.href = RADICE_APP + 'index.html#impostazioni';
  assert.equal(m('sincRitorno')(), null, 'senza codice non succede nulla');
  let dove;
  await m('sincCollega')(u => { dove = u; });
  assert.equal(new URL(dove).searchParams.get('redirect_uri'), RADICE_APP, 'la cartella dell\'app, senza nome del file né #');
  d.pagina.href = finto.permetti(dove);
  const ritorno = m('sincRitorno')();
  assert.equal(d.pagina.href, RADICE_APP + '#impostazioni', 'il codice non resta nell\'indirizzo');
  assert.equal(m('sincRitorno')(), null, 'una ricarica non lo riusa');
  await m('sincCompleta')(ritorno);
  await m('sincChiSono')();
  assert.deepEqual([m('sincConto')().nome, m('sincConto')().email], ['Studio di prova', 'studio@esempio.it']);
  assert.deepEqual([...d.locale.mappa.keys()], ['{{NOME}}-dropbox'], 'la verifica in attesa è stata tolta');
  await assert.rejects(m('sincCompleta')(ritorno), { tipo: 'scollegato' }, 'un codice vale una volta sola');
});

test('collegamento: rifiutato, non partito da qui, archivio che non scrive', async () => {
  const finto = dropboxFinto(), d = await dispositivo(finto, { collegato: false }), { m } = d;
  let dove;
  await m('sincCollega')(u => { dove = u; });
  d.pagina.href = finto.rifiuta(dove);
  await assert.rejects(m('sincCompleta')(m('sincRitorno')()), { message: 'Collegamento annullato' });
  d.pagina.href = RADICE_APP + '?code=rubato&state=altro#disegni';
  await assert.rejects(m('sincCompleta')(m('sincRitorno')()), /non è partito da qui/);
  assert.equal(d.pagina.href, RADICE_APP + '#disegni');
  assert.equal(richieste(finto, /token/), 0, 'nessun codice sospetto parte verso Dropbox');
  d.locale.pieno = true;
  await assert.rejects(m('sincCollega')(() => assert.fail('non si lascia la pagina')), { tipo: 'archivio' });
  assert.equal(m('sincConto')(), null);
});

test('rinnovo: l\'accesso scaduto si rinnova da solo, anche se Dropbox lo rifiuta prima del tempo; revocato, si chiede di ricollegare', async () => {
  const finto = dropboxFinto(), d = await dispositivo(finto);
  await d.crea('Pianta');
  finto.scadono();
  assert.deepEqual((await d.giro()).caricati, ['Pianta']);
  assert.equal(richieste(finto, /token/), 2, 'un collegamento e un rinnovo');
  d.locale.setItem('{{NOME}}-dropbox', JSON.stringify({ ...d.m('sincConto')(), scadenza: 1 }));
  d.m('sincAccesso = null');
  niente(await d.giro());
  assert.equal(richieste(finto, /token/), 3, 'scaduto secondo l\'orologio: si rinnova prima di chiedere');
  finto.revoca();
  const e = await d.ferma();
  assert.deepEqual([e.tipo, e.message], ['scollegato', 'Il collegamento con Dropbox è scaduto: collega di nuovo']);
  assert.deepEqual(await d.nomi(), ['Pianta']);
});

// ---------- andata e ritorno ----------
test('due dispositivi: un disegno va, torna cambiato, si rinomina; un giro a vuoto chiede solo l\'elenco', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  const id = await a.crea('Palazzina è B');
  await b.crea('Rustico');
  assert.deepEqual((await a.giro()).caricati, ['Palazzina è B']);
  const eb = await b.giro();
  assert.deepEqual([eb.caricati, eb.ricevuti], [['Rustico'], ['Palazzina è B']]);
  assert.deepEqual((await a.giro()).ricevuti, ['Rustico']);
  assert.deepEqual([await a.nomi(), await b.nomi()], [['Palazzina è B', 'Rustico'], ['Palazzina è B', 'Rustico']]);
  assert.deepEqual(await b.leggi(id), await a.leggi(id), 'identici, compresi i campi');
  await b.cambia(id, 7);
  await b.giro();
  await a.giro();
  assert.deepEqual(await a.linee(id), [1, 7]);
  finto.partite.length = 0;
  niente(await a.giro()); niente(await b.giro());
  assert.deepEqual([...new Set(finto.partite.map(p => p.rotta))], ['/2/files/list_folder']);
  assert.equal(finto.json('/disegni/' + id + '.lucido').formato, 'lucido', 'il file si apre anche a mano');
});

test('la vista e l\'ora del salvataggio non sono modifiche: niente caricamenti, niente conflitti', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  for (const [d, zoom] of [[a, 3], [b, 9]]) { await new Promise(ok => setTimeout(ok, 2)); const { doc } = await d.m('magazzinoLeggi')(id); doc.vista = { cx: 1, cy: 1, zoom }; await d.m('magazzinoSalva')(doc); }
  finto.partite.length = 0;
  niente(await a.giro()); niente(await b.giro());
  assert.equal(richieste(finto, /upload|download/), 0);
  await a.cambia(id, 5);
  await a.giro();
  assert.deepEqual((await b.giro()).ricevuti, ['Pianta'], 'la vista diversa non fa nascere un conflitto');
  assert.deepEqual(await b.nomi(), ['Pianta']);
});

test('elenco a pagine, e più disegni che pagine', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  finto.pagina = 2;
  for (let i = 1; i <= 7; i++) await a.crea('Tavola ' + i);
  await a.giro();
  assert.equal((await b.giro()).ricevuti.length, 7);
  niente(await a.giro());
});

test('il disegno vuoto della prima apertura non va in giro; appena c\'è qualcosa dentro parte', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), doc = a.m('docNuovo')('Disegno 1');
  await a.m('magazzinoSalva')(doc);
  niente(await a.giro());
  assert.deepEqual(finto.disegni(), []);
  await a.cambia(doc.id, 2);
  assert.deepEqual((await a.giro()).caricati, ['Disegno 1']);
  await a.m('magazzinoSalva')(a.m('docNuovo')('Capannone'));
  assert.deepEqual((await a.giro()).caricati, ['Capannone'], 'un disegno vuoto con un nome suo parte');
});

test('identificativi strani di un file importato: maiuscole, barre, accenti', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  for (const id of ['Casa', 'casa', 'P/1 è']) await a.crea('n ' + id, doc => { doc.id = id; });
  await a.giro(); await b.giro();
  assert.deepEqual(await b.nomi(), ['n Casa', 'n P/1 è', 'n casa'].sort());
  assert.equal(finto.nomi('disegni').length, 3);
  niente(await a.giro()); niente(await b.giro());
});

// ---------- conflitti ----------
test('conflitto: lo stesso disegno cambiato su due dispositivi. Restano tutti e due, il secondo come copia con la data nel nome', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  await a.cambia(id, 10); await b.cambia(id, 20);
  await a.giro();
  const eb = await b.giro();
  assert.equal(eb.copie.length, 1);
  assert.match(eb.copie[0], /^Pianta \(copia del \d\d-\d\d-\d{4} \d\d\.\d\d\)$/);
  await a.giro();
  for (const d of [a, b]) {
    assert.deepEqual(await d.nomi(), ['Pianta', eb.copie[0]]);
    const copia = (await d.m('magazzinoElenco')()).disegni.find(v => v.id !== id);
    assert.deepEqual([await d.linee(id), await d.linee(copia.id)], [[1, 10], [1, 20]]);
  }
  niente(await a.giro()); niente(await b.giro());
  assert.equal(finto.disegni().length, 2);
});

test('conflitto: la stessa modifica fatta due volte, o una copia di sicurezza rimessa, non fa nascere copie', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await b.m('magazzinoSalva')(b.m('docControlla')(await a.leggi(id)), { tenere: true });   // portato prima a mano con la copia di sicurezza
  await a.giro();
  niente(await b.giro());
  await a.cambia(id, 4); await b.cambia(id, 4);
  await a.giro();
  assert.deepEqual((await b.giro()).copie, []);
  assert.deepEqual([await b.nomi(), await b.linee(id)], [['Pianta'], [1, 4]]);
});

test('conflitto fermato a metà: la copia si scrive per prima, e ripartendo non ne nasce un\'altra', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  await a.cambia(id, 10); await b.cambia(id, 20); await a.giro();
  const vera = b.dep.scrivi;
  let scritture = 0;
  b.dep.scrivi = async (voci, se) => { if (++scritture === 2) throw new Error('pieno'); return vera.call(b.dep, voci, se); };   // la copia sì, l'originale no
  const primo = await b.giro();
  assert.deepEqual([primo.copie.length, primo.problemi.map(p => p.tipo)], [1, []], 'al secondo passaggio si è rimesso a posto');
  assert.deepEqual([(await b.nomi()).length, await b.linee(id)], [2, [1, 10]]);
  await b.giro(); await a.giro();
  assert.deepEqual([(await a.nomi()).length, finto.disegni().length], [2, 2]);
});

test('tre dispositivi cambiano lo stesso disegno: tre versioni, ovunque', async () => {
  const finto = dropboxFinto(), tutti = [await dispositivo(finto), await dispositivo(finto), await dispositivo(finto)], id = await tutti[0].crea('Pianta');
  for (const d of tutti) await d.giro();
  for (const [i, d] of tutti.entries()) await d.cambia(id, 10 * (i + 1));
  for (let giro = 0; giro < 2; giro++) for (const d of tutti) await d.giro();
  for (const d of tutti) {
    const linee = [];
    for (const v of (await d.m('magazzinoElenco')()).disegni) linee.push((await d.linee(v.id)).join('+'));
    assert.deepEqual(linee.sort(), ['1+10', '1+20', '1+30']);
  }
});

test('orologi sfasati: un dispositivo un anno indietro e uno un anno avanti si allineano come gli altri', async () => {
  const finto = dropboxFinto(), anno = 365 * 86400000, a = await dispositivo(finto, { scarto: -anno }), b = await dispositivo(finto, { scarto: anno }), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  await b.cambia(id, 5); await b.giro(); await a.giro();
  assert.deepEqual(await a.linee(id), [1, 5]);
  await a.cambia(id, 6); await a.giro(); await b.giro();   // "più vecchia" secondo gli orologi, ma è l'ultima
  assert.deepEqual(await b.linee(id), [1, 5, 6]);
  assert.deepEqual([await a.nomi(), await b.nomi()], [['Pianta'], ['Pianta']]);
  await a.elimina(id); await a.giro();
  assert.equal(finto.nomi('eliminati').length, 1, 'l\'orologio avanti non fa scadere il segno');
  await b.giro();
  assert.deepEqual([await b.nomi(), finto.nomi('eliminati').length], [[], 1]);
});

// ---------- eliminazioni ----------
test('eliminato su un dispositivo: sparisce anche dall\'altro, non ricompare; il segno dura 90 giorni', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.crea('Altro');
  await a.giro(); await b.giro();
  await a.elimina(id);
  assert.deepEqual((await a.giro()).tolti, ['Pianta']);
  assert.deepEqual([finto.nomi('disegni').length, finto.nomi('eliminati').length], [1, 1]);
  assert.deepEqual((await b.giro()).eliminati, ['Pianta']);
  niente(await b.giro()); niente(await a.giro());
  assert.deepEqual([await a.nomi(), await b.nomi()], [['Altro'], ['Altro']]);
  finto.ora += 89 * 86400000; await a.crea('Più tardi'); await a.giro(); await a.giro();
  assert.equal(finto.nomi('eliminati').length, 1);
  finto.ora += 3 * 86400000; await a.crea('Ancora più tardi'); await a.giro(); await a.giro();
  assert.equal(finto.nomi('eliminati').length, 0);
});

test('uno elimina ciò che l\'altro ha cambiato: il disegno resta, in tutti e due gli ordini', async () => {
  for (const primo of ['elimina', 'cambia']) {
    const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
    await a.giro(); await b.giro();
    await a.elimina(id); await b.cambia(id, 9);
    const esiti = {};
    for (const d of primo === 'elimina' ? [a, b, a] : [b, a, b]) for (const [k, v] of Object.entries(await d.giro())) if (Array.isArray(v)) (esiti[k] ||= []).push(...v);
    assert.deepEqual([await a.linee(id), await b.linee(id)], [[1, 9], [1, 9]], primo);
    assert.deepEqual(primo === 'elimina' ? esiti.rimessi : esiti.tornati, ['Pianta'], primo);
    assert.deepEqual([finto.nomi('eliminati'), finto.disegni().length], [[], 1], primo);
    niente(await a.giro()); niente(await b.giro());
  }
});

test('eliminato e rimesso con Annulla: prima o dopo il giro, il disegno resta dappertutto', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  const doc = (await a.m('magazzinoLeggi')(id)).doc;
  await a.elimina(id); await a.m('magazzinoSalva')(doc, { tenere: true });
  niente(await a.giro());
  await a.elimina(id); await a.giro(); await a.m('magazzinoSalva')(doc, { tenere: true });
  assert.deepEqual((await a.giro()).rimessi, ['Pianta']);
  await b.giro();
  assert.deepEqual([await a.linee(id), await b.linee(id), finto.nomi('eliminati')], [[1], [1], []]);
});

test('un archivio svuotato dal browser non è un\'eliminazione: i disegni tornano da Dropbox', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto);
  await a.crea('Pianta'); await a.crea('Sezione'); await a.giro();
  a.dep.negozi.indice.clear(); a.dep.negozi.disegni.clear();
  assert.deepEqual((await a.giro()).ricevuti.sort(), ['Pianta', 'Sezione']);
  assert.equal(finto.disegni().length, 2);
});

test('un\'eliminazione interrotta fra il segno e il file si completa dall\'altro dispositivo; il file tolto a mano su Dropbox torna', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  await a.elimina(id);
  finto.guasti.push({ rotta: /delete_v2/, rete: true, volte: 1 });
  assert.equal((await a.ferma()).tipo, 'rete');
  assert.deepEqual([finto.nomi('disegni').length, finto.nomi('eliminati').length], [1, 1]);
  assert.deepEqual((await b.giro()).eliminati, ['Pianta']);
  assert.equal(finto.nomi('disegni').length, 0);
  await a.giro();
  assert.deepEqual([await a.nomi(), await b.nomi()], [[], []]);
  const altro = await a.crea('Sezione');
  await a.giro(); await b.giro();
  finto.file.delete('/disegni/' + altro + '.lucido');
  await b.giro(); await a.giro();
  assert.deepEqual([await a.nomi(), await b.nomi(), finto.disegni().length], [['Sezione'], ['Sezione'], 1], 'senza un segno non si elimina nulla');
});

// ---------- allegati ----------
const immagine = n => Uint8Array.from({ length: n }, (_, i) => (i * 7 + 10) % 256);   // contiene anche "a capo" e byte nulli
async function conSottofondo(d, nome, dati) {
  let allegato;
  const id = await d.crea(nome, async doc => {
    allegato = await d.m('allegatoMetti')({ disegno: doc.id, nome: 'rilievo è.png', tipo: 'image/png', dati });
    d.m('registroNuovo')(doc).esegui('Sottofondo', t => t.sottofondo.aggiungi({ genere: 'immagine', allegato, larghezza: 4, altezza: 3 }));
  });
  return { id, allegato };
}
test('allegati: viaggiano con il loro disegno, prima di lui, una volta sola, con lo stesso id e gli stessi byte', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), dati = immagine(5000);
  const { id, allegato } = await conSottofondo(a, 'Rilievo', new Blob([dati], { type: 'image/png' }));
  await a.giro();
  assert.deepEqual(finto.partite.filter(p => p.rotta === '/2/files/upload').map(p => p.argomento.path.split('/')[1]), ['allegati', 'disegni']);
  await b.giro();
  const arrivato = await b.m('allegatoLeggi')(allegato);
  assert.deepEqual([arrivato.nome, arrivato.tipo, arrivato.disegno, arrivato.peso], ['rilievo è.png', 'image/png', id, 5000]);
  assert.deepEqual(new Uint8Array(await arrivato.dati.arrayBuffer()), dati);
  await b.cambia(id, 3); await b.giro(); await a.giro();
  assert.equal(finto.partite.filter(p => p.rotta === '/2/files/upload' && /allegati/.test(p.argomento.path)).length, 1);
  await b.m('allegatoTogli')(allegato); b.m('sincPresenti').clear();
  await b.giro();
  assert.ok(await b.m('allegatoLeggi')(allegato), 'uno che manca si riprende');
  finto.file.delete('/allegati/' + allegato + '.allegato');
  await b.giro();
  assert.equal(finto.nomi('allegati').length, 1, 'e uno che manca su Dropbox si rimette');
});

test('allegati: un disegno tenuto in copia porta anche i suoi; il conflitto li lascia a tutte e due le versioni; la pulizia dopo 90 giorni', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  const foto = await a.m('allegatoMetti')({ disegno: 'x', nome: 'foto.png', tipo: 'image/png', dati: immagine(300).buffer });
  const dentro = { ...semplice(a.m('docNuovo')('Interno')), sottofondi: [{ id: 's1', genere: 'immagine', lucido: 'l1', allegato: foto }] };
  const { id, allegato } = await (async () => { let allegato; const id = await a.crea('Esterno', async doc => { allegato = await a.m('allegatoMetti')({ disegno: doc.id, nome: 'interno.lucido', tipo: 'application/json', dati: new TextEncoder().encode(JSON.stringify(dentro)) }); a.m('registroNuovo')(doc).esegui('S', t => t.sottofondo.aggiungi({ genere: 'disegno', allegato, larghezza: 1, altezza: 1 })); }); return { id, allegato }; })();
  await a.giro(); await b.giro();
  assert.ok(await b.m('allegatoLeggi')(allegato) && await b.m('allegatoLeggi')(foto));
  await a.cambia(id, 10); await b.cambia(id, 20); await a.giro(); await b.giro(); await a.giro();
  await a.elimina(id); await a.giro();
  finto.ora += 91 * 86400000; await a.crea('Dopo'); await a.giro(); await a.giro();
  assert.equal(finto.nomi('allegati').length, 2, 'la copia del conflitto li usa ancora');
  for (const v of (await a.m('magazzinoElenco')()).disegni) if (v.nome.startsWith('Esterno')) await a.elimina(v.id);
  await a.giro(); await a.giro();
  assert.equal(finto.nomi('allegati').length, 0);
});

// ---------- guasti ----------
test('caricamento a pezzi: riprova un pezzo perso, riconosce quello già arrivato, e interrotto a metà non lascia nulla', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), dati = immagine(10000);
  a.m('SINC_PEZZO = 3000');
  const { allegato } = await conSottofondo(a, 'Rilievo', dati);
  finto.guasti.push({ rotta: /append/, rete: true });   // non passa più nulla
  const e = await a.ferma();
  assert.deepEqual([e.tipo, e.message, a.attese.length], ['rete', 'Dropbox non si raggiunge', 2], 'tre tentativi, poi si ferma');
  assert.equal(finto.file.size, 0, 'su Dropbox non c\'è né mezzo allegato né il disegno senza allegato');
  finto.guasti = [];
  finto.guasti.push({ rotta: /start/, rete: true, volte: 1 }, { rotta: /append/, dopo: true, volte: 1 }, { rotta: /finish.*allegati/, stato: 500, volte: 1 });
  assert.deepEqual((await a.giro()).caricati, ['Rilievo']);
  await b.giro();
  assert.deepEqual(new Uint8Array(await (await b.m('allegatoLeggi')(allegato)).dati.arrayBuffer()), dati);
});

test('la risposta dell\'ultimo caricamento si perde: chi continua a disegnare non trova un conflitto con sé stesso', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), id = await a.crea('Pianta');
  for (const [i, pezzo] of [1e6, 1e6, 500].entries()) {
    a.m('SINC_PEZZO = ' + pezzo);
    await a.cambia(id, 10 + i);
    finto.guasti.push(pezzo === 500 ? { rotta: /finish/, dopo: true } : { rotta: /files\/upload /, dopo: true });
    if (pezzo === 500) { finto.guasti[0].volte = 1; await a.giro(); } else assert.equal((await a.ferma()).tipo, 'rete');
    finto.guasti = [];
    await a.cambia(id, 20 + i);
    await a.giro();
    assert.deepEqual([await a.nomi(), finto.disegni().length, finto.disegni()[0].oggetti.at(-1).a[0]], [['Pianta'], 1, 20 + i]);
  }
});

test('limite di richieste: aspetta quanto chiede Dropbox; se è troppo si ferma e lo dice', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto);
  await a.crea('Pianta');
  finto.guasti.push({ rotta: /files\/upload /, stato: 429, intestazioni: { 'retry-after': '7' }, corpo: { error_summary: 'too_many_write_operations/' }, volte: 1 }, { rotta: /list_folder /, stato: 429, corpo: { error: { retry_after: 3 } }, volte: 2 });
  assert.deepEqual((await a.giro()).caricati, ['Pianta']);
  assert.deepEqual(a.attese, [3000, 3000, 7000]);
  finto.guasti.push({ rotta: /list_folder /, stato: 429, intestazioni: { 'retry-after': '300' }, volte: 1 });
  const e = await a.ferma();
  assert.deepEqual([e.tipo, e.dettaglio], ['limite', '300']);
});

test('errori: senza rete, servizio guasto, permessi mancanti, spazio finito. I disegni restano com\'erano', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  for (const [guasto, tipo] of [[{ rete: true }, 'rete'], [{ stato: 500 }, 'server'], [{ stato: 401, corpo: { error_summary: 'missing_scope/', error: { required_scope: 'files.content.write' } } }, 'permessi']]) {
    finto.guasti.push({ rotta: /list_folder /, ...guasto, volte: 1 });
    assert.equal((await a.ferma()).tipo, tipo);
  }
  await b.crea('Da b'); await b.giro();
  finto.peso = [...finto.file.values()].reduce((s, v) => s + v.dati.length, 0) + 10;
  const e = await a.giro();
  assert.deepEqual([e.problemi, e.ricevuti], [[{ nome: 'Pianta', tipo: 'spazio', testo: 'Lo spazio su Dropbox è finito' }], ['Da b']], 'ciò che si può fare si fa');
  finto.peso = Infinity;
  assert.deepEqual((await a.giro()).caricati, ['Pianta']);
  assert.deepEqual(await a.linee(id), [1]);
});

test('un archivio che non scrive: ciò che arriva resta su Dropbox, ciò che c\'è qui resta qui, e si riprova', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  await a.cambia(id, 8); await a.crea('Nuovo'); await a.giro();
  b.dep.pieno = true;
  const e = await b.giro();
  assert.deepEqual([e.ricevuti, e.problemi.map(p => p.tipo)], [[], ['archivio', 'archivio']]);
  assert.deepEqual([await b.linee(id), finto.disegni().length], [[1], 2]);
  b.dep.chiuso = true;
  assert.equal((await b.ferma()).tipo, 'archivio');
  assert.equal(finto.disegni().length, 2, 'un archivio che non risponde non è un archivio vuoto');
  b.dep.pieno = b.dep.chiuso = false;
  assert.deepEqual((await b.giro()).ricevuti.sort(), ['Nuovo', 'Pianta']);
  assert.deepEqual(await b.linee(id), [1, 8]);
  // senza la memoria dell'allineamento non si comincia nemmeno: ogni modifica di qui sembrerebbe un conflitto
  b.locale.pieno = true;
  finto.partite.length = 0;
  assert.equal((await b.ferma()).tipo, 'archivio');
  assert.equal(finto.partite.length, 0);
});

test('la memoria dell\'allineamento si perde: si ritrova da sola, senza copie; e le modifiche vecchie non passano sopra a quelle nuove', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  b.locale.removeItem('{{NOME}}-sincronizza');
  niente(await b.giro());
  assert.equal(b.memoria().disegni[id].impronta, a.memoria().disegni[id].impronta);
  await a.cambia(id, 5); await a.giro();
  b.locale.removeItem('{{NOME}}-sincronizza');
  assert.equal((await b.giro()).copie.length, 1, 'non si sa chi dei due è nuovo: si tengono tutti e due');
  assert.deepEqual(await b.linee(id), [1, 5]);
});

test('il disegno cambia mentre il giro lavora: la modifica dell\'ultimo momento non si perde', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro(); await b.giro();
  await a.cambia(id, 5); await a.giro();
  finto.guasti.push({ rotta: /download/, volte: 1, fai: () => b.cambia(id, 6) });   // un'altra scheda salva proprio mentre si scarica
  const e = await b.giro();
  assert.equal(e.copie.length, 1);
  const linee = [];
  for (const v of (await b.m('magazzinoElenco')()).disegni) linee.push((await b.linee(v.id)).join('+'));
  assert.deepEqual(linee.sort(), ['1+5', '1+6']);
  // e su Dropbox: due dispositivi caricano insieme, il secondo se ne accorge
  await b.giro(); await a.giro();
  await a.cambia(id, 7); await b.cambia(id, 8);
  finto.guasti.push({ rotta: /files\/upload /, volte: 1, fai: () => b.giro() });
  await a.giro(); await b.giro();
  const tutte = finto.disegni().map(d => d.oggetti.map(o => o.a[0]).join('+')).sort();
  assert.deepEqual(tutte, ['1+5+7', '1+5+8', '1+6']);
});

test('ciò che non si legge non si tocca: file guasti o di una versione più nuova su Dropbox, disegni guasti qui', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), id = await a.crea('Pianta'), guasto = await a.crea('Guasto');
  await a.giro();
  const nuovo = JSON.stringify({ ...finto.json('/disegni/' + id + '.lucido'), versione: 99 });
  finto.metti('/disegni/' + id + '.lucido', nuovo);
  finto.metti('/disegni/dmai.lucido', '{"formato":"luc');
  finto.metti('/appunti.txt', 'un file messo a mano');
  a.dep.negozi.disegni.set(guasto, 'rotto'); a.dep.negozi.indice.get(guasto).modificato = 5;
  await a.cambia(id, 3);
  const e = await a.giro();
  assert.deepEqual(e.problemi.map(p => [p.nome, p.tipo]).sort(), [['Guasto', 'illeggibile'], ['Pianta', 'piuNuovo'], ['Un disegno su Dropbox', 'illeggibile']]);
  assert.deepEqual([finto.file.get('/disegni/' + id + '.lucido').dati.toString(), finto.file.get('/disegni/dmai.lucido').dati.toString(), a.dep.negozi.disegni.get(guasto), finto.file.has('/appunti.txt')], [nuovo, '{"formato":"luc', 'rotto', true]);
  assert.deepEqual([await a.linee(id), finto.json('/disegni/' + guasto + '.lucido').nome], [[1, 3], 'Guasto']);
});

test('un altro Dropbox: si ricomincia da capo, senza eliminare nulla; scollegare e ricollegare lo stesso riprende da dov\'era', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), id = await a.crea('Pianta');
  await a.giro();
  await a.m('sincScollega')();
  assert.equal(a.m('sincConto')(), null);
  await a.elimina(id);
  await a.collega();
  assert.deepEqual((await a.giro()).tolti, ['Pianta'], 'l\'eliminazione fatta da scollegati vale');
  const altro = await a.crea('Sezione'); await a.giro();
  a.m('sincContoNuovo')('dbid:un-altro'); finto.file.clear();
  assert.deepEqual((await a.giro()).caricati, ['Sezione']);
  assert.deepEqual(await a.linee(altro), [1]);
});

test('chi non usa la sincronizzazione non lascia tracce; niente preferenze, chiavi e gettoni nella cartella e nella copia di sicurezza', async () => {
  const finto = dropboxFinto(), fuori = await dispositivo(finto, { collegato: false });
  await fuori.elimina(await fuori.crea('Pianta'));
  assert.deepEqual([...fuori.locale.mappa.keys()], []);
  const a = await dispositivo(finto), m = a.m;
  a.locale.setItem('{{NOME}}-dati', JSON.stringify({ schema: 1, imp: { tema: 'scuro' } }));
  a.locale.setItem('{{NOME}}-assistente', JSON.stringify({ chiave: 'segretissima' }));
  await conSottofondo(a, 'Rilievo', immagine(50));
  await a.giro();
  const cartella = [...finto.file.values()].map(v => v.dati.toString()).join('\n') + [...finto.file.keys()].join('\n'), conto = m('sincConto')();
  const pacco = m('pacchetto')(m('leggiArchivio')().dati, (await m('magazzinoTutti')()).disegni);
  for (const testo of [cartella, pacco]) for (const segreto of ['segretissima', conto.rinnovo, conto.accesso]) assert.equal(testo.includes(segreto), false);
  assert.equal(cartella.includes('"tema"'), false);
  assert.deepEqual([...new Set([...finto.file.keys()].map(k => k.split('/')[1]))].sort(), ['allegati', 'disegni']);
});

// ---------- voci degli altri moduli ----------
test('sincVoce: i dati di un altro modulo vanno e vengono, si uniscono se cambiano da due parti, e non si perdono se non si scrivono', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto), fusioni = [];
  const registra = (d, valore) => { d.voce = valore; d.m('sincVoce')({ nome: 'libreria', leggi: async () => d.voce, scrivi: async (v, letto) => { if (d.nega || JSON.stringify(letto) !== JSON.stringify(d.voce)) return false; d.voce = semplice(v); return true; }, unisci: (mio, altro) => { fusioni.push(1); return { ...altro, ...mio }; } }); };
  assert.throws(() => a.m('sincVoce')({ nome: 'Con Spazi' }), /minuscole/);
  assert.throws(() => a.m('sincVoce')({ nome: 'x', leggi() {} }), /manca scrivi/);
  registra(a, { sedia: 1 }); registra(b, null);
  await a.giro(); await b.giro();
  assert.deepEqual([b.voce, finto.nomi('voci')], [{ sedia: 1 }, ['/voci/libreria.json']]);
  b.voce = { tavolo: 2 }; await b.giro(); await a.giro();   // tolta la sedia, messo il tavolo: qui nessuno aveva toccato nulla
  assert.deepEqual([a.voce, fusioni.length], [{ tavolo: 2 }, 0]);
  a.voce = { ...a.voce, letto: 3 }; b.voce = { ...b.voce, armadio: 4 };
  await a.giro(); await b.giro(); await a.giro();
  assert.deepEqual([a.voce, b.voce, fusioni.length], [{ tavolo: 2, letto: 3, armadio: 4 }, { letto: 3, tavolo: 2, armadio: 4 }, 1]);
  a.voce = { solo: 'a' }; b.nega = true; await a.giro();
  await b.giro();
  assert.deepEqual(b.voce, { letto: 3, tavolo: 2, armadio: 4 });
  b.nega = false; await b.giro();
  assert.deepEqual(b.voce, { solo: 'a' });
  finto.partite.length = 0; niente(await a.giro()); niente(await b.giro());
  assert.equal(richieste(finto, /upload|download/), 0);
});
