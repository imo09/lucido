// ISTRUZIONI PER CHI SCRIVE UN ELENCO DI COMANDI, a pezzi (contratti, H8). Script comune, come quelli di src/: lo legge motore/carica.mjs dopo il
// nucleo, e non entra nella pagina. Nascono dal registro dei comandi e dalla libreria: un comando nuovo ci entra da solo.
//   motIndice(doc, verbi)       le regole, un esempio, e una riga per ogni comando e per ogni categoria della libreria
//   motComandi(nomi)            { testo, mancano }: i comandi chiesti, con tutti i loro argomenti
//   motEdificio()               come si scrive la descrizione di un edificio, con un esempio
//   motVoci(voci, quante)       le voci della libreria, una per riga

// tipo di parametro -> [come si chiama nelle righe dei comandi, che cosa vuol dire]
const MOT_TIPI = { punto: ['punto', '[x, y]'], punti: ['punti', 'elenco di punti [[x, y], ...]'], distanza: ['misura', 'numero maggiore di zero, in metri'], numero: ['numero', 'numero'], angolo: ['angolo', 'gradi'], numeri: ['numeri', 'elenco di numeri [0, 180, ...]'],
  testo: ['testo', 'testo'], booleano: ['sì o no', 'true o false'], oggetti: ['oggetti', 'elenco di riferimenti ["$nome.0", ...], oppure "$nome" per tutti'], oggetto: ['oggetto', 'riferimento "$nome.0"'], lucido: ['lucido', 'nome di un lucido'] };
const motPrima = testo => (/^.*?[.:](?=\s|$)/.exec(testo) || [testo])[0].replace(/:$/, '.');
const motAmmessi = () => comandiElenco().filter(elcAmmesso);

function motIndice(doc, verbi = []) {
  const categorie = new Map();
  for (const v of libElenco(doc)) categorie.set(v.categoria, (categorie.get(v.categoria) || 0) + 1);
  const gruppi = new Map();
  for (const def of motAmmessi()) { const g = comandoDescrizione(def).gruppoTitolo; gruppi.set(g, [...(gruppi.get(g) || []), def]); }
  return ['# Preparare un disegno',
    'Un disegno tecnico si scrive come elenco di comandi in JSON. Il programma lo esegue, controlla ogni comando e scrive i file. Se manca una misura necessaria, chiedila prima di scrivere l\'elenco; ciò che decidi da te va detto a chi lo ha chiesto.',
    '## Come si procede', verbi.map((v, i) => `${i + 1}. ${v}`).join('\n'),
    '## Forma dell\'elenco',
    ['1. Il file contiene un solo elenco JSON, senza commenti dentro.', '2. Ogni voce è { "nome", "comando", "argomenti" }. "nome" è facoltativo: serve solo se un comando successivo deve indicare ciò che questo ha creato.',
      '3. "$perimetro.0" è il primo oggetto creato dal comando chiamato "perimetro", "$perimetro.1" il secondo. Un muro con più punti crea un oggetto per ogni tratto, nell\'ordine dei punti.', '4. I comandi si eseguono nell\'ordine in cui sono scritti: si può indicare solo ciò che viene prima.'].join('\n'),
    '## Misure', '1. Le lunghezze sono in metri, con il punto per i decimali.\n2. L\'asse X va a destra e l\'asse Y in alto. Gli angoli sono in gradi, in senso antiorario dall\'asse X.\n3. Parti da 0, 0.\n4. La scala decide testi, penne e dettaglio degli arredi: 1:50 per un alloggio, 1:100 per un edificio, da 1:20 a 1:5 per un particolare.',
    '## Lucidi', 'Un lucido è un foglio trasparente con un nome. Ci sono già: ' + doc.lucidi.map(l => l.nome).join(', ') + '. Per usarne un altro, crealo prima con il comando lucido, azione nuovo.',
    '## Esempio', '```json\n[\n' + ELC_ESEMPIO.map(v => '  ' + JSON.stringify(v)).join(',\n') + '\n]\n```',
    '## Una pianta di alloggio, in ordine', ['1. Il perimetro: un solo muro chiuso, con filo destra e i punti in senso antiorario sullo spigolo esterno, così le quote esterne tornano.', '2. I tramezzi: il primo e l\'ultimo punto sull\'asse o sulla faccia dei muri che toccano, perché il vano si chiuda.',
      '3. Porte e finestre, con muro e distanza.', '4. etichettavani, con un punto dentro il vano e il nome da dargli, uno per locale.', '5. Arredi e sanitari: inserisci con aggancia per quelli da parete. Controlla che non stiano davanti a porte e finestre né uno sopra l\'altro: il programma non lo dice ancora.',
      '6. Quote esterne sul lucido QUOTE.', '7. Disegna, guarda l\'anteprima, correggi l\'elenco e ripeti. Nome e superficie di un vano sono un oggetto solo, che etichettavani crea: se copre un arredo, sposta lo muove.'].join('\n'),
    '## Che cosa va nei file', 'Nel file .lucido muri, porte e finestre restano oggetti che si modificano. Nel DWG e nel DXF diventano linee e archi sui loro lucidi, senza il riempimento dei muri; arredi e simboli restano blocchi, quote, testi e campiture restano tali. Il DWG non porta scritta la scala: dilla a chi lo riceve.',
    '## Comandi', 'Qui c\'è solo a che cosa servono: gli argomenti si chiedono prima di usarli.', ...[...gruppi].map(([titolo, comandi]) => '### ' + titolo + '\n' + comandi.map(def => '- ' + def.nome + ': ' + motPrima(def.aiuto.breve)).join('\n')),
    '## Libreria', 'Blocchi e simboli si mettono con il comando inserisci; le stratigrafie che cominciano con M o T valgono come tipologia del comando muro; i nodi si mettono con il comando nodo. Categorie, con quante voci hanno: '
      + LIB_CATEGORIE.filter(([id]) => categorie.get(id)).map(([id, titolo]) => `${id} (${titolo}, ${categorie.get(id)})`).join('; ') + '. Le voci si cercano prima di usarle: un nome inventato dà errore.'
  ].join('\n\n') + '\n';
}

// motComando(comando, detti) -> le righe che lo descrivono: a che cosa serve e i suoi argomenti. detti: ciò che si è già spiegato nella stessa
// risposta, così un argomento uguale a quello di un comando precedente rimanda a quello
function motComando(def, detti) {
  const gia = (chiave, testo, intero, rimando) => { const k = chiave + '|' + testo, primo = detti.get(k); if (!primo) detti.set(k, def.nome); return primo && testo.length > primo.length + 10 ? rimando + primo : intero; };
  const riga = ([chiave, p]) => `- ${chiave} (${p.tipo === 'scelta' ? gia(chiave, String(p.valori), 'uno fra ' + p.valori.join(', '), 'valori come in ') : MOT_TIPI[p.tipo][0]}${p.predefinito !== undefined ? ' = ' + JSON.stringify(p.predefinito) : p.facoltativo ? '' : ' *'}): ` + gia(chiave, p.descrizione, p.descrizione, 'come in ');
  return [`### ${def.nome}`, def.aiuto.breve + (def.aiuto.attenzione ? ' ' + def.aiuto.attenzione : ''), ...Object.entries(def.parametri).map(riga)].join('\n');
}
function motComandi(nomi) {
  const tutti = nomi.length === 1 && nomi[0] === 'tutti', ammessi = motAmmessi(), detti = new Map(), trovati = tutti ? ammessi : [], mancano = [];
  if (!tutti) for (const n of nomi) { const def = comandoTrova(n); if (!def || !elcAmmesso(def)) mancano.push(n); else if (!trovati.includes(def)) trovati.push(def); }
  const testa = 'Accanto a ogni argomento c\'è il tipo. Con l\'asterisco è obbligatorio; dopo = c\'è il valore se manca.\n' + Object.values(MOT_TIPI).filter(([nome, cosa]) => nome !== cosa).map(([nome, cosa]) => `- ${nome}: ${cosa}`).join('\n');
  return { testo: trovati.length ? [testa, ...trovati.map(def => motComando(def, detti))].join('\n\n') + '\n' : '', mancano };
}

// motEdificio() -> la forma della descrizione (MDL_FORMA, 37-modello-descrizione.js) e l'esempio
function motEdificio() {
  const parti = { '': 'La descrizione', muri: 'muri', piani: 'Ogni voce di piani', aperture: 'Ogni voce di aperture', arredi: 'Ogni voce di arredi', scale: 'Ogni voce di scale', sezioni: 'Ogni voce di sezioni', tetto: 'tetto' };
  return ['# Descrivere un edificio', 'Un file JSON con un solo oggetto { ... }, misure in metri con il punto. Le coordinate sono quelle dell\'edificio, le stesse per tutti i piani: il programma mette le piante una accanto all\'altra, ognuna nella sua zona. Una chiave che manca prende il suo valore di partenza; una chiave sconosciuta è un errore.',
    ...Object.entries(parti).map(([k, titolo]) => '## ' + titolo + '\n' + Object.entries(MDL_FORMA[k]).map(([c, cosa]) => '- ' + c + (cosa ? ': ' + cosa : '')).join('\n')),
    '## Esempio', '```json\n' + JSON.stringify(MDL_ESEMPIO) + '\n```',
    '## Da sapere', ['1. Un muro interno va disegnato fino al filo esterno o all\'asse dei muri che tocca: il programma lo ferma da solo alla faccia giusta, e la misura "a" delle sue aperture resta quella scritta.', '2. Ogni vano va nominato con un punto al suo interno: se non è chiuso dai muri il programma lo dice.', '3. Scrivi altezze e davanzali: senza, valgono misure comuni, e il programma dice quante sono. Ciò che decidi da te va detto a chi lo ha chiesto.',
      '4. Arredi, quote e il resto si aggiungono in arredi e in comandi di ogni piano.', '5. Prospetti e sezioni si ricavano dal modello: non si disegnano a mano. Con --formati ifc l\'edificio esce anche come modello in tre dimensioni per altri programmi.', '6. Il programma prova la pianta con le regole di progetto e scrive i controlli: togli gli errori e gli avvisi, e di\' quali consigli hai lasciato e perché.', '7. Per correggere cambia la descrizione e rifai tutto.'].join('\n')].join('\n\n') + '\n';
}

// una voce per riga: nome, misure (i simboli non ne hanno: sulla carta restano sempre uguali), titolo, se va a parete, fonte
const motVoce = v => '- ' + v.nome + (v.simbolo || !v.misure ? '' : ', ' + misura(v.misure[0]) + ' x ' + misura(v.misure[1])) + ': ' + (v.titolo || v.descrizione || v.nome) + (v.daParete ? ', da parete' : '') + (v.fonte && v.fonte.length ? ' [' + v.categoria + '; ' + libFonteTesto(v.fonte.map(x => [x.testo, x.pagina])) + (v.stato ? '; da verificare' : '') + ']' : ' [' + v.categoria + ']');
const motVoci = (voci, quante) => voci.slice(0, quante).map(motVoce).join('\n') + (voci.length > quante ? `\nAltre ${voci.length - quante}: aggiungi parole, una categoria o un altro filtro, oppure --quante ${voci.length}.` : '');
// motVicine(voci, cerca) -> le voci che hanno il maggior numero delle parole cercate, in qualunque ordine e senza badare all'ultima vocale:
// per chi ha scritto "corridoio larghezza" e la voce dice "larghezza dei corridoi"
function motVicine(voci, cerca) {
  const radici = cerca.toLowerCase().split(/\s+/).filter(p => p.length > 2).map(p => p.length > 4 ? p.replace(/[aeiou]+$/, '') : p), punti = v => radici.filter(r => libCorrisponde(v, r)).length;
  const con = voci.map(v => [v, punti(v)]), massimo = Math.max(0, ...con.map(x => x[1]));
  return massimo ? con.filter(x => x[1] === massimo).map(x => x[0]) : [];
}
