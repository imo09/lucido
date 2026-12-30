// Prova d'insieme a schermo, a 1440 x 900: una seduta di lavoro che attraversa tutti i moduli sullo stesso disegno.
// Muri, una porta con il mouse, un blocco dalla Libreria, una quota; riquadri a finestra e a interseca, filtro, sposta, annulla;
// la Guida aperta dal suggerimento di un pulsante; un'immagine sotto il disegno portata in scala; una proposta dell'assistente
// (servizio finto: nessuna richiesta vera) che usa comandi di più moduli, accettata in un solo passo di annulla; esporta e
// reimporta in DXF, e il DXF collegato come riferimento; alla fine si ricarica e c'è tutto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pagina, NOME, INDIRIZZO, finche, vai, riga, stato, oggetti, clicDisegno, trascinaDisegno, schermoDi, salvato, tela, quieta, composta, svuotaAvvisi, senzaAvvio, pausa } from './banco.mjs';
import { servizioFinto } from './assistente-banco.mjs';

const conta = elenco => elenco.reduce((c, o) => { c[o.tipo] = (c[o.tipo] || 0) + 1; return c; }, {});
const tipi = async p => conta(await oggetti(p));
const voce = (p, testo) => p.click(`.menu button:has-text("${testo}")`);
const sottofondoPronto = (p, quanti) => finche(p, n => inCorso === 0 && W.doc.sottofondi.length === n && W.doc.sottofondi.every(s => { const c = rifContenuto(s); return c && c.stato === 'pronto'; }), quanti, 20000);
async function scegliSottofondo(p, file) {
  await p.click('#sottofondo-nuovo');
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), voce(p, 'Immagine, PDF o file di disegno')]);
  await scelta.setFiles(file);
}

test('una seduta intera: disegno, libreria, selezione, Guida, sottofondo, assistente, DXF; dopo la ricarica c\'è tutto', async t => {
  const { p, contesto, chiudi } = await pagina(), fuori = [];
  contesto.on('request', r => { if (!r.url().startsWith(INDIRIZZO) && !/^(data|blob):/.test(r.url())) fuori.push(r.url()); });
  p.setDefaultTimeout(8000);

  await t.test('muri dalla riga di comando, una porta con il mouse, un blocco dalla Libreria, una quota', async () => {
    await riga(p, 'MU 0;0 8;0 8;5 0;5 C');
    assert.deepEqual([await tipi(p), (await stato(p)).passi.at(-1)], [{ muro: 4 }, 'Muro']);
    await riga(p, 'Z E'); await tela(p);
    // la porta: lo strumento dalla tavolozza, un clic sul muro in basso, uno dalla parte in cui apre
    await p.click('#strumento-porta');
    await clicDisegno(p, [2, 0]); await clicDisegno(p, [2.3, 1]);
    await p.keyboard.press('Escape');
    const porta = (await oggetti(p)).find(o => o.tipo === 'porta');
    assert.ok(porta && porta.muro === (await oggetti(p))[0].id && Math.abs(porta.pos[1]) < 1e-9, 'la porta sta nel muro in basso: ' + JSON.stringify(porta));
    // un blocco dalla Libreria: il pannello si apre dalla barra, la miniatura avvia INSERISCI, un clic lo posa
    await p.click('#azione-libreria');
    await p.fill('#lib-cerca', 'tavolo');
    const blocco = await p.evaluate(() => document.querySelector('.lib-voce').dataset.blocco);
    await p.click('.lib-voce');
    assert.equal((await stato(p)).comando, 'inserisci');
    await riga(p, 'Libero');
    await clicDisegno(p, [6, 3.5]);
    await p.keyboard.press('Escape');
    const messo = (await oggetti(p)).find(o => o.tipo === 'inserimento');
    assert.deepEqual([messo && messo.blocco, await p.evaluate(n => !!W.doc.blocchi[n] && W.doc.blocchi[n].libreria, blocco)], [blocco, true]);
    await p.click('#lib-chiudi');
    // la quota del lato lungo, sul suo lucido
    await riga(p, 'DIM 0;0 8;0 4;-1');
    await p.keyboard.press('Escape');
    assert.deepEqual(await tipi(p), { muro: 4, porta: 1, inserimento: 1, quota: 1 });
    await composta(p, 'area di lavoro con tutti i moduli');
  });

  await t.test('riquadro a finestra e a interseca, filtro, sposta con la selezione già fatta, annulla', async () => {
    await riga(p, 'C 2;2,5 0,3'); await riga(p, 'C 4;2,5 0,3'); await riga(p, 'L 1;1,5 5;1,5', '');
    const id = async (tipo, n = 0) => (await oggetti(p)).filter(o => o.tipo === tipo)[n].id;
    const [c1, c2, linea] = [await id('cerchio', 0), await id('cerchio', 1), await id('linea')];
    // finestra, da sinistra a destra: solo ciò che sta tutto dentro
    await trascinaDisegno(p, [1.5, 1.9], [4.6, 3.1]);
    assert.deepEqual([(await stato(p)).selezione.sort(), (await stato(p)).storia.at(-1)], [[c1, c2].sort(), 'Finestra: 2 cerchi']);
    // interseca, da destra a sinistra: tutto ciò che il riquadro tocca
    await trascinaDisegno(p, [4.6, 3.1], [3.9, 1.2]);
    assert.deepEqual([(await stato(p)).selezione.sort(), (await stato(p)).storia.at(-1)], [[c2, linea].sort(), 'Interseca: 1 cerchio, 1 linea']);
    // il filtro nel pannello Proprietà tiene i cerchi
    assert.equal(await p.textContent('#filtro-conteggio'), '1 cerchio, 1 linea');
    await p.click('#filtro-tieni-tipo-cerchio');
    assert.deepEqual((await stato(p)).selezione, [c2]);
    // SPOSTA usa la selezione che trova; è un passo solo, e si annulla
    await riga(p, 'M 0;0 0;0,5');
    assert.deepEqual([(await oggetti(p)).find(o => o.id === c2).centro, (await stato(p)).passi.at(-1), (await stato(p)).comando], [[4, 3], 'Sposta', '']);
    await p.keyboard.press('Control+z');
    assert.deepEqual((await oggetti(p)).find(o => o.id === c2).centro, [4, 2.5]);
    await p.keyboard.press('Escape');
    assert.deepEqual((await stato(p)).selezione, []);
  });

  await t.test('la Guida si apre dal suggerimento di un pulsante, sulla voce del suo comando', async () => {
    await p.hover('#strumento-muro');
    await finche(p, () => document.getElementById('sugg') && document.querySelector('#sugg .sugg-titolo').textContent === 'Muro');
    assert.equal(await p.getAttribute('#sugg a', 'href'), '#guida/comando-muro');
    await p.keyboard.press('F1');
    await finche(p, () => location.hash === '#guida/comando-muro' && document.getElementById('guida-comando-muro').open);
    // la Guida è quella completa, con i capitoli e le voci dei moduli
    const guida = await p.evaluate(() => ({ capitoli: document.querySelectorAll('.gd-capitolo').length, voci: ['riquadri', 'filtro', 'agganci', 'formati', 'stampa', 'libreria', 'edilizia', 'sottofondi', 'assistente', 'assChiave', 'comando-importa', 'comando-sottofondo-scala', 'comando-assistente'].filter(v => !document.getElementById('guida-' + v)),
      attesa: document.getElementById('vista').textContent.match(/arriva(no)? con il (suo )?modulo|non è ancora in questa versione/g) }));
    assert.deepEqual([guida.capitoli >= 15, guida.voci, guida.attesa], [true, [], null]);
    await vai(p, '');
  });

  await t.test('un\'immagine sotto il disegno, portata in scala con due punti e una misura', async () => {
    const png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d'); x.fillStyle = 'white'; x.fillRect(0, 0, 800, 600); x.fillStyle = 'black'; x.fillRect(100, 300, 440, 20);
      return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    await scegliSottofondo(p, { name: 'rilievo.png', mimeType: 'image/png', buffer: png });
    await sottofondoPronto(p, 1); await svuotaAvvisi(p);
    // i due capi della "parete" dell'immagine, lunga 440 pixel, valgono 4,40 m
    const capi = await p.evaluate(() => { const s = W.doc.sottofondi[0], k = s.larghezza / 800; return [[100, 290], [540, 290]].map(q => matPunto(sottofondoMatrice(s), [q[0] * k, (600 - q[1]) * k])); });
    await riga(p, `SFS ${capi[0].join(';')} ${capi[1].join(';')} 4,40`);
    const s = await p.evaluate(() => { const s = W.doc.sottofondi[0]; return [s.genere, s.nome, Math.round(s.larghezza * s.scala * 1000) / 1000, docLucido(W.doc, s.lucido).nome, document.querySelectorAll('#pannello-sottofondi [data-sottofondo]').length]; });
    assert.deepEqual(s.slice(0, 4), ['immagine', 'rilievo.png', 8, 'SOTTOFONDI'], 'ottocento pixel a un centesimo di metro l\'uno');
    await composta(p, 'pannello Sottofondi con un\'immagine');
  });

  await t.test('assistente: una proposta con comandi di più moduli, accettata in un solo passo di annulla', async () => {
    await p.evaluate(posto => { localStorage.setItem(posto, JSON.stringify({ chiave: 'sk-ant-chiave-di-prova-0123456789', acceso: true })); }, NOME + '-assistente');
    await p.evaluate(`window.__s = (${servizioFinto.toString()})(); window.fetch = __s.fetch; 0`);
    const prima = await stato(p), cerchio = (await oggetti(p)).find(o => o.tipo === 'cerchio').id;
    await p.evaluate(c => { const s = __s; s.risposte.push(
      { messaggio: s.messaggio([s.testo('Guardo i vani.'), s.uso('interroga_vani', {})]) },
      { messaggio: s.messaggio([
        s.uso('edilizia_muro', { punti: [[4, 0.15], [4, 4.85]], spessore: 0.1, lucido: 'MURI-TRAMEZZI' }),
        s.uso('blocchi_inserisci', { blocco: 'LAVABO', punto: [7, 4], lucido: 'IMPIANTI' }),
        s.uso('annota_quota', { da: [0, 5], a: [4, 5], linea: [2, 6], lucido: 'QUOTE' }),
        s.uso('disegna_rettangolo', { da: [0.5, 0.5], a: [1.5, 1.2], lucido: 'ARREDI' }),
        s.uso('modifica_proprieta', { oggetti: [c], colore: 'rosso' }),
        s.uso('sottofondi_sottofondo_imposta', { opacita: 30 }),
        s.uso('proposta_verifiche', { verifiche: ['il tramezzo divide il vano in due'] })]) },
      { messaggio: s.messaggio([s.testo('Ho diviso la stanza con un tramezzo e messo un lavabo.')]) }); }, cerchio);
    await p.click('#azione-assistente');
    assert.equal(await p.evaluate(() => assAttivo()), true);
    await p.fill('#ass-testo', 'dividi la stanza a metà e metti un lavabo');
    await p.press('#ass-testo', 'Enter');
    await quieta(p); await finche(p, () => !assLavora); await tela(p);
    const partite = await p.evaluate(() => JSON.parse(JSON.stringify(__s.partite)));
    assert.equal(partite.length, 3);
    // gli strumenti dati al modello: i comandi di tutti i moduli, nati dal registro, con nomi che il servizio accetta
    const nomi = partite[0].corpo.tools.map(s => s.name);
    for (const atteso of ['disegna_linea', 'annota_quota', 'modifica_sposta', 'modifica_proprieta', 'selezione_filtro', 'edilizia_muro', 'blocchi_inserisci', 'interroga_vani', 'sottofondi_sottofondo_scala', 'aiuto_guida', 'allegato_sotto', 'guarda']) assert.ok(nomi.includes(atteso), atteso);
    assert.deepEqual([nomi.filter(n => !/^[a-zA-Z0-9_-]{1,64}$/.test(n)), nomi.filter(n => /^(file|assistente)_/.test(n)), new Set(nomi).size], [[], [], nomi.length]);
    // la lettura dei vani è tornata al modello come dati
    const vani = JSON.parse(partite[1].corpo.messages.at(-1).content[0].content);
    assert.equal(vani.ok, true);
    const esiti = partite[2].corpo.messages.at(-1).content;
    assert.deepEqual(esiti.map(e => !!e.is_error), [false, false, false, false, false, false, false], esiti.map(e => typeof e.content === 'string' ? e.content.slice(0, 120) : '').join(' | '));
    // finché è una proposta il disegno non cambia
    assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).passi.length, await p.locator('#proposta').isVisible()], [prima.oggetti, prima.passi.length, true]);
    await composta(p, 'proposta dell\'assistente con tutti i moduli');
    await p.click('#ass-accetta'); await svuotaAvvisi(p); await tela(p);
    const dopo = await stato(p), nuovi = await tipi(p);
    assert.deepEqual([dopo.passi.length, dopo.oggetti, nuovi.muro, nuovi.inserimento, nuovi.quota, nuovi.polilinea, (await oggetti(p)).find(o => o.id === cerchio).colore, await p.evaluate(() => W.doc.sottofondi[0].opacita)],
      [prima.passi.length + 1, prima.oggetti + 4, 5, 2, 2, 1, 'rosso', 0.3]);
    // un solo Annulla toglie tutto ciò che la proposta ha portato; Ripeti lo rimette
    await p.click('#ass-chiudi');
    await p.keyboard.press('Control+z');
    assert.deepEqual([(await stato(p)).oggetti, (await oggetti(p)).find(o => o.id === cerchio).colore, await p.evaluate(() => W.doc.sottofondi[0].opacita !== 0.3)], [prima.oggetti, undefined, true]);
    await p.keyboard.press('Control+y');
    assert.equal((await stato(p)).oggetti, prima.oggetti + 4);
    assert.deepEqual(fuori, [], 'nessuna richiesta è uscita davvero');
  });

  await t.test('esporta in DXF, reimporta, e collega il DXF come riferimento', async () => {
    const id = await p.evaluate(() => W.doc.id), prima = await tipi(p);
    await p.click('#menu-file');
    const [scaricato] = await Promise.all([p.waitForEvent('download'), voce(p, 'Esporta in DXF')]);
    const dxf = fs.readFileSync(await scaricato.path());
    assert.match(scaricato.suggestedFilename(), /\.dxf$/);
    await svuotaAvvisi(p);
    // reimportato è un disegno nuovo: quote e blocchi restano dei loro tipi, muri e porta sono il loro disegno
    await p.click('#menu-file');
    const [scelta] = await Promise.all([p.waitForEvent('filechooser'), voce(p, 'Importa DXF o DWG')]);
    await scelta.setFiles({ name: 'pianta.dxf', mimeType: 'application/dxf', buffer: dxf });
    await finche(p, i => inCorso === 0 && W.doc.id !== i && W.doc.origine && W.doc.origine.formato === 'dxf', id);
    const letti = await tipi(p);
    assert.deepEqual([letti.quota, letti.inserimento, letti.cerchio, letti.muro, letti.porta, letti.linea > 12, await p.evaluate(() => Object.keys(W.doc.blocchi).length)], [prima.quota, prima.inserimento, prima.cerchio, undefined, undefined, true, 2]);
    if (await p.locator('dialog[open]').count()) await p.keyboard.press('Escape');
    await svuotaAvvisi(p);
    // di nuovo nel disegno di partenza: lo stesso file DXF sotto il modello, come disegno collegato tenuto in copia
    await p.evaluate(i => apriDisegno(i), id);
    await finche(p, i => inCorso === 0 && W.doc.id === i, id); await sottofondoPronto(p, 1);
    await scegliSottofondo(p, { name: 'pianta.dxf', mimeType: 'application/dxf', buffer: dxf });
    await sottofondoPronto(p, 2); await svuotaAvvisi(p);
    const rif = await p.evaluate(() => { const s = W.doc.sottofondi[1], c = rifContenuto(s); return [s.genere, s.nome, c.doc.oggetti.some(o => o.tipo === 'quota'), c.doc.oggetti.some(o => o.tipo === 'inserimento')]; });
    assert.deepEqual(rif, ['disegno', 'pianta.dxf', true, true]);
  });

  await t.test('dopo la ricarica c\'è tutto: oggetti, blocchi, sottofondi con i loro contenuti, registro vuoto', async () => {
    const prima = await p.evaluate(() => JSON.stringify([W.doc.oggetti, Object.keys(W.doc.blocchi), W.doc.sottofondi, W.doc.lucidi]));
    await salvato(p);
    await p.reload(); await senzaAvvio(p);
    await sottofondoPronto(p, 2);
    assert.equal(await p.evaluate(() => JSON.stringify([W.doc.oggetti, Object.keys(W.doc.blocchi), W.doc.sottofondi, W.doc.lucidi])), prima);
    assert.deepEqual(await tipi(p), { muro: 5, porta: 1, inserimento: 2, quota: 2, cerchio: 2, linea: 1, polilinea: 1 });
    assert.deepEqual([(await stato(p)).passi, await p.evaluate(() => INDICE.length)], [[], 2]);
    await tela(p); await composta(p, 'dopo la ricarica');
  });

  await pausa(50);
  await chiudi();
});
