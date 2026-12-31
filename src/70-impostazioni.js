// IMPOSTAZIONI. Si aprono solo dall'ingranaggio in barra (Regola R3). La Guida (R5) è la schermata di 66-guida.js.
// Le sezioni dei moduli arrivano da sezioneImpostazioni (54-registri.js) e stanno fra Dati e il piede.

const TEMI = [['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']];
const AVVII = [['tempo', 'A tempo'], ['tocco', 'A tocco'], ['no', 'Spenta']];   // le tre scelte della Regola R1
const nomeDi = (elenco, valore) => elenco.find(([v]) => v === valore)[1];

function vistaImpostazioni() {
  const daParte = datiDaParte();
  return [
    sezione('aspetto', 'Aspetto', 'Tema ' + nomeDi(TEMI, D.imp.tema).toLowerCase(),
      campo('Tema', info('tema'), segmenti('tema', 'Tema', TEMI, D.imp.tema, v => imposta('tema', v))),
      campo('Schermata di avvio', info('avvio'), segmenti('avvio', 'Schermata di avvio', AVVII, D.imp.avvio, v => imposta('avvio', v)))),

    sezione('aiuto', 'Aiuto', D.imp.aiuti ? 'Icone accese' : 'Icone spente',
      el('div.riga', {}, el('span.etichetta', { testo: 'Icone di aiuto' }), info('aiuti'), el('span.cresce'),
        interruttore('aiuti', 'Icone di aiuto', D.imp.aiuti, v => imposta('aiuti', v))),
      el('a.btn', { href: '#guida', id: 'apri-guida', testo: 'Apri la Guida' })),

    sezione('dati', 'Dati', riassuntoDati(D) + (salvatoAlle ? ', salvato ' + ora(salvatoAlle) : ''),
      el('a.btn', { href: '#disegni', id: 'apri-elenco', testo: 'Disegni' }),
      campo('Copia di sicurezza', info('copia'), el('div.azioni', {},
        el('button.btn', { type: 'button', id: 'esporta', testo: 'Esporta', onclick: () => esporta() }),
        el('button.btn', { type: 'button', id: 'importa', testo: 'Importa', onclick: importa }))),
      el('ul.sinc-righe', {}, el('li', { id: 'copia-ultima', testo: copUltima() })),
      campo('Ricorda la copia', info('copia-promemoria'), segmenti('promemoria', 'Ricorda la copia', COP_OGNI, D.imp.promemoria, v => imposta('promemoria', v))),
      daParte !== null && el('div.riga', {}, el('span.etichetta.cresce', { testo: 'Dati messi da parte' }),
        el('button.btn', { type: 'button', id: 'scarica-da-parte', testo: 'Scarica i dati', onclick: () => scaricaDaParte(daParte) }))),

    ...sezioniImpostazioni().map(s => s.vista()),

    // versione e firma in fondo (R2, R7): lo stesso numero della schermata di avvio, perché arriva dalla stessa fonte (R11).
    // Se una versione nuova aspetta, qui resta il pulsante per passarci anche dopo che l'avviso è andato via (R9).
    el('footer.piede', {}, el('span', { testo: '{{NOME}}' }), el('span.mono', { id: 'versione', testo: 'versione {{VERSIONE}}' }), el('b', { testo: 'nautargo' }),
      aggiorna && el('button.btn', { type: 'button', id: 'aggiorna', testo: 'Aggiorna alla versione nuova', onclick: aggiorna }))
  ];
}

// ---------- copia di sicurezza (Buona prassi B22) ----------

// esporta() e il promemoria sono in 70-copia.js.

function scaricaDaParte(grezzo) { scarica('{{NOME}}-dati-da-parte-' + giorno() + '.txt', grezzo, 'text/plain'); }

// Importa: si sceglie il file, l'app dice che cosa cambierebbe, poi si sceglie fra Unisci e Sostituisci (errore E11).
// In tutti e due i casi prima si esporta una copia dei dati di adesso: è da lì che si torna indietro quando "Annulla" non c'è più.
function importa() {
  if (document.getElementById('scelta-file')) document.getElementById('scelta-file').remove();
  const scelta = el('input', { type: 'file', id: 'scelta-file', hidden: true, accept: '.json,.txt,.' + FORMATO_DOC + ',' + COP_ESTENSIONE + ',application/json', onchange: async () => {
    scelta.remove();
    let nuovi;
    try { nuovi = await copApri(scelta.files[0]); }
    catch (errore) { avviso(errore.message, { durata: 6 }); return; }   // il messaggio dice che cosa non va nel file
    await aggiornaIndice();
    const soloPreferenze = !nuovi.disegni.length && nuovi.dati, qui = await allegatiTutti(), rimessi = nuovi.allegati.length ? copDaMettere(nuovi.allegati, [...nuovi.disegni, ...(await magazzinoTutti()).disegni], qui).length : 0;
    const personali = (l, t) => [libQuanti(l), texQuante(t)].filter(Boolean).join(' e '), blocchi = personali(nuovi.libreria, nuovi.texture), miei = personali(libCopia(), texCopia()), cose = nuovi.texture || texCopia() ? 'i blocchi e le texture personali' : 'i blocchi personali';
    const tengo = [!libQuanti(nuovi.libreria) && libQuanti(libCopia()) && 'i tuoi blocchi personali', !nuovi.texture && texCopia() && 'le tue texture personali'].filter(Boolean).join(' e ');
    const novita = [novitaDisegni(INDICE, nuovi.disegni), libCopiaNovita(nuovi.libreria), texCopiaNovita(nuovi.texture), rimessi && conta(rimessi, 'allegato', 'allegati')].filter(Boolean).join(', ');
    const nelFile = [soloPreferenze ? (blocchi ? 'le preferenze' : 'solo le preferenze') : riassuntoDati(nuovi.dati, nuovi.disegni.length), blocchi, nuovi.allegati.length && conta(nuovi.allegati.length, 'allegato', 'allegati')].filter(Boolean);
    const peso = qui.reduce((s, a) => s + (a.peso || 0), 0), copiaPrima = 'Prima, in ogni caso, si esporta una copia dei dati di adesso' + (peso ? `, con gli allegati se sostituisci (${copPeso(peso)}).` : '.');
    const f = finestra('Importa',
      el('h2', { testo: 'Importa' }),
      el('p', { testo: `Nel file: ${copElenco(nelFile)}. Qui: ${copElenco([riassuntoDati(D), miei].filter(Boolean))}.` }),
      el('p', { testo: novita ? `Unisci: ${novita}. Il resto non cambia.` : 'Il file non porta nulla di nuovo: non c\'è niente da unire.' }),
      el('p', { testo: (soloPreferenze ? `Sostituisci: entrano le preferenze${blocchi && ' e ' + cose} del file, i disegni restano. `
        : `Sostituisci: resta solo il contenuto del file${tengo ? ', con ' + tengo + ', che il file non porta' : ''}. `) + copiaPrima }),
      (!soloPreferenze || blocchi) && sincConto() && el('p', { id: 'importa-avviso-sincronia', testo: 'Sincronizzazione accesa: i disegni' + (cose.length > 20 ? ', ' : ' e ') + cose + ' che Sostituisci toglie da qui spariscono anche dagli altri dispositivi.' }),
      el('div.azioni', {},
        el('button.btn', { type: 'button', testo: 'Annulla', onclick: () => f.close() }),
        el('button.btn', { type: 'button', id: 'sostituisci', testo: 'Sostituisci', onclick: () => { f.close(); applicaImportazione(nuovi, true); } }),
        novita !== '' && el('button.btn.principale', { type: 'button', id: 'unisci', testo: 'Unisci', onclick: () => { f.close(); applicaImportazione(nuovi, false); } })));
  } });
  document.body.append(scelta);
  scelta.click();
}

// mettiDisegni(disegni, sostituisci) -> promessa di true se tutte le scritture sono riuscite.
// Sostituisci: l'archivio diventa uguale all'elenco. Unisci: entra solo ciò che manca o è più recente. I disegni che non si leggono non si toccano mai.
async function mettiDisegni(disegni, sostituisci) {
  let riuscito = true;
  const presenti = new Map(INDICE.map(v => [v.id, v.modificato || 0])), tenuti = new Set(disegni.map(d => d.id));
  if (sostituisci) for (const id of presenti.keys()) if (!tenuti.has(id) && !NON_LETTI.has(id) && (await magazzinoLeggi(id)).esito === 'ok') riuscito = await magazzinoElimina(id) && riuscito;
  for (const d of disegni) if (sostituisci || !presenti.has(d.id) || (d.modificato || 0) > presenti.get(d.id)) riuscito = await magazzinoSalva(copia(d), { tenere: true }) && riuscito;
  await aggiornaIndice();
  return riuscito;
}

async function applicaImportazione(nuovi, sostituisci) {
  inCorso++;
  const prima = { dati: D, disegni: (await magazzinoTutti()).disegni.filter(d => !W || d.id !== W.doc.id).concat(W ? [copia(W.doc)] : []), aperto: W ? W.doc.id : null, libreria: libQui(), texture: texQui() };
  await esporta({ con: sostituisci, prima: true });   // la copia di sicurezza, sempre (B22); con gli allegati quando un disegno può sparire
  // prima gli allegati, poi i disegni che li nominano. Se non ci stanno non si cambia nulla
  const mancano = archivioChiuso ? [] : copDaMettere(nuovi.allegati, sostituisci ? nuovi.disegni : [...nuovi.disegni, ...prima.disegni], await allegatiTutti());
  if (!await copMetti(mancano)) { inCorso--; avviso('Allegati troppo grandi: nulla è cambiato', { durata: 6 }); return; }
  // metti(): scrive preferenze e disegni, riapre il disegno che era aperto (o il più recente) e ridisegna. Risponde se tutto è salvato.
  const metti = async (dati, disegni, tutto, libreria, texture) => {
    clearTimeout(orologioDisegno);
    const cambiaDisegni = tutto ? disegni.length > 0 || !dati : true, scritti = !cambiaDisegni || archivioChiuso || await mettiDisegni(disegni, tutto);
    const personali = [!libreria || libCopiaMetti(libreria, tutto), !texture || texCopiaMetti(texture, tutto)], blocchi = personali.every(Boolean);
    if (dati) D = dati;
    const salvato = salva();
    if (cambiaDisegni && !archivioChiuso) { W = null; await apriUltimo(); }
    copRifai(mancano);
    applicaPreferenze(); disegna();
    return scritti && blocchi && salvato;
  };
  const riuscito = await metti(sostituisci ? nuovi.dati : null, nuovi.disegni, sostituisci, nuovi.libreria, nuovi.texture);
  inCorso--;
  const esito = riuscito ? (sostituisci ? 'Dati sostituiti' : 'Dati uniti') : (sostituisci ? 'Sostituiti, non salvati' : 'Uniti, non salvati');   // non dice "fatto" se il salvataggio non è riuscito
  const segno = modifiche;
  // "Annulla" rimette i dati di prima, ma solo finché non sono cambiati ancora (qui o in un'altra scheda):
  // dopo, tornare alla fotografia cancellerebbe quelle modifiche. Resta la copia esportata.
  avviso(esito, { azione: { testo: 'Annulla', fai: async () => {
    if (modifiche !== segno) { avviso('Non più annullabile: c\'è la copia', { durata: 6 }); return; }
    try { if (prima.aperto) localStorage.setItem('{{NOME}}-ultimo', prima.aperto); } catch (e) { /* si riaprirà il più recente */ }
    inCorso++;
    try { await metti(prima.dati, prima.disegni, true, nuovi.libreria && prima.libreria, nuovi.texture && prima.texture); } finally { inCorso--; }
  } } });
}

schermata({ nome: 'impostazioni', titolo: 'Impostazioni', vista: vistaImpostazioni });
