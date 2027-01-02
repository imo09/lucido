// Prove dell'ASSISTENTE senza browser: chiave, richiesta, strumenti generati dal registro, ciclo a più passi, proposta.
// Nessuna richiesta vera: al posto di fetch c'è il servizio finto di assistente-banco.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, depositoFinto, semplice } from './carica.mjs';
import { servizioFinto } from './assistente-banco.mjs';

const CHIAVE = 'sk-ant-chiave-di-prova-0123456789', POSTO = '{{NOME}}-assistente';
// banco({ acceso, chiave }) -> un disegno vuoto aperto, il servizio finto al posto della rete, la chiave nel suo posto
function banco({ acceso = true, chiave = CHIAVE } = {}) {
  const s = servizioFinto(), archivio = depositoFinto(chiave ? { [POSTO]: JSON.stringify({ chiave, acceso }) } : {});
  const b = banchetto({ localStorage: archivio, fetch: s.fetch, AbortController, setTimeout, clearTimeout, TextDecoder });
  const conv = b.m('assConversazione')(b.lavoro);
  return { ...b, s, archivio, conv, chiedi: (testo, allegati, ganci) => b.m('assChiedi')(conv, testo, allegati, ganci), stato: () => JSON.parse(archivio.getItem(POSTO)) };
}
const risultati = corpo => corpo.messages.at(-1).content.filter(x => x.type === 'tool_result');

test('spento in partenza: senza chiave o senza averlo acceso non parte nessuna richiesta', async () => {
  for (const caso of [{ chiave: '' }, { acceso: false }]) {
    const b = banco(caso);
    assert.equal(b.m('assAttivo')(), false);
    await assert.rejects(b.chiedi('quanti muri ci sono?'), e => e.codice === 'spento' && e.assistente);
    assert.equal(b.s.partite.length, 0);
    assert.deepEqual([b.conv.messaggi.length, b.lavoro.registro.proposta], [0, null]);
  }
  const b = banco({ chiave: '' }), stato = b.m('assStato')();
  assert.deepEqual([stato.chiave, stato.acceso, stato.richieste], ['', false, 0]);
  assert.equal(b.m('assCambia')({ acceso: true }), true);
  assert.equal(b.m('assAttivo')(), false, 'senza chiave non resta acceso');
  b.m('assCambia')({ chiave: CHIAVE, acceso: true });
  assert.equal(b.m('assAttivo')(), true);
  b.m('assCambia')({ chiave: '' });
  assert.equal(b.stato().acceso, false, 'togliere la chiave spegne');
  b.archivio.pieno = true;
  assert.equal(b.m('assCambia')({ chiave: CHIAVE }), false, 'se il browser non scrive, lo dice');
  assert.deepEqual([b.m('assChiaveBuona')(CHIAVE), b.m('assChiaveBuona')('due parole'), b.m('assChiaveBuona')('')], [true, false, false]);
});

test('gli strumenti nascono dal registro dei comandi: un comando nuovo arriva da solo', () => {
  const b = banco(), nomi = () => b.m('assStrumenti')({}).map(s => s.name);
  const linea = b.m('assStrumenti')({}).find(s => s.name === 'disegna_linea'), def = b.m('comandoTrova')('linea');
  assert.deepEqual(semplice(linea.input_schema), semplice(b.m('comandoSchema')(def)));
  assert.match(linea.description, /^Linea \(disegna\.linea, sigla L\): Disegna .*entra nella proposta/);
  assert.equal(linea.eager_input_streaming, true);
  for (const lettura of ['leggi_riassunto', 'leggi_lucidi', 'leggi_oggetti', 'leggi_misura', 'proposta_verifiche']) assert.ok(nomi().includes(lettura), lettura);
  assert.deepEqual([nomi().includes('guarda'), nomi().includes('allegato_sotto')], [false, false], 'senza pagina non si promette ciò che non c\'è');
  assert.ok(b.m('assStrumenti')({ guarda() {}, sottofondo() {} }).some(s => s.name === 'guarda'));
  for (const s of b.m('assStrumenti')({ guarda() {}, sottofondo() {} })) { assert.match(s.name, /^[a-zA-Z0-9_-]{1,64}$/); assert.ok(s.description.length > 20 && s.input_schema.type === 'object', s.name); }
  // un altro modulo registra i suoi comandi: compaiono senza toccare l'assistente; quelli di file e quelli che si escludono no
  const nuovo = (nome, altro) => b.m('comando')({ nome, sigla: nome.toUpperCase().slice(0, 4), titolo: 'Prova ' + nome, gruppo: 'disegna', parametri: { lato: { tipo: 'distanza', descrizione: 'Il lato' } },
    aiuto: { breve: 'Comando di prova.', passi: ['Scrivi il lato.'], esempio: nome.toUpperCase().slice(0, 4) + ' 1' }, esegui: () => ({}), ...altro });
  nuovo('quadrato'); nuovo('stampa', { gruppo: 'file' }); nuovo('segreto', { assistente: false });
  assert.deepEqual(['disegna_quadrato', 'file_stampa', 'disegna_segreto'].map(n => nomi().includes(n)), [true, false, false]);
});

test('la richiesta: indirizzo, intestazioni, forma del corpo; la chiave esce solo nella sua intestazione', async () => {
  const b = banco();
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.testo('Il disegno è vuoto.')]) });
  const esito = await b.chiedi('che cosa c\'è nel disegno?');
  const { indirizzo, intestazioni, corpo } = b.s.partite[0];
  assert.equal(indirizzo, 'https://api.anthropic.com/v1/messages');
  assert.deepEqual(intestazioni, { 'x-api-key': CHIAVE, 'anthropic-version': '2026-10-21', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' });
  assert.deepEqual(Object.keys(corpo).sort(), ['cache_control', 'max_tokens', 'messages', 'model', 'output_config', 'stream', 'system', 'tools']);
  assert.deepEqual([corpo.model, corpo.stream, corpo.output_config, corpo.cache_control], ['claude-sonnet-5-6', true, { effort: 'medium' }, { type: 'ephemeral' }]);
  assert.ok(!('temperature' in corpo) && !('thinking' in corpo) && !('tool_choice' in corpo), 'niente di ciò che questa versione rifiuta');
  assert.match(corpo.system, /proposta/i);
  assert.equal(corpo.messages.length, 1);
  assert.match(corpo.messages[0].content.at(-1).text, /^Stato: disegno "Prova", 0 oggetti, 9 lucidi, lucido corrente 0, scala 1:100\.\nche cosa c'è nel disegno\?$/);
  assert.ok(!JSON.stringify(corpo).includes(CHIAVE));
  assert.deepEqual([esito.testo, esito.giri, esito.proposta, esito.fermo, esito.errore], ['Il disegno è vuoto.', 1, null, '', null]);
  assert.deepEqual(semplice(b.conv.messaggi[1]), { role: 'assistant', content: [{ type: 'text', text: 'Il disegno è vuoto.' }] });
});

test('sola lettura: risponde subito, senza proposta e senza toccare il disegno', async () => {
  const b = banco();
  b.esegui('linea', { punti: [[0, 0], [4.4, 0], [4.4, 3]], lucido: 'MURI' });
  const prima = JSON.stringify(b.doc), passi = b.lavoro.registro.fatti.length;
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.testo('Leggo.'), b.s.uso('leggi_riassunto', {}), b.s.uso('leggi_oggetti', { lucido: 'MURI' }), b.s.uso('leggi_misura', { da: [0, 0], a: [4.4, 3] }), b.s.uso('leggi_misura', { punti: [[0, 0], [4, 0], [4, 3]] }), b.s.uso('leggi_lucidi', {}), b.s.uso('vista_zoom', { modo: 'estensioni' })]) },
    { messaggio: b.s.messaggio([b.s.testo('La diagonale misura 5,33 m.')]) });
  const esito = await b.chiedi('quanto misura la diagonale?');
  assert.deepEqual([esito.testo, esito.giri, esito.proposta, b.lavoro.registro.proposta], ['La diagonale misura 5,33 m.', 2, null, null]);
  assert.deepEqual([JSON.stringify(b.doc), b.lavoro.registro.fatti.length], [prima, passi]);
  const r = risultati(b.s.partite[1].corpo).map(x => JSON.parse(x.content));
  assert.equal(b.s.partite[1].corpo.messages.length, 3, 'tutti i risultati in un solo messaggio');
  assert.deepEqual([r[0].oggetti, r[0].perTipo, r[0].perLucido, r[0].ingombro, r[0].proposta], [2, { linea: 2 }, { MURI: 2 }, [0, 0, 4.4, 3], null]);
  assert.deepEqual([r[1].totale, r[1].oggetti[0].lucido, r[1].oggetti[0].da, r[1].oggetti[1].descrizione], [2, 'MURI', [0, 0], 'Linea su MURI, 3,00 m']);
  assert.deepEqual([r[2].distanza, r[2].dx, r[2].dy], [5.3254, 4.4, 3]);
  assert.deepEqual([r[3].area, r[3].perimetro], [6, 12]);
  assert.deepEqual([r[4].length, r[4].find(l => l.nome === 'MURI').oggetti], [9, 2]);
  assert.equal(r[5].ok, true, 'un comando di sola lettura del registro passa senza proposta');
  assert.deepEqual(semplice(esito.comandi).map(c => [c.nome, c.lettura]), [['leggi_riassunto', true], ['leggi_oggetti', true], ['leggi_misura', true], ['leggi_misura', true], ['leggi_lucidi', true], ['vista_zoom', true]]);
});

test('una risposta con più strumenti diventa UNA proposta; accettata vale un solo passo di annulla', async () => {
  const b = banco();
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.pensiero('ragiono'), b.s.testo('Preparo la stanza.'), b.s.uso('disegna_linea', { punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiudi: true, lucido: 'MURI' }), b.s.uso('disegna_cerchio', { centro: [2, 1.5], raggio: 0.5, lucido: 'ARREDI' }),
    b.s.uso('proposta_verifiche', { verifiche: ['il vano misura 12,00 m²'] })]) }, { messaggio: b.s.messaggio([b.s.testo('Ho preparato una stanza di 4 x 3 m con un tavolo tondo.')]) });
  const esito = await b.chiedi('disegna una stanza di 4 x 3 con un tavolo tondo al centro');
  // il disegno vero non è cambiato: tutto sta nella proposta
  assert.deepEqual([b.doc.oggetti.length, b.lavoro.registro.fatti.length], [0, 0]);
  const p = b.lavoro.registro.proposta;
  assert.deepEqual([p.stato, p.fonte, p.titolo, p.operazioni(), p.doc.oggetti.length], ['aperta', 'assistente', 'Assistente: disegna una stanza di 4 x 3 con un tavolo tondo al cent...', 5, 5]);
  assert.deepEqual(semplice(esito.proposta), { titolo: p.titolo, operazioni: 5, aggiunge: 'Linea su MURI (4), Cerchio su ARREDI (1)', toglie: '', cambia: '', altro: '', verifiche: ['il vano misura 12,00 m²'] });
  assert.deepEqual(semplice(esito.comandi).map(c => [c.testo, c.esito, c.errore]), [['L 0,00;0,00 4,00;0,00 4,00;3,00 0,00;3,00 sì MURI', '4 linee disegnate', ''], ['C 2,00;1,50 0,50 ARREDI', 'Cerchio di raggio 0,50 m', ''], ['proposta_verifiche', '', '']]);
  // trasparenza: ciò che l'assistente esegue compare nella storia della riga di comando
  assert.deepEqual(semplice(b.storia().filter(r => r.startsWith('assistente'))), ['assistente: L 0,00;0,00 4,00;0,00 4,00;3,00 0,00;3,00 sì l2', 'assistente: C 2,00;1,50 0,50 l6']);
  // il giro dopo riceve il messaggio del modello com'era (anche il ragionamento) e un risultato per ogni strumento
  const secondo = b.s.partite[1].corpo;
  assert.deepEqual(semplice(secondo.messages[1].content[0]), { type: 'thinking', thinking: 'ragiono', signature: 'firma-7' });
  assert.deepEqual(secondo.messages[1].content.map(x => x.type), ['thinking', 'text', 'tool_use', 'tool_use', 'tool_use']);
  assert.deepEqual(risultati(secondo).map(x => [x.tool_use_id, x.is_error]), secondo.messages[1].content.filter(x => x.type === 'tool_use').map(x => [x.id, undefined]));
  assert.deepEqual(JSON.parse(risultati(secondo)[0].content), { ok: true, messaggio: '4 linee disegnate', creati: ['o10', 'o11', 'o12', 'o13'] });
  // con la proposta in attesa a mano non si disegna
  assert.equal(b.esegui('linea', { punti: [[0, 0], [1, 1]] }).codice, 'vietato');
  // accettata: un passo solo, con il titolo della richiesta; un annulla riporta il disegno com'era
  const passo = p.accetta();
  assert.deepEqual([b.doc.oggetti.length, b.lavoro.registro.fatti.length, passo.nome, passo.fonte, b.lavoro.registro.proposta], [5, 1, p.titolo, 'assistente', null]);
  assert.equal(b.esegui('annulla', {}).ok, true);
  assert.deepEqual([b.doc.oggetti.length, b.lavoro.registro.fatti.length], [0, 0]);
});

test('proposta rifiutata: il disegno non è mai cambiato; una proposta rimasta vuota non resta in attesa', async () => {
  const b = banco();
  b.esegui('cerchio', { centro: [1, 1], raggio: 1 });
  const prima = JSON.stringify(b.doc);
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('modifica_cancella', { oggetti: ['o10'] }), b.s.uso('disegna_linea', { punti: [[0, 0], [2, 2]] })]) }, { messaggio: b.s.messaggio([b.s.testo('Fatto.')]) });
  const esito = await b.chiedi('togli il cerchio e metti una diagonale');
  assert.deepEqual([esito.proposta.aggiunge, esito.proposta.toglie, esito.proposta.operazioni], ['Linea su 0 (1)', 'Cerchio su 0 (1)', 2]);
  b.lavoro.registro.proposta.rifiuta();
  assert.deepEqual([JSON.stringify(b.doc), b.lavoro.registro.fatti.length, b.lavoro.registro.proposta], [prima, 1, null]);
  // comandi tutti sbagliati: gli errori tornano al modello a parole, e la proposta aperta per nulla si chiude da sola
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('disegna_linea', { punti: [[0, 0]] }), b.s.uso('disegna_cerchio', { centro: [0, 0], raggio: 1, lucido: 'NONESISTE' }), b.s.uso('inventato', {}), b.s.uso('modifica_annulla', {})]) }, { messaggio: b.s.messaggio([b.s.testo('Non ci sono riuscito.')]) });
  const male = await b.chiedi('riprova');
  assert.deepEqual([male.proposta, b.lavoro.registro.proposta, JSON.stringify(b.doc)], [null, null, prima]);
  const r = risultati(b.s.partite[3].corpo);
  assert.deepEqual(r.map(x => x.is_error), [true, true, true, true]);
  assert.match(r[0].content, /servono almeno 2 punti/); assert.match(r[1].content, /il lucido NONESISTE non esiste/); assert.match(r[2].content, /Strumento sconosciuto: inventato/); assert.match(r[3].content, /Niente da annullare/);
  assert.equal(b.lavoro.registro.fatti.length, 1, 'l\'annulla dell\'assistente non tocca i passi di chi disegna');
});

test('una seconda richiesta lavora sulla stessa proposta in attesa, e può togliere il suo ultimo comando', async () => {
  const b = banco();
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('disegna_linea', { punti: [[0, 0], [1, 0]] }), b.s.uso('disegna_linea', { punti: [[0, 1], [1, 1]] })]) }, { messaggio: b.s.messaggio([b.s.testo('Due linee.')]) });
  await b.chiedi('due linee');
  const p = b.lavoro.registro.proposta;
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('modifica_annulla', {}), b.s.uso('disegna_cerchio', { centro: [0, 0], raggio: 1 }), b.s.uso('leggi_riassunto', {})]) }, { messaggio: b.s.messaggio([b.s.testo('Corretto.')]) });
  const esito = await b.chiedi('la seconda linea no, metti un cerchio');
  assert.equal(b.lavoro.registro.proposta, p, 'la stessa proposta');
  assert.match(b.s.partite[2].corpo.messages.at(-1).content.at(-1).text, /C'è una proposta in attesa con 2 operazioni/);
  assert.deepEqual([esito.proposta.aggiunge, p.doc.oggetti.length, b.doc.oggetti.length], ['Linea su 0 (1), Cerchio su 0 (1)', 2, 0]);
  assert.deepEqual(JSON.parse(risultati(b.s.partite[3].corpo)[2].content).proposta, { operazioni: 2 }, 'le letture vedono il disegno con la proposta applicata');
  assert.equal(JSON.parse(risultati(b.s.partite[3].corpo)[2].content).oggetti, 2);
});

test('allegati: immagini e PDF entrano nella richiesta, numerati, prima del testo', async () => {
  const b = banco(), foto = { genere: 'immagine', tipo: 'image/jpeg', nome: 'schizzo.jpg', dati: 'AAAA', largo: 1200, alto: 800 }, pdf = { genere: 'pdf', nome: 'pianta.pdf', dati: 'JVBERi0=' };
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.testo('Sullo schizzo non c\'è nessuna misura: quanto è lunga la parete in basso?')]) });
  const esito = await b.chiedi('ricalca questa pianta', [foto, pdf]);
  const blocchi = b.s.partite[0].corpo.messages[0].content;
  assert.deepEqual(blocchi.map(x => x.type), ['document', 'image', 'text']);
  assert.deepEqual(blocchi[0], { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'JVBERi0=' } });
  assert.deepEqual(blocchi[1], { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } });
  assert.match(blocchi[2].text, /Allegato 1: schizzo\.jpg, immagine di 1200 x 800 punti\.\nAllegato 2: pianta\.pdf, documento PDF\.\nricalca questa pianta$/);
  assert.match(esito.testo, /quanto è lunga/);
  // solo allegati, senza parole
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.testo('Vedo.')]) });
  await b.chiedi('', [{ ...foto, nome: 'due.jpg' }]);
  assert.match(b.s.partite[1].corpo.messages.at(-1).content.at(-1).text, /Allegato 3: due\.jpg.*\nGuarda gli allegati/s);
  assert.match(b.m('ASS_ISTRUZIONI'), /Se la scala non si deduce.*chiedi una misura nota/);
});

test('guardare: l\'immagine resa dalla pagina torna al modello dentro il risultato dello strumento', async () => {
  const b = banco(), viste = [];
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('guarda', { zona: [0, 0, 5, 4] }), b.s.uso('guarda', { zona: [1, 2] })]) }, { messaggio: b.s.messaggio([b.s.testo('Visto.')]) });
  await b.chiedi('guarda il disegno', [], { guarda: async (conv, zona) => { viste.push(semplice(zona)); return { testo: 'Immagine di prova', immagine: 'iVBORw0=' }; } });
  assert.ok(b.s.partite[0].corpo.tools.some(s => s.name === 'guarda'));
  const r = risultati(b.s.partite[1].corpo);
  assert.deepEqual(r[0].content, [{ type: 'text', text: 'Immagine di prova' }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0=' } }]);
  assert.deepEqual([viste, r[1].is_error], [[{ x1: 0, y1: 0, x2: 5, y2: 4 }], true]);
});

test('la risposta a pezzi: eventi spezzati, argomenti a frammenti, JSON rotto, flusso troncato, risposta tutta insieme', async () => {
  const b = banco();
  // lettere accentate e virgolette negli argomenti, spezzate fra un pezzo e l'altro
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.testo('Più "città" è già qui: perché no?'), b.s.uso('lucidi_lucido', { azione: 'nuovo', nome: 'QUOTE-È' })]) }, { messaggio: b.s.messaggio([b.s.testo('Fatto.')]) });
  const esito = await b.chiedi('crea il lucido');
  assert.deepEqual([b.lavoro.registro.proposta.doc.lucidi.at(-1).nome, esito.proposta.altro], ['QUOTE-È', '1 lucido, 1 impostazione del disegno']);
  assert.equal(b.s.partite[1].corpo.messages[1].content[0].text, 'Più "città" è già qui: perché no?');
  b.lavoro.registro.proposta.rifiuta();
  // argomenti che non sono JSON: lo strumento non si esegue e il modello riceve ciò che ha scritto
  const rotto = { ...b.s.uso('disegna_linea', {}), grezzo: '{"punti": [[0,0],[1,' };
  b.s.risposte.push({ messaggio: b.s.messaggio([rotto]) }, { messaggio: b.s.messaggio([b.s.testo('Riprovo dopo.')]) });
  const due = await b.chiedi('una linea');
  const r = risultati(b.s.partite[3].corpo)[0];
  assert.deepEqual([r.is_error, JSON.parse(r.content), due.proposta], [true, { INVALID_JSON: '{"punti": [[0,0],[1,' }, null]);
  assert.deepEqual(b.s.partite[3].corpo.messages.at(-2).content[0].input, {});
  // il flusso che si chiude a metà, un errore a flusso partito, una risposta tagliata con uno strumento dentro: nessuno strumento viene eseguito
  const lungo = b.conv.messaggi.length;
  for (const [risposta, codice] of [[{ tronco: b.s.messaggio([b.s.uso('disegna_linea', { punti: [[0, 0], [1, 1]] })]) }, 'rete'], [{ guasto: { type: 'overloaded_error', message: 'x' } }, 'carico'],
    [{ messaggio: b.s.messaggio([b.s.uso('disegna_linea', { punti: [[0, 0], [1, 1]] })], 'max_tokens') }, 'lunga'], [{ messaggio: b.s.messaggio([b.s.testo('No.')], 'refusal') }, 'rifiuto']]) {
    b.s.risposte.push(risposta);
    await assert.rejects(b.chiedi('ancora'), e => e.codice === codice, codice);
    assert.deepEqual([b.conv.messaggi.length, b.lavoro.registro.proposta, b.doc.oggetti.length], [lungo, null, 0], codice + ': la conversazione torna com\'era');
  }
  // un servizio che risponde tutto insieme si legge lo stesso
  b.s.risposte.push({ intero: b.s.messaggio([b.s.uso('disegna_cerchio', { centro: [0, 0], raggio: 2 })]) }, { intero: b.s.messaggio([b.s.testo('Cerchio pronto.')]) });
  const tre = await b.chiedi('un cerchio');
  assert.deepEqual([tre.testo, tre.proposta.aggiunge], ['Cerchio pronto.', 'Cerchio su 0 (1)']);
});

test('errori leggibili: chiave, credito, limite, rete, interruzione; mai la chiave né il testo del servizio', async () => {
  const b = banco(), casi = [[{ stato: 401, corpo: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key ' + CHIAVE } } }, 'chiave', /non è accettata/],
    [{ stato: 402, corpo: { error: { type: 'billing_error', message: 'segreto' } } }, 'credito', /Credito finito/], [{ stato: 429, corpo: { error: { type: 'rate_limit_error', message: 'segreto' } } }, 'limite', /Troppe richieste/],
    [{ stato: 429, corpo: { error: { type: 'rate_limit_error', details: { error_code: 'enforced_spend_limit_reached' } } } }, 'credito', /limite di spesa/], [{ stato: 403, corpo: {} }, 'permesso', /modello scelto/],
    [{ stato: 404, corpo: { error: { type: 'not_found_error' } } }, 'modello', /scegline un altro/], [{ stato: 413 }, 'grande', /troppo grande/], [{ stato: 400, corpo: { error: { type: 'invalid_request_error', message: 'segreto' } } }, 'richiesta', /non accettata/],
    [{ stato: 529, corpo: { error: { type: 'overloaded_error' } } }, 'carico', /sovraccarico/], [{ stato: 500 }, 'carico', /riprova fra poco/], ['rete', 'rete', /non si raggiunge/], [{ intero: { ciao: 1 } }, 'illeggibile', /non è come dovrebbe/]];
  for (const [risposta, codice, parole] of casi) {
    b.s.risposte.push(risposta);
    await assert.rejects(b.chiedi('prova'), e => { assert.equal(e.codice, codice); assert.match(e.message, parole); assert.ok(!e.message.includes(CHIAVE) && !e.message.includes('segreto')); return true; });
    assert.equal(b.conv.messaggi.length, 0);
  }
  // interruzione: la richiesta in volo si ferma
  const comando = new AbortController();
  b.s.risposte.push('mai');
  const attesa = assert.rejects(b.chiedi('aspetta', [], { segnale: comando.signal }), e => e.codice === 'interrotta');
  comando.abort(); await attesa;
  // un errore dopo un giro riuscito: ciò che era pronto resta nella proposta, e l'esito lo dice
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('disegna_linea', { punti: [[0, 0], [1, 0]] })]) }, { stato: 529, corpo: { error: { type: 'overloaded_error' } } });
  const esito = await b.chiedi('una linea');
  assert.deepEqual([esito.errore.codice, esito.proposta.operazioni, esito.giri, b.conv.messaggi.length], ['carico', 1, 1, 3]);
  // la richiesta dopo si accoda ai risultati rimasti: i messaggi restano alternati
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.testo('Eccomi.')]) });
  await b.chiedi('continua');
  const ultimi = b.s.partite.at(-1).corpo.messages;
  assert.deepEqual([ultimi.map(m => m.role), ultimi[2].content.map(x => x.type)], [['user', 'assistant', 'user'], ['tool_result', 'text']]);
  assert.equal(b.stato().richieste, 2, 'si contano solo le richieste riuscite');
});

test('ciclo con limite: dopo 12 giri si ferma e lo dice', async () => {
  const b = banco();
  for (let i = 0; i < 20; i++) b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('leggi_lucidi', {})]) });
  const esito = await b.chiedi('gira');
  assert.deepEqual([esito.fermo, esito.giri, b.s.partite.length, b.m('ASS_LIMITI').giri], ['giri', 12, 12, 12]);
});

test('spesa: la stima viene dai gettoni dichiarati e si somma sul dispositivo', async () => {
  const b = banco();
  assert.equal(b.m('assSpesa')('claude-opus-5-6', { input_tokens: 1e6, output_tokens: 1e6 }), 24);
  assert.equal(b.m('assSpesa')('claude-sonnet-5-6', { input_tokens: 1000, cache_read_input_tokens: 10000, cache_creation_input_tokens: 2000, output_tokens: 500 }), (1000 * 2 + 2000 * 2.5 + 10000 * 0.1 + 500 * 10) / 1e6);
  assert.equal(b.m('assSpesa')('sconosciuto', { input_tokens: 5 }), null);
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('leggi_lucidi', {})], 'tool_use', { input_tokens: 3000, cache_read_input_tokens: 500, output_tokens: 100 }) }, { messaggio: b.s.messaggio([b.s.testo('Nove lucidi.')], 'end_turn', { input_tokens: 4000, output_tokens: 50 }) });
  const esito = await b.chiedi('quanti lucidi?');
  assert.deepEqual([semplice(esito.uso), Math.round(esito.spesa * 1e6)], [{ input_tokens: 7500, output_tokens: 150 }, 3000 * 2 + 500 * 0.1 + 100 * 10 + 4000 * 2 + 50 * 10]);
  const s = b.m('assStato')();
  assert.deepEqual([s.richieste, s.entrati, s.usciti, Math.round(s.spesa * 1e6)], [2, 7500, 150, 15550]);
  // la prova della chiave: una richiesta minima, che parte anche da spento
  const spento = banco({ acceso: false });
  spento.s.risposte.push({ intero: spento.s.messaggio([], 'max_tokens', { input_tokens: 8, output_tokens: 16 }) });
  assert.equal(await spento.m('assProva')(), true);
  assert.deepEqual(spento.s.partite[0].corpo, { model: 'claude-sonnet-5-6', max_tokens: 16, messages: [{ role: 'user', content: 'ok' }] });
  assert.deepEqual([spento.stato().acceso, spento.stato().richieste], [false, 1], 'provare non accende');
  spento.s.risposte.push({ stato: 401, corpo: { error: { type: 'authentication_error' } } });
  await assert.rejects(spento.m('assProva')(), e => e.codice === 'chiave');
});

test('la chiave non finisce mai nei disegni, nei file esportati, nella copia di sicurezza, nella conversazione', async () => {
  const b = banco();
  b.s.risposte.push({ messaggio: b.s.messaggio([b.s.uso('disegna_linea', { punti: [[0, 0], [1, 0]] })]) }, { messaggio: b.s.messaggio([b.s.testo('Fatto.')]) });
  await b.chiedi('una linea');
  b.lavoro.registro.proposta.accetta();
  const dati = b.m('datiNuovi')(), file = await b.m('formatoScrivi')('lucido', b.doc);
  const copia = b.m('pacchetto')(dati, [b.doc]);
  for (const [dove, testo] of [['copia di sicurezza', copia], ['file del disegno', file.contenuto], ['preferenze', JSON.stringify(dati)], ['conversazione', JSON.stringify(b.conv.messaggi)], ['storia', b.storia().join('\n')], ['registro', JSON.stringify(b.lavoro.registro.fatti)],
    ['corpi delle richieste', JSON.stringify(b.s.partite.map(p => p.corpo))]]) assert.ok(!testo.includes(CHIAVE) && !testo.includes('sk-ant-'), dove);
  assert.deepEqual([...b.archivio.mappa.keys()].filter(k => b.archivio.mappa.get(k).includes(CHIAVE)), [POSTO], 'sta in un posto solo');
  assert.ok(b.m('apriPacchetto')(copia).disegni.length === 1);
});

test('strumenti a richiesta: sempre presenti pochi, gli altri rimandati e interi; un comando nuovo entra nell\'elenco da solo', () => {
  const b = banco(), tutti = () => b.m('assStrumenti')({ guarda() {}, sottofondo() {} }), s = tutti(), rimandati = s.filter(x => x.defer_loading), sempre = s.filter(x => !x.defer_loading);
  const nomi = new Set(s.map(x => x.name));
  for (const nome of b.m('ASS_SEMPRE')) assert.ok(nomi.has(nome), nome + ' è ancora un comando');
  assert.equal(rimandati.length + b.m('ASS_SEMPRE').size, b.m('comandiElenco')().filter(b.m('assComandoAmmesso')).length);
  assert.ok(sempre.some(x => x.name === 'cerca_strumenti') && rimandati.length > sempre.length);
  // un rimando vale solo verso uno strumento che il modello ha; chi si carica dopo non rimanda a nessuno
  assert.equal(rimandati.some(x => JSON.stringify(x).includes('Come in ')), false);
  for (const x of sempre) for (const [, verso] of JSON.stringify(x).matchAll(/Come in ([a-z_]+)/g)) assert.ok(sempre.some(y => y.name === verso), x.name + ' rimanda a ' + verso);
  const elenco = () => tutti().find(x => x.name === 'cerca_strumenti').description;
  assert.match(elenco(), /edilizia: [^;]*tetto/);
  b.m('comando')({ nome: 'quadrato', sigla: 'QUAD', titolo: 'Quadrato', gruppo: 'disegna', parametri: { lato: { tipo: 'distanza', descrizione: 'Il lato' } }, aiuto: { breve: 'Comando di prova.', passi: ['Scrivi il lato.'], esempio: 'QUAD 1' }, esegui: () => ({}) });
  assert.match(elenco(), /disegna: [^;]*quadrato/);
  assert.equal(tutti().find(x => x.name === 'disegna_quadrato').defer_loading, true);
});

test('la ricerca degli strumenti: per nome, a parole italiane, senza ridare ciò che il modello ha già', () => {
  const b = banco(), cerca = dati => { const r = b.m('assCerca')(b.conv, dati); return typeof r === 'string' ? r : semplice(r).map(x => { assert.equal(x.type, 'tool_reference'); return x.tool_name; }); };
  assert.deepEqual(cerca({ nomi: ['edilizia_tetto', 'edilizia.solaio', 'TR', 'disegna_linea'] }), ['edilizia_tetto', 'edilizia_solaio', 'modifica_taglia']);
  for (const [parole, atteso] of [['tetto a falde', 'edilizia_tetto'], ['tagliare una linea', 'modifica_taglia'], ['quota di un angolo', 'annota_quotaangolo'], ['pilastri', 'edilizia_pilastro'], ['sezione e prospetto', 'edilizia_vista'],
    ['tratteggi', 'disegna_tratteggio'], ['impaginare la tavola', 'tavole_tavola'], ['ritagliare il PDF', 'sottofondi_sottofondo_ritaglia'], ['scala a gradini', 'edilizia_scalagradini'], ['specchiare', 'modifica_specchia']]) assert.equal(cerca({ cerca: parole })[0], atteso, parole);
  assert.ok(cerca({ cerca: 'linea quota muro testo tavola' }).length <= b.m('ASS_TROVATI'));
  assert.match(cerca({ nomi: ['disegna_linea'] }), /^Li hai già, chiamali: disegna_linea/);
  assert.match(cerca({ cerca: 'xyzxyz' }), /^Nessun comando/);
  assert.equal(cerca({ nomi: ['file_stampa'] }).includes('file_stampa'), false, 'i gesti di chi usa l\'app restano fuori');
  assert.throws(() => cerca({}), /nomi/);
});

test('un giro con la ricerca: il servizio riceve i riferimenti, poi il comando caricato si esegue; non si carica due volte', async () => {
  const b = banco(), s = b.s, tetto = { nomi: ['modifica_specchia', 'disegna_arco'] };
  s.risposte.push({ messaggio: s.messaggio([s.uso('cerca_strumenti', tetto)]) }, { messaggio: s.messaggio([s.uso('disegna_arco', { modo: 'tre-punti', punti: [[0, 0], [1, 1], [2, 0]] }), s.uso('cerca_strumenti', tetto)]) }, { messaggio: s.messaggio([s.testo('Fatto.')]) });
  const esito = await b.chiedi('un arco');
  assert.deepEqual(semplice(risultati(s.partite[1].corpo)[0].content), [{ type: 'tool_reference', tool_name: 'modifica_specchia' }, { type: 'tool_reference', tool_name: 'disegna_arco' }]);
  const poi = risultati(s.partite[2].corpo);
  assert.deepEqual([JSON.parse(poi[0].content).ok, /^Li hai già/.test(poi[1].content)], [true, true]);
  assert.deepEqual(semplice(esito.comandi).map(c => [c.lettura, c.errore]), [[true, ''], [false, ''], [true, '']]);
  assert.equal(esito.proposta.operazioni, 1);
  // gli strumenti non cambiano da un giro all'altro: la memoria del servizio e il ragionamento restano validi
  assert.equal(JSON.stringify(s.partite[0].corpo.tools), JSON.stringify(s.partite[2].corpo.tools));
});

test('conversazione ripresa dopo un aggiornamento: via il ragionamento e i riferimenti a comandi spariti; se nulla è cambiato resta com\'era', async () => {
  const b = banco(), s = b.s;
  s.risposte.push({ messaggio: s.messaggio([s.pensiero('ragiono'), s.uso('cerca_strumenti', { nomi: ['edilizia_tetto', 'edilizia_solaio'] })]) }, { messaggio: s.messaggio([s.pensiero('ancora'), s.testo('Pronto.')]) }, { messaggio: s.messaggio([s.testo('Uno.')]) }, { messaggio: s.messaggio([s.testo('Due.')]) });
  await b.chiedi('prepara');
  await b.chiedi('avanti');
  assert.equal(s.partite[2].corpo.messages.flatMap(m => m.content).filter(x => x.type === 'thinking').length, 2, 'stessa versione: il ragionamento resta');
  b.conv.impronta = 'di prima';
  b.conv.messaggi[2].content[0].content[0].tool_name = 'edilizia_sparito';
  await b.chiedi('ancora');
  const messaggi = semplice(s.partite[3].corpo.messages);
  assert.equal(messaggi.flatMap(m => m.content).some(x => x.type === 'thinking'), false);
  assert.deepEqual(messaggi[2].content[0].content, [{ type: 'tool_reference', tool_name: 'edilizia_solaio' }]);
  assert.ok(messaggi.every(m => m.content.length));
});
