// Prove a schermo della GUIDA (modulo 4), in un browser vero: schermata con indice e ricerca, voci dei comandi lette dal registro,
// catalogo dei comandi, suggerimento al passaggio su ogni pulsante con il rimando alla Guida (clic e F1), finestra delle scorciatoie.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pagina, riga, stato, esegui, finche, pausa, composta, vai, finestraAperta, finestraChiusa } from './banco.mjs';

const IMMAGINI = process.env.IMMAGINI;
const foto = (p, nome) => IMMAGINI ? p.screenshot({ path: path.join(IMMAGINI, nome + '.png') }) : null;
const CAPITOLI = ['Primi passi', 'Area di lavoro', 'Riga di comando e coordinate', 'Selezione', 'Lucidi', 'Comandi', 'Scorciatoie', 'Agganci e aiuti al disegno', 'File e formati',
  'Sottofondi e riferimenti esterni', 'Libreria edilizia', 'Modello dell\'edificio', 'Assistente', 'Tablet e telefono', 'Copia di sicurezza'];
const rotta = (p, meta) => p.evaluate(h => { location.hash = h; }, meta).then(() => finche(p, h => location.hash === h && document.querySelector(h.startsWith('#catalogo') ? '.gd-catalogo' : '.gd'), meta));
// la scheda del suggerimento com'è adesso, o null
const scheda = p => p.evaluate(() => {
  const n = document.getElementById('sugg');
  if (!n) return null;
  const r = n.getBoundingClientRect(), sotto = document.elementFromPoint(r.left + 12, r.top + 12);
  return { titolo: n.querySelector('.sugg-titolo').textContent, tasti: [...n.querySelectorAll('.sugg-tasti kbd')].map(k => k.textContent), breve: (n.querySelector('p') || {}).textContent || '',
    rimando: n.querySelector('a').getAttribute('href'), dentro: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, lasciaPassare: !n.contains(sotto) };
});
const sosta = async (p, selettore) => { await p.hover(selettore); await finche(p, () => document.getElementById('sugg')); return scheda(p); };
// un comando come lo registrerebbe un altro modulo dal proprio file, a pagina già aperta
const registraDiProva = p => p.evaluate(() => {
  gruppoComandi({ id: 'edilizia', titolo: 'Edilizia', ordine: 15, tavolozza: true });
  comando({ nome: 'xmuro', sigla: 'XMU', titolo: 'Muro di prova', gruppo: 'edilizia', icona: 'linea', ordine: 10, tocco: true,
    parametri: { da: { tipo: 'punto', descrizione: 'Da dove parte' }, spessore: { tipo: 'distanza', predefinito: 0.3, descrizione: 'Lo spessore' } },
    aiuto: { breve: 'Disegna un muro di prova fra due punti.', passi: ['Indica il primo punto.', 'Indica lo spessore.'], esempio: 'XMU 0;0 0,30 Invio', opzioni: 'Nessuna.' },
    esegui() { return { messaggio: 'Muro di prova' }; } });
  scorciatoia({ tasti: 'Ctrl+M', comando: 'xmuro' });
  tavolozzaCostruisci(); barraCostruisci();
});

test('Guida: indice con i capitoli, una voce per comando letta dal registro, collegamento diretto a voce, capitolo e interruttore', async () => {
  const { p, chiudi } = await pagina();
  await rotta(p, '#guida');
  const indice = await p.evaluate(() => ({ titolo: document.getElementById('titolo').textContent, capitoli: [...document.querySelectorAll('.gd-indice ol > li > a')].map(a => a.textContent),
    sezioni: [...document.querySelectorAll('.gd-capitolo > h2')].map(h => h.textContent), voci: document.querySelectorAll('#vista details').length, attese: Object.keys(guidaVoci()).length,
    comandi: comandiElenco().map(c => c.nome), aperte: document.querySelectorAll('#vista details[open]').length,
    colonne: (() => { const i = document.querySelector('.gd-indice').getBoundingClientRect(), c = document.querySelector('.gd-contenuto').getBoundingClientRect(); return i.right <= c.left && Math.abs(i.top - c.top) < 40; })() }));
  assert.deepEqual(indice.capitoli.slice(0, CAPITOLI.length), CAPITOLI);
  assert.deepEqual(indice.sezioni, indice.capitoli, 'ogni capitolo dell\'indice ha la sua sezione');
  assert.deepEqual([indice.titolo, indice.voci, indice.aperte, indice.colonne], ['Guida', indice.attese, 0, true], 'indice a sinistra, contenuto a destra, una voce per ogni voce della Guida');
  for (const nome of indice.comandi) assert.equal(await p.locator('#guida-comando-' + nome).count(), 1, 'voce del comando ' + nome);
  await composta(p, 'guida, indice');
  await foto(p, 'guida-1440');

  // collegamento diretto a una voce: aperta, sotto la barra, con la scheda che viene dal registro
  await rotta(p, '#guida/comando-linea');
  const linea = await p.evaluate(() => {
    const v = document.getElementById('guida-comando-linea'), r = v.getBoundingClientRect(), d = comandoDescrizione(comandoTrova('linea'));
    return { aperta: v.open, altre: document.querySelectorAll('#vista details[open]').length - 1, alto: Math.round(r.top), titolo: v.querySelector('summary').textContent,
      passi: [...v.querySelectorAll('.gd-passi li')].map(l => l.textContent), attesi: d.aiuto.passi, scheda: Object.fromEntries([...v.querySelectorAll('.gd-scheda > div')].map(x => [x.children[0].textContent, x.children[1].textContent])),
      parametri: [...v.querySelectorAll('.gd-parametri code')].map(c => c.textContent), attesiParametri: Object.keys(d.parametri), strumento: d.strumento, testo: v.textContent, esempio: d.aiuto.esempio,
      corrente: document.querySelector('.gd-indice ul a[aria-current="page"]').textContent, capitolo: document.querySelector('.gd-indice ol > li > a[aria-current]').textContent };
  });
  assert.deepEqual([linea.aperta, linea.altre, linea.titolo, linea.capitolo, linea.corrente], [true, 0, 'Linea (L)', 'Comandi', 'Linea (L)']);
  assert.ok(linea.alto >= 56 && linea.alto <= 70, 'la voce sta subito sotto la barra: ' + linea.alto);
  assert.deepEqual(linea.passi, linea.attesi, 'i passi sono quelli del registro');
  assert.deepEqual(linea.parametri, linea.attesiParametri);
  assert.deepEqual([linea.scheda.Sigla, linea.scheda.Nome, linea.scheda.Gruppo, linea.scheda['Strumento per l\'assistente'], linea.scheda['Al tocco']], ['L', 'LINEA', 'Disegna', linea.strumento, 'no']);
  assert.match(linea.scheda['Sola lettura'], /^no/);
  assert.ok(linea.testo.includes(linea.esempio), 'esempio da riga di comando');
  await composta(p, 'guida, voce di un comando');
  await foto(p, 'guida-comando-1440');
  // un comando con una scorciatoia la dice; uno di sola lettura e al tocco anche
  await rotta(p, '#guida/comando-annulla');
  assert.deepEqual(await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#guida-comando-annulla .gd-scheda > div')].map(x => [x.children[0].textContent, x.children[1].textContent])).Scorciatoia), 'Ctrl+Z');
  await rotta(p, '#guida/comando-zoom');
  assert.match(await p.textContent('#guida-comando-zoom .gd-scheda'), /Al toccosì.*Sola letturasì/);

  // collegamento diretto a un capitolo e a un interruttore della barra di stato
  await rotta(p, '#guida/cap-scorciatoie');
  await finche(p, () => { const r = document.getElementById('guida-cap-scorciatoie').getBoundingClientRect(); return r.top >= 56 && r.top <= 70; });
  assert.equal(await p.textContent('.gd-indice ol > li > a[aria-current]'), 'Scorciatoie');
  await rotta(p, '#guida/stato-orto');
  const orto = await p.evaluate(() => { const n = document.getElementById('guida-stato-orto'), r = n.getBoundingClientRect(); return { testo: n.textContent, vista: r.top >= 56 && r.bottom <= innerHeight, tutti: Object.keys(STATI).every(id => document.getElementById('guida-stato-' + id)) }; });
  assert.ok(orto.vista && orto.tutti && orto.testo.includes('ORTO') && orto.testo.includes('F8'), JSON.stringify(orto));

  // la tabella delle scorciatoie mostra ogni tasto del registro, e i tasti che la fondazione tratta da sé
  const tasti = await p.evaluate(() => ({ registro: Object.keys(SCORCIATOIE), scritti: [...document.querySelectorAll('#guida-cap-scorciatoie .gd-combinazione, #guida-cap-scorciatoie .gd-gesto')].map(c => c.textContent) }));
  for (const t of [...tasti.registro, 'Invio', 'Spazio', 'Esc', 'Canc', 'Rotella', 'Tasto centrale e trascina', 'Tasto destro']) assert.ok(tasti.scritti.includes(t), 'nella tabella manca ' + t);
  for (const t of ['F1', 'Maiusc+F1', 'F3', 'F7', 'F8', 'F9', 'F10', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+A']) assert.ok(tasti.registro.includes(t), 'nel registro manca ' + t);

  // le voci dei moduli che devono ancora arrivare sono scritte: cose decise, con la loro chiave
  for (const chiave of ['gd-selezione-riquadri', 'gd-selezione-filtro', 'gd-file-dwg', 'gd-file-dxf', 'gd-sottofondi', 'gd-sottofondi-ricalco', 'gd-libreria', 'gd-assistente', 'gd-assistente-chiave', 'gd-assistente-allegati', 'gd-coordinate', 'gd-agganci'])
    assert.equal(await p.locator('#guida-' + chiave).count(), 1, chiave);
  // Indietro riporta al disegno
  await p.click('#indietro');
  await p.click('#indietro').catch(() => {});
  await chiudi();
});

test('Guida: la ricerca per parola o sigla nasconde ciò che non risponde, Invio apre la prima voce; un collegamento diretto vince sulla ricerca', async () => {
  const { p, chiudi } = await pagina();
  await rotta(p, '#guida');
  const visibili = () => p.evaluate(() => ({ voci: [...document.querySelectorAll('#vista details:not([hidden])')].map(d => d.id.slice(6)), capitoli: [...document.querySelectorAll('.gd-capitolo:not([hidden]) > h2')].map(h => h.textContent),
    indice: [...document.querySelectorAll('.gd-indice ol > li:not([hidden]) > a')].map(a => a.textContent), esito: document.querySelector('.gd-esito').textContent, tutte: document.querySelectorAll('#vista details').length }));
  await p.fill('#gd-cerca', 'cerchio');
  let v = await visibili();
  assert.ok(v.voci[0] !== undefined && v.voci.includes('comando-cerchio') && v.voci.length < v.tutte / 4, 'poche voci: ' + v.voci);
  assert.deepEqual(v.indice, v.capitoli, 'l\'indice mostra solo i capitoli che hanno risposte');
  assert.match(v.esito, /^\d+ voc[ei] trovat[ae]: Invio apre la prima$/);
  assert.equal(v.tutte, await p.evaluate(() => Object.keys(guidaVoci()).length), 'le voci nascoste restano nella pagina');
  await composta(p, 'guida, ricerca');
  await p.press('#gd-cerca', 'Enter');
  await finche(p, () => location.hash === '#guida/comando-cerchio' && document.getElementById('guida-comando-cerchio').open);
  assert.deepEqual(await p.evaluate(() => [document.getElementById('gd-cerca').value, document.activeElement.id]), ['cerchio', 'gd-cerca'], 'la ricerca resta, con il fuoco nel campo');
  // una sigla: una lettera sola trova il comando, non mezza Guida
  await p.fill('#gd-cerca', 'L');
  v = await visibili();
  assert.ok(v.voci.includes('comando-linea') && v.voci.length < v.tutte / 8, 'sigla L: ' + v.voci);
  await p.fill('#gd-cerca', 'F8');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.gd [data-gd-testo]:not([hidden])')].every(n => /f8/i.test(n.textContent)) && document.querySelectorAll('.gd [data-gd-testo]:not([hidden])').length >= 2), true, 'un tasto si cerca nelle tabelle');
  await p.fill('#gd-cerca', 'zzzqqq');
  v = await visibili();
  assert.deepEqual([v.voci, v.capitoli, v.esito], [[], [], 'Nessuna voce: prova con un\'altra parola']);
  // un collegamento diretto a una voce che la ricerca nasconderebbe: la ricerca si azzera
  await rotta(p, '#guida/tema');
  assert.deepEqual(await p.evaluate(() => [document.getElementById('gd-cerca').value, document.getElementById('guida-tema').open, document.getElementById('guida-tema').hidden, document.querySelectorAll('#vista details[hidden]').length]), ['', true, false, 0]);
  await chiudi();
});

test('un comando registrato da un altro modulo compare da solo: Guida, catalogo, tabella delle scorciatoie, suggerimento', async () => {
  const { p, chiudi } = await pagina();
  await registraDiProva(p);
  await rotta(p, '#guida/comando-xmuro');
  const voce = await p.evaluate(() => { const v = document.getElementById('guida-comando-xmuro'); return { aperta: v.open, gruppo: v.closest('.gd-gruppo').querySelector('h3').textContent, testo: v.textContent }; });
  assert.deepEqual([voce.aperta, voce.gruppo], [true, 'Edilizia']);
  for (const parte of ['Indica il primo punto.', 'XMU 0;0 0,30 Invio', 'edilizia_xmuro', 'Ctrl+M', 'spessore', '0,30']) assert.ok(voce.testo.includes(parte), parte);
  await rotta(p, '#catalogo');
  assert.deepEqual(await p.evaluate(() => { const a = document.getElementById('catalogo-xmuro'); return [a.getAttribute('href'), a.querySelector('.gd-sigla').textContent, a.querySelector('.gd-strumento').textContent, a.querySelector('.gd-tocco').textContent, a.closest('section').querySelector('h2').textContent]; }),
    ['#guida/comando-xmuro', 'XMU', 'edilizia_xmuro', 'sì', 'Edilizia']);
  await rotta(p, '#guida/cap-scorciatoie');
  assert.ok((await p.textContent('#guida-cap-scorciatoie')).includes('Muro di prova'), 'la scorciatoia nuova è nella tabella');
  await vai(p, '');
  const s = await sosta(p, '#strumento-xmuro');
  assert.deepEqual([s.titolo, s.tasti, s.breve, s.rimando], ['Muro di prova', ['XMU', 'Ctrl+M'], 'Disegna un muro di prova fra due punti.', '#guida/comando-xmuro']);
  await chiudi();
});

test('catalogo dei comandi: tutti i comandi per gruppo con sigla, strumento e tocco; si cerca; si apre dal menu Aiuto e dalla riga di comando', async () => {
  const { p, chiudi } = await pagina();
  await p.click('#menu-aiuto');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => b.textContent)), ['GuidaF1', 'Catalogo dei comandiCMD', 'ScorciatoieMaiusc+F1']);
  await p.click('.menu button:has-text("Catalogo dei comandi")');
  await finche(p, () => location.hash === '#catalogo' && document.querySelector('.gd-catalogo'));
  const c = await p.evaluate(() => ({ titolo: document.getElementById('titolo').textContent, gruppi: [...document.querySelectorAll('.gd-gruppo-comandi > h2')].map(h => h.textContent),
    righe: [...document.querySelectorAll('a.gd-comando')].map(a => [a.querySelector('.gd-sigla').textContent, a.querySelector('b').textContent, a.querySelector('.gd-strumento').textContent, a.querySelector('.gd-tocco').textContent]),
    attese: comandiElenco().map(d => [d.sigla || d.nome.toUpperCase(), d.titolo, comandoDescrizione(d).strumento, d.tocco ? 'sì' : 'no']), attesi: [...new Set(comandiElenco().map(d => GRUPPI[d.gruppo].titolo))] }));
  assert.deepEqual([c.titolo, c.gruppi, c.righe], ['Comandi', c.attesi, c.attese]);
  assert.ok(c.righe.some(r => r[0] === 'L' && r[2] === 'disegna_linea') && c.righe.some(r => r[0] === 'CMD') && c.righe.some(r => r[0] === 'GU') && c.righe.some(r => r[0] === 'SCO'));
  await composta(p, 'catalogo');
  await foto(p, 'catalogo-1440');
  await p.fill('#gd-cerca-comandi', 'RIP');
  const trovati = await p.evaluate(() => [[...document.querySelectorAll('.gd-catalogo li:not([hidden]) a b')].map(b => b.textContent), [...document.querySelectorAll('.gd-gruppo-comandi:not([hidden]) > h2')].map(h => h.textContent), document.querySelectorAll('.gd-catalogo li').length]);
  assert.ok(trovati[0].includes('Ripeti') && trovati[0].length < trovati[2] / 2 && trovati[1].includes('Modifica') && !trovati[1].includes('Disegna'), JSON.stringify(trovati));
  await p.fill('#gd-cerca-comandi', 'cerchio');
  const cerchi = await p.evaluate(() => [[...document.querySelectorAll('.gd-catalogo li:not([hidden]) a b')].map(b => b.textContent), [...document.querySelectorAll('.gd-gruppo-comandi:not([hidden]) > h2')].map(h => h.textContent), document.querySelectorAll('.gd-catalogo li').length]);
  assert.ok(cerchi[0][0] === 'Cerchio' && cerchi[0].length < cerchi[2] / 4 && cerchi[1][0] === 'Disegna' && !cerchi[1].includes('Aiuto'), 'i moduli aggiungono comandi che parlano di cerchi: ' + JSON.stringify(cerchi));
  await p.fill('#gd-cerca-comandi', 'ripeti');
  await p.click('#catalogo-ripeti');
  await finche(p, () => location.hash === '#guida/comando-ripeti' && document.getElementById('guida-comando-ripeti').open);
  // dalla riga di comando: CMD apre il catalogo, GU con una parola apre la voce, GU con una parola qualunque cerca
  await vai(p, '');
  await riga(p, 'CMD');
  await finche(p, () => location.hash === '#catalogo');
  await vai(p, '');
  await riga(p, 'GU', 'cerchio');
  await finche(p, () => location.hash === '#guida/comando-cerchio' && document.getElementById('guida-comando-cerchio').open);
  await vai(p, '');
  assert.equal((await stato(p)).comando, '', 'tornando al disegno nessun comando è rimasto a metà');
  await riga(p, 'GU', 'interseca');
  await finche(p, () => location.hash === '#guida' && document.getElementById('gd-cerca').value === 'interseca');
  assert.ok(await p.evaluate(() => !document.getElementById('guida-gd-selezione-riquadri').hidden && document.getElementById('guida-tema').hidden));
  // l'assistente riceve il testo della voce, e lo schermo non cambia
  await vai(p, '');
  const esito = await esegui(p, 'aiuto_guida', { voce: 'cerchio raggio' }, 'assistente');
  assert.deepEqual([esito.ok, esito.esito.voce, esito.esito.trovate[0].voce], [true, '', 'comando-cerchio'], 'una ricerca: le voci che rispondono, come dati');
  const letta = await esegui(p, 'aiuto_guida', { voce: 'L' }, 'assistente');
  assert.ok(letta.ok && letta.esito.voce === 'comando-linea' && letta.esito.testo.startsWith('Linea (L)\n') && letta.esito.testo.includes('Esempio.'), JSON.stringify(letta));
  assert.equal(await p.evaluate(() => location.hash), '', 'chiamato dall\'assistente non cambia schermata');
  await chiudi();
});

test('suggerimenti: ogni pulsante dell\'area di lavoro ha la sua scheda, con un nome e una voce di Guida che esiste', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 2;0', '', 'TV');   // qualcosa nel disegno e una tavola, per avere anche la sua linguetta
  await p.evaluate(() => { propostaApri(W.registro, { titolo: 'Prova', fonte: 'assistente' }); notizia('proposta'); });
  await finche(p, () => document.getElementById('proposta-accetta'));
  const controlla = dove => p.evaluate(dove => {
    const visibile = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const pulsanti = [...document.querySelectorAll('.testata button, .testata a, #lavoro button, #lavoro [role="tab"], .menu button')].filter(visibile);
    return { quanti: pulsanti.length, senza: pulsanti.filter(b => { const d = suggBersaglio(b) === b && suggDati(b); return !(d && d.titolo && gdEsiste(d.guida)); }).map(b => dove + ': ' + (b.id || b.textContent || b.className)),
      zone: ['#tavolozza', '#barra-azioni', '#menu', '#pannelli', '#stato', '#linguette', '#riga', '#proposta'].filter(z => !document.querySelector(z + ' button')) };
  }, dove);
  const area = await controlla('area di lavoro');
  assert.deepEqual([area.senza, area.zone], [[], []], 'ogni pulsante ha una scheda; ogni zona ha almeno un pulsante provato');
  assert.ok(area.quanti >= 45, 'pulsanti provati: ' + area.quanti);
  await p.click('#proposta-rifiuta');
  // i menu della barra, uno per uno, e un menu aperto da un pannello (i colori di un lucido)
  for (const menu of await p.evaluate(() => [...document.querySelectorAll('#menu button')].map(b => b.id))) {
    await p.click('#' + menu);
    const voci = await controlla(menu);
    assert.deepEqual(voci.senza, [], menu);
    await p.keyboard.press('Escape');
  }
  await p.click('.lucido .bl');
  const colori = await p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => suggDati(b)).map(d => d && [d.titolo, d.guida]));
  assert.ok(colori.length === 12 && colori.every(d => d && d[0] && d[1] === 'lucidi'), JSON.stringify(colori));
  await p.keyboard.press('Escape');

  // da dove vengono i dati: registro dei comandi, interruttori di stato, pulsanti in barra, voci di menu, zona
  const dati = await p.evaluate(() => {
    const d = id => suggDati(document.getElementById(id));
    return { linea: d('strumento-linea'), annulla: d('azione-annulla'), guida: d('azione-guida'), orto: d('stato-orto'), polare: d('stato-polare'), menu: d('menu-file'), nuovoLucido: d('lucido-nuovo'),
      modello: d('linguetta-modello'), tavola: d('tavola-nuova'), disegni: d('apri-disegni'), ingranaggio: d('ingranaggio'), attesa: comandoTrova('linea').aiuto.breve, descrizione: STATI.orto.descrizione };
  });
  assert.deepEqual(dati.linea, { comando: '', sigla: 'L', tasti: [], breve: dati.attesa, titolo: 'Linea', guida: 'comando-linea' });
  assert.deepEqual([dati.annulla.titolo, dati.annulla.sigla, dati.annulla.tasti, dati.annulla.guida], ['Annulla', 'U', ['Ctrl+Z'], 'comando-annulla']);
  assert.deepEqual([dati.guida.titolo, dati.guida.tasti, dati.guida.guida], ['Guida', ['F1'], 'gd-primi-passi']);
  assert.deepEqual([dati.orto.titolo, dati.orto.tasti, dati.orto.guida, dati.orto.breve.startsWith(dati.descrizione)], ['ORTO', ['F8'], 'stato-orto', true]);
  assert.match(dati.orto.breve, /Adesso: spento\.$/);
  assert.equal(dati.polare.titolo, 'POLARE');
  assert.deepEqual([dati.menu.titolo, dati.menu.guida], ['Menu File', 'gd-area-barra']);
  assert.match(dati.menu.breve, /^Nuovo disegno, Disegni, Apri un file/);
  assert.deepEqual([dati.nuovoLucido.titolo, dati.nuovoLucido.comando, dati.nuovoLucido.sigla, dati.nuovoLucido.guida], ['Nuovo lucido', 'Lucido', 'LA', 'comando-lucido']);
  assert.deepEqual([dati.modello.titolo, dati.modello.guida, dati.tavola.guida, dati.disegni.guida, dati.ingranaggio.guida], ['Modello', 'gd-area-linguette', 'comando-tavola', 'disegni', 'cap-app']);
  await chiudi();
});

test('suggerimenti a schermo: la scheda compare dopo una sosta, non copre il lavoro, sparisce allontanandosi; il rimando e F1 aprono la voce giusta', async () => {
  const { p, chiudi } = await pagina();
  // subito non c'è nulla: serve una sosta
  await p.hover('#strumento-linea');
  assert.equal(await scheda(p), null, 'appena arrivati la scheda non c\'è');
  await finche(p, () => document.getElementById('sugg'));
  let s = await scheda(p);
  assert.deepEqual(s, { titolo: 'Linea', tasti: ['L'], breve: 'Disegna una o più linee dritte, una di seguito all\'altra.', rimando: '#guida/comando-linea', dentro: true, lasciaPassare: true });
  assert.deepEqual(await p.evaluate(() => { const b = document.getElementById('strumento-linea'), r = b.getBoundingClientRect(), n = document.getElementById('sugg').getBoundingClientRect();
    return [b.hasAttribute('title'), b.getAttribute('aria-describedby'), n.left >= r.right, document.getElementById('sugg').getAttribute('role')]; }), [false, 'sugg', true, 'tooltip'], 'un suggerimento solo, a destra della tavolozza');
  await composta(p, 'area di lavoro con un suggerimento');
  await foto(p, 'suggerimento-1440');
  // allontanandosi sparisce e il pulsante torna com'era
  await p.mouse.move(700, 450);
  await finche(p, () => !document.getElementById('sugg'));
  assert.deepEqual(await p.evaluate(() => { const b = document.getElementById('strumento-linea'); return [b.getAttribute('title'), b.hasAttribute('aria-describedby')]; }), ['Linea (L)', false]);
  // F1 con il cursore sul pulsante: la voce del comando, anche prima che la scheda compaia
  await p.hover('#strumento-cerchio');
  await p.keyboard.press('F1');
  await finche(p, () => location.hash === '#guida/comando-cerchio' && document.getElementById('guida-comando-cerchio').open && !document.getElementById('sugg'));
  await p.click('#indietro');
  await finche(p, () => location.hash === '' && document.body.dataset.vista === 'lavoro');
  // il rimando nella scheda si raggiunge con il mouse e si tocca
  await p.mouse.move(700, 450);
  s = await sosta(p, '#azione-annulla');
  assert.deepEqual([s.titolo, s.tasti, s.rimando, s.dentro], ['Annulla', ['U', 'Ctrl+Z'], '#guida/comando-annulla', true]);
  const dove = await p.evaluate(() => { const r = document.querySelector('#sugg a span').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await p.mouse.move(dove[0], dove[1], { steps: 8 });
  assert.ok(await scheda(p), 'andando verso il rimando la scheda resta');
  await p.mouse.click(dove[0], dove[1]);
  await finche(p, () => location.hash === '#guida/comando-annulla' && document.getElementById('guida-comando-annulla').open);
  await vai(p, '');
  // barra di stato: la scheda sta sopra, F1 porta all'interruttore nella Guida
  await p.mouse.move(700, 450);
  s = await sosta(p, '#stato-orto');
  assert.deepEqual([s.titolo, s.tasti, s.rimando, s.dentro, s.lasciaPassare], ['ORTO', ['F8'], '#guida/stato-orto', true, true]);
  assert.ok(await p.evaluate(() => document.getElementById('sugg').getBoundingClientRect().bottom <= document.getElementById('stato-orto').getBoundingClientRect().top), 'sopra la barra di stato');
  await p.keyboard.press('F1');
  await finche(p, () => location.hash === '#guida/stato-orto' && document.getElementById('guida-stato-orto'));
  await vai(p, '');
  // un clic fa il suo lavoro e chiude la scheda, che non torna finché il mouse resta fermo
  await p.mouse.move(700, 450);
  await sosta(p, '#stato-orto');
  await p.click('#stato-orto');
  assert.deepEqual(await p.evaluate(() => [statoAcceso('orto'), !!document.getElementById('sugg')]), [true, false]);
  await pausa(900);
  assert.equal(await scheda(p), null, 'dopo un clic la scheda non torna da sola');
  await p.click('#stato-orto');
  // una voce di menu: scheda accanto al menu, F1 apre la voce del comando
  await p.click('#menu-modifica');
  s = await sosta(p, '.menu button[data-comando="cancella"]');
  assert.deepEqual([s.titolo, s.tasti, s.rimando, s.dentro], ['Cancella', ['E'], '#guida/comando-cancella', true]);
  await p.keyboard.press('F1');
  await finche(p, () => location.hash === '#guida/comando-cancella' && !document.querySelector('.menu') && !document.getElementById('sugg'));
  await vai(p, '');
  // senza un pulsante sotto il cursore, F1 apre la Guida dall'inizio; nella Guida il pulsante Indietro ha la sua scheda
  await p.mouse.move(700, 450);
  await p.keyboard.press('F1');
  await finche(p, () => location.hash === '#guida' && document.querySelector('.gd'));
  s = await sosta(p, '#indietro');
  assert.deepEqual([s.titolo, s.rimando], ['Indietro', '#guida/gd-area-barra']);
  await composta(p, 'guida con un suggerimento');
  await chiudi();
});

test('suggerimenti da tastiera: con Tab la scheda segue il fuoco e F1 apre la sua voce; un clic non la fa comparire', async () => {
  const { p, chiudi } = await pagina();
  await p.click('#lucido-nuovo');   // un clic porta il fuoco, ma la scheda non deve comparire per questo
  await p.keyboard.press('Escape');
  await p.mouse.move(700, 450);
  await pausa(700);
  assert.equal(await scheda(p), null);
  // Tab fino a un pulsante della barra
  await p.focus('#azione-annulla').catch(() => {});
  await p.evaluate(() => document.getElementById('menu-file').focus());
  await p.keyboard.press('Tab');
  const fuoco = await p.evaluate(() => document.activeElement.id);
  await finche(p, () => document.getElementById('sugg'));
  const s = await scheda(p);
  assert.deepEqual([fuoco, s.titolo, await p.evaluate(() => document.activeElement.getAttribute('aria-describedby'))], ['menu-modifica', 'Menu Modifica', 'sugg']);
  await p.keyboard.press('Tab');
  await finche(p, () => { const n = document.getElementById('sugg'); return n && n.querySelector('.sugg-titolo').textContent === 'Menu Vista'; });
  // fino al pulsante Annulla o al primo pulsante di comando: F1 apre la sua voce
  await p.evaluate(() => document.getElementById('strumento-linea').focus());
  await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
  await finche(p, () => document.activeElement.id === 'strumento-linea' && document.getElementById('sugg') && document.querySelector('#sugg .sugg-titolo').textContent === 'Linea');
  await p.keyboard.press('F1');
  await finche(p, () => location.hash === '#guida/comando-linea' && document.getElementById('guida-comando-linea').open);
  await chiudi();
});

test('scorciatoie: Maiusc+F1 apre la tabella in una finestra senza toccare il disegno; SCO e il menu Aiuto fanno lo stesso; da lì alla Guida', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 2;0');   // un comando a metà: la finestra non lo deve interrompere
  await p.keyboard.press('Shift+F1');
  await finestraAperta(p);
  const f = await p.evaluate(() => ({ nome: document.querySelector('dialog').getAttribute('aria-label'), gruppi: [...document.querySelectorAll('dialog h3')].map(h => h.textContent), fuoco: document.activeElement.id,
    tasti: [...document.querySelectorAll('dialog .gd-combinazione, dialog .gd-gesto')].map(c => c.textContent), registro: Object.keys(SCORCIATOIE), testo: document.querySelector('dialog').textContent }));
  assert.deepEqual([f.nome, f.gruppi, f.fuoco], ['Scorciatoie', ['Comandi', 'Aiuti al disegno', 'Riga di comando e tastiera', 'Mouse', 'Tocco, su tablet e telefono'], 'scorc-chiudi']);
  for (const t of [...f.registro, 'Invio', 'Esc', 'Canc', 'Rotella']) assert.ok(f.tasti.includes(t), 'nella finestra manca ' + t);
  for (const parola of ['Annulla', 'Ripeti', 'Seleziona tutto', 'ORTO', 'GRIGLIA', 'SNAP', 'Guida', 'ripete l\'ultimo comando']) assert.ok(f.testo.includes(parola), parola);
  await composta(p, 'finestra delle scorciatoie');
  await foto(p, 'scorciatoie-1440');
  await p.keyboard.press('Escape');
  await finestraChiusa(p);
  const s = await stato(p);
  assert.deepEqual([s.comando, s.oggetti], ['linea', 1], 'il comando in corso è ancora lì');
  await p.keyboard.press('Escape');
  // dalla riga di comando e dal menu
  await riga(p, 'SCO');
  await finestraAperta(p);
  await p.click('#scorc-chiudi');
  await finestraChiusa(p);
  await p.click('#menu-aiuto');
  await p.click('.menu button[data-comando="scorciatoie"]');
  await finestraAperta(p);
  // F1 a finestra aperta non porta via; "Apri nella Guida" chiude la finestra e apre il capitolo, e Indietro torna al disegno
  await p.keyboard.press('F1');
  await pausa(150);
  assert.equal(await p.evaluate(() => location.hash), '');
  await p.click('#scorc-guida');
  await finche(p, () => location.hash === '#guida/cap-scorciatoie' && !document.querySelector('dialog') && document.getElementById('guida-cap-scorciatoie') && !(history.state && history.state.finestra));
  await p.click('#indietro');
  await finche(p, () => location.hash === '' && document.body.dataset.vista === 'lavoro');
  // i tasti già collegati dalla fondazione funzionano come prima
  await p.keyboard.press('Control+z');
  assert.equal((await stato(p)).oggetti, 0);
  await p.keyboard.press('Control+y');
  assert.equal((await stato(p)).oggetti, 1);
  await p.keyboard.press('F8');
  assert.equal(await p.evaluate(() => statoAcceso('orto')), true);
  await chiudi();
});

for (const [largo, alto, tema] of [[390, 844, 'light'], [320, 568, 'dark'], [820, 1180, 'light']]) {
  test(`Guida e catalogo su schermo piccolo (${largo} px, ${tema}): una colonna, nessuno scorrimento laterale, bersagli da dito; al tocco nessuna scheda`, async () => {
    const { p, chiudi } = await pagina({ largo, alto, tema, tocco: true });
    await rotta(p, '#guida');
    assert.ok(await p.evaluate(() => { const i = document.querySelector('.gd-indice').getBoundingClientRect(), c = document.querySelector('.gd-contenuto').getBoundingClientRect(); return i.bottom <= c.top + 1; }), 'indice sopra, contenuto sotto');
    await composta(p, 'guida chiusa');
    await vai(p, 'guida');   // apre tutte le voci
    await composta(p, 'guida con tutte le voci aperte');
    await foto(p, 'guida-' + largo);
    await rotta(p, '#guida/gd-coordinate');
    assert.ok(await p.evaluate(() => { const v = document.getElementById('guida-gd-coordinate'), r = v.getBoundingClientRect(); return v.open && r.top >= 56 && r.top <= 70; }));
    await p.tap('.gd-indice ol > li > a >> nth=5');
    await finche(p, () => location.hash === '#guida/cap-comandi');
    await rotta(p, '#catalogo');
    await composta(p, 'catalogo');
    await foto(p, 'catalogo-' + largo);
    await vai(p, '');
    await p.tap('#ingranaggio');
    await finche(p, () => location.hash === '#impostazioni');
    await vai(p, '');
    await p.tap('#linguetta-modello');
    await pausa(800);
    assert.equal(await scheda(p), null, 'al tocco nessun suggerimento');
    await chiudi();
  });
}
