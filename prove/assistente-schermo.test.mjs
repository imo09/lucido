// Prove a schermo dell'ASSISTENTE: Impostazioni con la chiave, pannello, proposta da accettare e rifiutare, allegati, tablet e telefono.
// Nessuna richiesta vera: nella pagina "fetch" è il servizio finto di assistente-banco.mjs, e ogni richiesta verso l'esterno fa fallire la prova.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, NOME, INDIRIZZO, finche, vai, riga, stato, esegui, tela, tinta, quieta, composta, scarico, avvisoIntero, svuotaAvvisi, senzaAvvio, pausa } from './banco.mjs';
import { servizioFinto } from './assistente-banco.mjs';

const CHIAVE = 'sk-ant-chiave-di-prova-0123456789', POSTO = NOME + '-assistente';
const finto = p => p.evaluate(`window.__s = (${servizioFinto.toString()})(); window.fetch = __s.fetch; 0`);
// rispondi(p, s => [...]): prepara le prossime risposte del servizio finto; la funzione gira nella pagina
const rispondi = (p, fn) => p.evaluate(`(() => { const s = __s; s.risposte.push(...(${fn.toString()})(s)); })()`);
const partite = p => p.evaluate(() => JSON.parse(JSON.stringify(__s.partite)));
const chiedi = async (p, testo) => { await p.fill('#ass-testo', testo); await p.press('#ass-testo', 'Enter'); await quieta(p); await finche(p, () => !assLavora); await tela(p); };
const filo = p => p.evaluate(() => [...document.querySelectorAll('#ass-filo > *')].map(n => n.className.replace('ass-', '') + ': ' + n.textContent.trim()));
const accendi = p => p.evaluate(([posto, chiave]) => { localStorage.setItem(posto, JSON.stringify({ chiave, acceso: true })); }, [POSTO, CHIAVE]);
// un'immagine vera, grande, con una trasparenza: serve a provare che parte rimpicciolita
const immagine = p => p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 3000; c.height = 1500; const x = c.getContext('2d'); x.fillRect(500, 200, 1500, 1000);
  const b = await new Promise(ok => c.toBlob(ok, 'image/png')); return [...new Uint8Array(await b.arrayBuffer())]; }).then(byte => Buffer.from(byte));
const sorveglia = contesto => { const fuori = []; contesto.on('request', r => { if (!r.url().startsWith(INDIRIZZO) && !/^(data|blob):/.test(r.url())) fuori.push(r.url()); }); return fuori; };

for (const tema of ['dark', 'light']) test('assistente su computer, tema ' + tema, async t => {
  const { p, contesto, chiudi } = await pagina({ tema }), fuori = sorveglia(contesto);
  p.setDefaultTimeout(6000);
  await finto(p);

  await t.test('spento in partenza: il pannello lo dice e porta alle Impostazioni; nessuna richiesta', async () => {
    assert.equal(await p.evaluate(() => assAttivo()), false);
    assert.equal(await p.locator('#pannello-assistente').isVisible(), false);
    await p.click('#azione-assistente');
    assert.deepEqual([await p.locator('#pannello-assistente').isVisible(), await p.getAttribute('#azione-assistente', 'aria-pressed'), await p.textContent('#ass-targa')], [true, 'true', 'Spento']);
    assert.deepEqual([await p.locator('#ass-spento').isVisible(), await p.locator('#ass-form').isVisible()], [true, false]);
    await composta(p, 'pannello spento');
    // dalla riga di comando: il comando c'è, ma da spento non manda nulla
    await riga(p, 'ASS', 'quanto misura la stanza');
    assert.match((await stato(p)).storia.join('\n'), /L'assistente è spento/);
    assert.equal((await partite(p)).length, 0);
    await p.click('#ass-chiudi');
    assert.deepEqual([await p.locator('#pannello-assistente').isVisible(), await p.getAttribute('#azione-assistente', 'aria-pressed')], [false, 'false']);
  });

  await t.test('Impostazioni: i passi, la chiave che si salva, si prova e non compare mai; l\'interruttore', async () => {
    await vai(p, 'impostazioni');
    assert.match(await p.textContent('#assistente summary'), /Spento/);
    assert.equal(await p.locator('#ass-passi li').count(), 6);
    assert.match(await p.textContent('#ass-passi'), /platform\.claude\.com.*Billing.*a consumo, ad Anthropic.*API keys.*Create key.*sk-ant-.*Salva la chiave.*Prova la chiave.*Accendi l'interruttore.*Togli/s);
    assert.equal(await p.getAttribute('#ass-console', 'href'), 'https://platform.claude.com');
    assert.ok(await p.evaluate(() => document.querySelector('#assistente').compareDocumentPosition(document.querySelector('footer.piede')) & Node.DOCUMENT_POSITION_FOLLOWING), 'la sezione sta prima del piede');
    await composta(p, 'assistente spento');
    await p.click('#ass-acceso');
    assert.match(await p.textContent('#ass-chiave-errore'), /Prima salva la chiave/);
    await p.click('#ass-salva-chiave');
    assert.match(await p.textContent('#ass-chiave-errore'), /Incolla/);
    await p.fill('[data-campo="ass-chiave"]', 'due parole');
    await p.click('#ass-salva-chiave');
    assert.match(await p.textContent('#ass-chiave-errore'), /senza spazi/);
    await composta(p, 'chiave sbagliata');
    // una ricarica a metà non lascia la chiave nella memoria di sessione
    await p.fill('[data-campo="ass-chiave"]', CHIAVE);
    await p.reload(); await senzaAvvio(p); await finto(p);
    assert.ok(!(await p.evaluate(() => JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage }))).includes(CHIAVE));
    await vai(p, 'impostazioni');
    assert.equal(await p.getAttribute('[data-campo="ass-chiave"]', 'type'), 'password');
    await p.fill('[data-campo="ass-chiave"]', ' ' + CHIAVE + ' ');
    await p.click('#ass-salva-chiave');
    await avvisoIntero(p, 'Chiave salvata'); await svuotaAvvisi(p);
    assert.match(await p.textContent('#assistente summary'), /Spento, chiave salvata/);
    assert.match(await p.textContent('#ass-chiave-coda'), /finisce con 6789$/);
    assert.equal(await p.evaluate(() => assAttivo()), false, 'salvare la chiave non accende');
    assert.ok(!(await p.content()).includes(CHIAVE) && !(await p.evaluate(() => JSON.stringify(D) + pacchetto(D, [W.doc]))).includes(CHIAVE));
    assert.deepEqual(await p.evaluate(c => Object.keys(localStorage).filter(k => localStorage[k].includes(c)), CHIAVE), [POSTO]);
    // prova: chiave rifiutata, poi accettata
    await rispondi(p, () => [{ stato: 401, corpo: { error: { type: 'authentication_error', message: 'invalid x-api-key' } } }]);
    await p.click('#ass-prova');
    await finche(p, () => /non è accettata/.test(document.getElementById('ass-chiave-errore').textContent));
    await composta(p, 'chiave non accettata');
    await rispondi(p, s => [{ intero: s.messaggio([], 'max_tokens', { input_tokens: 8, output_tokens: 16 }) }]);
    await p.click('#ass-prova');
    await avvisoIntero(p, 'La chiave funziona'); await svuotaAvvisi(p);
    assert.match(await p.textContent('#ass-uso'), /^1 richiesta: 8 gettoni letti, 16 scritti, meno di 0,01 \$$/);
    assert.deepEqual((await partite(p)).map(x => [x.intestazioni['x-api-key'], x.corpo.max_tokens]), [[CHIAVE, 16], [CHIAVE, 16]]);
    // modello e interruttore
    await p.click('#ass-modello-claude-sonnet-5-6');
    assert.match(await p.textContent('#ass-modello-scelto'), /Sonnet 5\.6/);
    await p.click('#ass-acceso');
    await avvisoIntero(p, 'Assistente acceso'); await svuotaAvvisi(p);
    assert.deepEqual([await p.getAttribute('#ass-acceso', 'aria-checked'), await p.evaluate(() => assAttivo())], ['true', true]);
    assert.match(await p.textContent('#assistente summary'), /Acceso/);
    await composta(p, 'assistente acceso');
    // la copia di sicurezza scaricata davvero non porta la chiave
    const copia = await scarico(p, () => p.click('#esporta'));
    assert.ok(copia.testo.includes('"disegni"') && !copia.testo.includes(CHIAVE) && !copia.testo.includes('sk-ant-'));
    await svuotaAvvisi(p);
    // la voce della Guida con i passi
    await vai(p, 'guida/assChiave');
    assert.match(await p.textContent('#guida-assChiave'), /platform\.claude\.com.*Billing.*API keys.*Salva la chiave.*Prova la chiave/s);
  });

  await t.test('una domanda di sola lettura ha risposta subito, senza proposta', async () => {
    await vai(p, '');
    await esegui(p, 'linea', { punti: [[0, 0], [8, 0], [8, 6], [0, 6]], chiudi: true, lucido: 'MURI' });
    await p.click('#azione-assistente');
    assert.deepEqual([await p.textContent('#ass-targa'), await p.locator('#ass-form').isVisible(), await p.evaluate(() => document.activeElement.id)], ['Pronto', true, 'ass-testo']);
    await esegui(p, 'zoom', { modo: 'estensioni' });
    await composta(p, 'pannello pronto');
    await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('leggi_misura', { da: [0, 0], a: [8, 0] })]) }, { messaggio: s.messaggio([s.testo('La parete a sud misura 8,00 m.')]) }]);
    await chiedi(p, 'quanto misura la parete a sud?');
    assert.deepEqual((await filo(p)).slice(0, 3), ['io: quanto misura la parete a sud?', 'comando: Misura', 'detto: La parete a sud misura 8,00 m.']);
    assert.match((await filo(p))[3], /^nota: 2 richieste al servizio, .* \$ \(stima\)$/);
    assert.deepEqual([await p.evaluate(() => W.registro.proposta), (await stato(p)).passi.length, await p.textContent('#ass-targa')], [null, 1, 'Pronto']);
    const corpo = (await partite(p)).at(-1).corpo;
    assert.deepEqual([corpo.model, corpo.stream, corpo.tools.some(s => s.name === 'guarda'), corpo.tools.some(s => s.name === 'allegato_sotto'), corpo.tools.some(s => s.name === 'assistente_assistente')], ['claude-sonnet-5-6', true, true, true, false]);
    await composta(p, 'risposta di sola lettura');
    // la stessa cosa dalla riga di comando: ASS, poi la richiesta
    await rispondi(p, s => [{ messaggio: s.messaggio([s.testo('Nove lucidi.')]) }]);
    await riga(p, 'ASS', 'quanti lucidi ci sono?');
    await quieta(p); await finche(p, () => !assLavora && document.querySelectorAll('#ass-filo .ass-detto').length === 2);
    assert.deepEqual((await filo(p)).slice(4, 6), ['io: quanti lucidi ci sono?', 'detto: Nove lucidi.']);
    assert.match((await stato(p)).storia.join('\n'), /Richiesta passata all'assistente/);
  });

  await t.test('una modifica diventa una proposta: si vede sul disegno e nel pannello; accettata è un solo passo', async () => {
    await rispondi(p, s => [{ messaggio: s.messaggio([s.testo('Preparo il tramezzo.'), s.uso('leggi_oggetti', { lucido: 'MURI' }), s.uso('disegna_linea', { punti: [[4, 0], [4, 6]], lucido: 'MURI-TRAMEZZI' }), s.uso('modifica_cancella', { oggetti: ['o13'] }),
      s.uso('disegna_cerchio', { centro: [2, 3], raggio: 0.5, lucido: 'ARREDI' }), s.uso('guarda', {}), s.uso('proposta_verifiche', { verifiche: ['i due vani misurano 24,00 m² l\'uno'] })]) },
    { messaggio: s.messaggio([s.testo('Ho preparato una proposta. Finché non la accetti il disegno resta com\'è.')]) }]);
    await chiedi(p, 'Dividi la stanza a metà con un tramezzo, togli la parete ovest e metti un tavolo tondo');
    // il disegno non è cambiato: quattro linee, un passo
    assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).passi.length, await p.textContent('#ass-targa')], [4, 1, 'Proposta in attesa']);
    const carta = await p.textContent('.ass-carta');
    assert.match(carta, /Proposta, 3 operazioni.*Aggiunge Linea su MURI-TRAMEZZI \(1\), Cerchio su ARREDI \(1\).*Toglie Linea su MURI \(1\).*Verifica: i due vani misurano 24,00 m² l'uno.*Accetta.*Rifiuta/s);
    // sul disegno: l'aggiunta nel colore della proposta, la rimozione nel suo, il resto com'era
    assert.deepEqual([await tinta(p, [4, 3], ['ink-nero', 'tavolo', 'proposta', 'rimozione']), await tinta(p, [0, 3], ['ink-nero', 'tavolo', 'proposta', 'rimozione']), await tinta(p, [8, 3], ['ink-nero', 'tavolo', 'proposta', 'rimozione'])], ['proposta', 'rimozione', 'ink-nero']);
    // trasparenza: i comandi dell'assistente nella storia della riga di comando
    const storia = (await stato(p)).storia.filter(r => r.startsWith('Assistente:'));
    assert.deepEqual(storia.map(r => r.split(' ').slice(0, 2).join(' ')), ['Assistente: L', 'Assistente: E', 'Assistente: C']);
    // lo strumento "guarda" ha rimandato al modello un'immagine vera
    const risultati = (await partite(p)).at(-1).corpo.messages.at(-1).content;
    const vista = risultati.find(r => Array.isArray(r.content));
    assert.match(vista.content[0].text, /^Immagine di \d+ x \d+ punti\. Mostra la zona da .* a .*, in metri: 1 metro sono [\d,]+ punti\. Tratteggiato/);
    assert.deepEqual([vista.content[1].type, vista.content[1].source.media_type, vista.content[1].source.data.slice(0, 5), vista.content[1].source.data.length > 1000], ['image', 'image/png', 'iVBOR', true]);
    await composta(p, 'proposta in attesa');
    // accetta dal pannello: un passo solo
    await p.click('#ass-accetta');
    await avvisoIntero(p, 'Proposta accettata'); await svuotaAvvisi(p);
    const dopo = await stato(p);
    assert.deepEqual([dopo.oggetti, dopo.passi.length, dopo.passi.at(-1), await p.textContent('#ass-targa')], [5, 2, 'Assistente: Dividi la stanza a metà con un tramezzo, togli la paret...', 'Pronto']);
    assert.match(await p.textContent('.ass-carta .ass-esito'), /^Accettata alle \d\d:\d\d\. Nel registro è un solo passo da annullare\.$/);
    assert.equal(await p.locator('#ass-accetta').count(), 0);
    await composta(p, 'proposta accettata');
    await p.keyboard.press('Control+z');
    assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).passi.length], [4, 1]);
  });

  await t.test('rifiutare lascia il disegno com\'era; si rifiuta anche dalla striscia sopra il disegno', async () => {
    const prima = await p.evaluate(() => JSON.stringify(W.doc.oggetti));
    await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('modifica_cancella', { oggetti: ['o10', 'o11'] })]) }, { messaggio: s.messaggio([s.testo('Tolgo due pareti.')]) }]);
    await chiedi(p, 'togli due pareti');
    assert.equal(await p.locator('#proposta').isVisible(), true);
    await p.click('#ass-rifiuta');
    await svuotaAvvisi(p);
    assert.match(await p.textContent('.ass-carta:last-of-type .ass-esito'), /^Rifiutata\. Nessuna modifica al disegno\.$/);
    assert.deepEqual([await p.evaluate(() => JSON.stringify(W.doc.oggetti)), (await stato(p)).passi.length, await p.evaluate(() => W.registro.proposta)], [prima, 1, null]);
    await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('modifica_cancella', { oggetti: ['o10'] })]) }, { messaggio: s.messaggio([s.testo('Una parete.')]) }]);
    await chiedi(p, 'togline una');
    await p.click('#proposta-rifiuta');
    await svuotaAvvisi(p);
    assert.match(await p.evaluate(() => [...document.querySelectorAll('.ass-carta .ass-esito')].at(-1).textContent), /^Rifiutata/);
    assert.equal(await p.evaluate(() => JSON.stringify(W.doc.oggetti)), prima);
  });

  await t.test('allegati: scelti, incollati, tolti; l\'immagine parte rimpicciolita, il PDF com\'è; un\'immagine può andare sotto il disegno', async () => {
    const png = await immagine(p);
    await p.setInputFiles('[data-scelta="ass-allegati"]', [{ name: 'schizzo.png', mimeType: 'image/png', buffer: png }, { name: 'pianta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 prova') }, { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('no') }]);
    await quieta(p);
    await avvisoIntero(p, 'Si allegano immagini e PDF'); await svuotaAvvisi(p);
    // incollata dagli appunti
    await p.evaluate(async byte => { const dati = new DataTransfer(); dati.items.add(new File([new Uint8Array(byte)], 'incollata.png', { type: 'image/png' }));
      document.getElementById('ass-testo').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dati, bubbles: true, cancelable: true })); }, [...png]);
    await quieta(p); await finche(p, () => document.querySelectorAll('#ass-allegati li').length === 3);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#ass-allegati li span')].map(s => s.textContent)), ['schizzo.png', 'pianta.pdf', 'incollata.png']);
    await composta(p, 'allegati pronti');
    await p.click('#ass-allegati li:last-child button');
    assert.equal(await p.locator('#ass-allegati li').count(), 2);
    // trascinata sul pannello
    await p.evaluate(byte => { const dati = new DataTransfer(); dati.items.add(new File([new Uint8Array(byte)], 'trascinata.png', { type: 'image/png' }));
      document.querySelector('.ass').dispatchEvent(new DragEvent('drop', { dataTransfer: dati, bubbles: true, cancelable: true })); }, [...png]);
    await quieta(p); await finche(p, () => document.querySelectorAll('#ass-allegati li').length === 3);
    await p.click('#ass-allegati li:last-child button');
    await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('allegato_sotto', { allegato: 1, larghezza: 12, pos: [0, 0], lucido: 'MURI' }), s.uso('allegato_sotto', { allegato: 2, larghezza: 12 }), s.uso('disegna_linea', { punti: [[0, 0], [12, 0]], lucido: 'MURI' })]) },
      { messaggio: s.messaggio([s.testo('Ho messo lo schizzo sotto il disegno e ricalcato la prima parete.')]) }]);
    await chiedi(p, 'ricalca questo schizzo: la parete in basso è lunga 12 m');
    const inviate = await partite(p), blocchi = inviate.at(-2).corpo.messages.findLast(m => m.role === 'user' && m.content.some(x => x.type === 'image')).content;
    assert.deepEqual(blocchi.map(x => x.type), ['document', 'image', 'text']);
    assert.deepEqual([blocchi[0].source.media_type, Buffer.from(blocchi[0].source.data, 'base64').toString(), blocchi[1].source.media_type, blocchi[1].source.data.slice(0, 4)], ['application/pdf', '%PDF-1.4 prova', 'image/jpeg', '/9j/']);
    assert.match(blocchi[2].text, /Allegato 1: schizzo\.png, immagine di 1568 x 784 punti\.\nAllegato 2: pianta\.pdf, documento PDF\.\nricalca questo schizzo/);
    assert.ok(!JSON.stringify(inviate.map(x => x.corpo)).includes(CHIAVE));
    const esiti = inviate.at(-1).corpo.messages.at(-1).content;
    // l'immagine va sotto con il comando SOTTOFONDO del modulo dei riferimenti; il PDF di prova non è un PDF vero e il lettore lo dice
    const messo = JSON.parse(esiti[0].content);
    assert.deepEqual([messo.ok, messo.genere, Math.round(messo.larghezza * 1e6) / 1e6, esiti[1].is_error, /non si legge/.test(esiti[1].content)], [true, 'immagine', 12, true, true], esiti[0].content);
    assert.match(await p.textContent('.ass-carta:last-of-type'), /Aggiunge Linea su MURI \(1\).*Inoltre 1 sottofondo/s);
    assert.deepEqual(await p.evaluate(async () => [W.doc.sottofondi.length, (await allegatiDi(W.doc.id)).length]), [0, 1]);
    await composta(p, 'proposta con sottofondo');
    await p.click('#ass-accetta'); await svuotaAvvisi(p); await tela(p);
    const sotto = await p.evaluate(async () => { const s = W.doc.sottofondi[0], a = await allegatoLeggi(s.allegato), tondo = n => Math.round(n * 1e6) / 1e6; return [W.doc.sottofondi.length, s.genere, s.nome, tondo(s.larghezza * s.scala), tondo(s.altezza * s.scala), docLucido(W.doc, s.lucido).nome, a.tipo, a.disegno === W.doc.id]; });
    assert.deepEqual(sotto, [1, 'immagine', 'schizzo.png', 12, 6, 'MURI', 'image/jpeg', true]);
    // un sottofondo proposto e rifiutato non lascia l'allegato in archivio
    await p.setInputFiles('[data-scelta="ass-allegati"]', [{ name: 'altro.png', mimeType: 'image/png', buffer: png }]);
    await quieta(p);
    await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('allegato_sotto', { allegato: 3, larghezza: 5 })]) }, { messaggio: s.messaggio([s.testo('Pronto.')]) }]);
    await chiedi(p, 'metti sotto anche questo');
    assert.equal(await p.evaluate(async () => (await allegatiDi(W.doc.id)).length), 2);
    await p.click('#ass-rifiuta'); await svuotaAvvisi(p);
    await finche(p, async () => (await allegatiDi(W.doc.id)).length === 1);
    assert.equal(await p.evaluate(() => W.doc.sottofondi.length), 1);
  });

  await t.test('errori e interruzione: detti a parole, la richiesta torna nel campo, nulla resta a metà', async () => {
    const voci = (await filo(p)).length;
    await rispondi(p, () => [{ stato: 402, corpo: { error: { type: 'billing_error', message: 'segreto' } } }]);
    await chiedi(p, 'una domanda');
    assert.match((await filo(p)).at(-1), /^errore: Credito finito o limite di spesa raggiunto/);
    assert.deepEqual([(await filo(p)).length, await p.inputValue('#ass-testo')], [voci + 1, 'una domanda']);
    await composta(p, 'errore del servizio');
    // la richiesta che non torna si ferma dal suo pulsante
    await rispondi(p, () => ['mai']);
    await p.press('#ass-testo', 'Enter');
    await finche(p, () => !!assLavora && !document.getElementById('ass-ferma').hidden);
    assert.deepEqual([await p.textContent('#ass-targa'), await p.locator('#ass-invia').isVisible()], ['Al lavoro', false]);
    await composta(p, 'al lavoro');
    await p.click('#ass-ferma');
    await finche(p, () => !assLavora);
    assert.match((await filo(p)).at(-1), /^errore: Richiesta interrotta\.$/);
    assert.equal(await p.evaluate(() => W.registro.proposta), null);
    // conversazione nuova: il filo si svuota, il disegno resta
    const oggetti = (await stato(p)).oggetti;
    await p.click('#ass-nuova');
    assert.deepEqual([(await filo(p)).map(v => v.split(':')[0]), (await stato(p)).oggetti], [['nota'], oggetti]);
  });

  await t.test('dopo una ricarica la chiave c\'è ancora e il pannello è chiuso; Togli la cancella e spegne', async () => {
    await p.reload(); await senzaAvvio(p); await finto(p);
    assert.deepEqual([await p.evaluate(() => assAttivo()), await p.locator('#pannello-assistente').isVisible()], [true, false]);
    await vai(p, 'impostazioni');
    await p.click('#ass-togli');
    await avvisoIntero(p, 'Chiave tolta');
    assert.deepEqual([await p.evaluate(() => assAttivo()), await p.evaluate(k => JSON.parse(localStorage.getItem(k)).chiave, POSTO)], [false, '']);
    assert.match(await p.textContent('#assistente summary'), /Spento$/);
    await p.click('.avviso .btn');
    assert.equal(await p.evaluate(() => assAttivo()), true, 'Annulla la rimette');
  });

  assert.deepEqual(fuori, [], 'nessuna richiesta è uscita dalla pagina');
  await chiudi();
});

test('assistente su telefono: pannello a tutto schermo, proposta con anteprima, dettatura', async t => {
  const { p, contesto, chiudi } = await pagina({ largo: 390, alto: 844, tocco: true }), fuori = sorveglia(contesto);
  p.setDefaultTimeout(6000);
  // un browser che offre la dettatura: qui risponde sempre le stesse parole
  await contesto.addInitScript(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { this.onresult({ results: [[{ transcript: 'sposta la porta di mezzo metro' }]] }); this.onend(); }, 20); } stop() { this.onend(); } }; });
  await accendi(p);
  await p.reload(); await senzaAvvio(p); await finto(p);
  await esegui(p, 'linea', { punti: [[0, 0], [8, 0], [8, 6], [0, 6]], chiudi: true, lucido: 'MURI' });
  await esegui(p, 'zoom', { modo: 'estensioni' });
  assert.equal(await p.evaluate(() => document.body.dataset.modo), 'telefono');
  // chiuso non ferma le dita sul disegno
  assert.equal(await p.evaluate(() => { const r = document.getElementById('area').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).id; }), 'tela-sopra');
  await composta(p, 'telefono, pannello chiuso');
  await p.tap('#ass-apri');
  const misure = await p.evaluate(() => { const r = document.getElementById('pannello-assistente').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width), document.getElementById('ass-apri').checkVisibility()]; });
  assert.deepEqual(misure, [0, 390, false]);
  assert.match((await filo(p))[0], /^nota: Scrivi o detta/);
  await composta(p, 'telefono, pannello aperto');
  // dettatura
  await p.tap('#ass-detta');
  await finche(p, () => document.getElementById('ass-testo').value === 'sposta la porta di mezzo metro');
  // da qui a mano non si disegna: l'assistente è l'unico modo di modificare
  assert.equal((await esegui(p, 'linea', { punti: [[0, 0], [1, 1]] }, 'tocco')).codice, 'vietato');
  await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('disegna_linea', { punti: [[4, 0], [4, 6]], lucido: 'MURI-TRAMEZZI' })]) }, { messaggio: s.messaggio([s.testo('Ecco la proposta. Il disegno non cambia finché non approvi.')]) }]);
  await chiedi(p, 'dividi la stanza a metà');
  assert.match((await partite(p))[0].corpo.messages[0].content.at(-1).text, /usa un tablet o un telefono/);
  const anteprima = await p.evaluate(async () => { const i = document.querySelector('.ass-anteprima'); await i.decode(); return [i.src.slice(0, 22), i.naturalWidth > 100, i.alt.length > 10]; });
  assert.deepEqual(anteprima, ['data:image/png;base64,', true, true]);
  assert.equal(await p.textContent('#ass-accetta'), 'Approva');
  await composta(p, 'telefono, proposta');
  await p.tap('#ass-accetta'); await svuotaAvvisi(p);
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).passi.length], [5, 2]);
  await composta(p, 'telefono, proposta approvata');
  await p.tap('#ass-chiudi');
  assert.equal(await p.locator('#pannello-assistente').isVisible(), false);
  assert.deepEqual(fuori, []);
  await chiudi();
});

test('assistente su tablet: il pannello sta a destra, sopra il disegno', async () => {
  const { p, chiudi } = await pagina({ largo: 820, alto: 1100, tocco: true, tema: 'light' });
  await accendi(p);
  await p.reload(); await senzaAvvio(p); await finto(p);
  assert.equal(await p.evaluate(() => document.body.dataset.modo), 'tablet');
  await p.tap('#ass-apri');
  assert.deepEqual(await p.evaluate(() => { const r = document.getElementById('pannello-assistente').getBoundingClientRect(); return [Math.round(r.right), Math.round(r.width)]; }), [820, 380]);
  await rispondi(p, s => [{ messaggio: s.messaggio([s.uso('disegna_cerchio', { centro: [2, 2], raggio: 1 })]) }, { messaggio: s.messaggio([s.testo('Un cerchio.')]) }]);
  await chiedi(p, 'un cerchio');
  await composta(p, 'tablet, proposta');
  await p.tap('#ass-rifiuta');
  assert.equal((await stato(p)).oggetti, 0);
  await chiudi();
});
