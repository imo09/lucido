// DISEGNI: l'elenco dei disegni tenuti in questo browser (schermata #disegni) e ciò che si fa a un disegno intero:
// nuovo, apri, rinomina, elimina, apri da un file, scarica in un file. I file passano dallo strato dei formati (27-formati-file.js).

const NON_LETTI = new Set();   // gli id dei disegni che l'archivio non è riuscito a leggere: restano dove sono, si scaricano o si eliminano

function vistaDisegni() {
  return [
    el('div.azioni', {},
      el('button.btn.principale', { type: 'button', id: 'disegno-nuovo', testo: 'Nuovo disegno', onclick: async () => { await nuovoDisegno(); location.hash = '#'; } }),
      el('button.btn', { type: 'button', id: 'disegno-da-file', testo: 'Apri un file', onclick: () => apriFile() }), info('disegni')),
    INDICE.length ? el('section.scheda.blocco', {}, el('ul.elenco.disegni', {}, INDICE.map(v => {
      const aperto = W && W.doc.id === v.id, rotto = NON_LETTI.has(v.id);
      return el('li', {},
        el('button.apri', { type: 'button', id: 'apri-' + v.id, 'aria-current': aperto ? 'true' : false, onclick: () => apriDaElenco(v.id) },
          el('b', { testo: v.nome }), el('span', { testo: rotto ? 'Non si legge: scaricalo o eliminalo' : conta(v.oggetti, 'oggetto', 'oggetti') + ', ' + quando(v.modificato) + (aperto ? ', aperto' : '') })),
        rotto ? el('button.bi', { type: 'button', id: 'scarica-' + v.id, 'aria-label': 'Scarica i dati di ' + v.nome, onclick: async () => { const letto = await magazzinoLeggi(v.id); if (letto.grezzo) scaricaDaParte(letto.grezzo); } }, icona('scarica'))
          : el('button.bi', { type: 'button', id: 'rinomina-' + v.id, 'aria-label': 'Rinomina ' + v.nome, onclick: () => rinominaDisegno(v.id, v.nome) }, icona('matita')),
        el('button.bi', { type: 'button', id: 'elimina-' + v.id, 'aria-label': 'Elimina ' + v.nome, onclick: () => eliminaDisegno(v.id) }, icona('cestino')));
    }))) : el('section.scheda.blocco', {}, el('p', { testo: archivioChiuso ? 'Il browser non concede l\'archivio: i disegni restano solo finché l\'app è aperta.' : 'Nessun disegno salvato.' }))
  ];
}
schermata({ nome: 'disegni', titolo: 'Disegni', vista: vistaDisegni });
alla('indice', () => { if (document.body.dataset.vista === 'disegni') disegna(); });

async function apriDaElenco(id) {
  const esito = await apriDisegno(id);
  if (esito === 'ok') { location.hash = '#'; return; }
  if (esito === 'illeggibile') { NON_LETTI.add(id); disegna(); }
  avviso({ illeggibile: 'Questo disegno non si legge: è rimasto com\'è', assente: 'Questo disegno non c\'è più', chiuso: 'Archivio negato', 'non-salvato': 'Prima va salvato il disegno aperto' }[esito], { durata: 6 });
  if (esito === 'assente') aggiornaIndice();
}

// rinominaDisegno(id, nomeDiAdesso): chiede il nome in una finestra. Per il disegno aperto è un passo che si annulla.
function rinominaDisegno(id, attuale) {
  const campo = el('input.casella', { id: 'nome-disegno', value: attuale, maxlength: 80, autocomplete: 'off', 'aria-describedby': 'errore-nome' });
  const f = finestra('Rinomina',
    el('h2', { testo: 'Rinomina il disegno' }),
    el('form.modulo', { novalidate: true, onsubmit: async e => {
      e.preventDefault();
      const nome = campo.value.trim();
      if (!nome) { campo.setAttribute('aria-invalid', 'true'); document.getElementById('errore-nome').textContent = 'Manca il nome.'; campo.focus(); return; }
      f.close();
      if (W && W.doc.id === id) { if (nome !== W.doc.nome) { W.registro.esegui('Rinomina', t => t.documento({ nome })); await salvaDisegno(); } }
      else { const letto = await magazzinoLeggi(id); if (letto.esito !== 'ok' || !await magazzinoSalva({ ...letto.doc, nome })) return void avviso('Il nome non si è salvato', { durata: 6 }); await aggiornaIndice(); }
      avviso('Rinominato: ' + nome);
    } },
      el('label.etichetta', { for: 'nome-disegno', testo: 'Nome' }), campo, el('p.errore', { id: 'errore-nome', role: 'alert' }),
      el('div.azioni', {}, el('button.btn', { type: 'button', testo: 'Annulla', onclick: () => f.close() }), el('button.btn.principale', { type: 'submit', id: 'salva-nome', testo: 'Salva' }))));
  campo.select();
}

// eliminaDisegno(id): non chiede conferma, l'avviso in basso offre "Annulla" (S30). Se era quello aperto, si passa al più recente o a uno nuovo.
async function eliminaDisegno(id) {
  const letto = await magazzinoLeggi(id), voce = INDICE.find(v => v.id === id), eraAperto = W && W.doc.id === id;
  if (eraAperto) { clearTimeout(orologioDisegno); W.sessione.termina(); }
  const copiaDoc = eraAperto ? W.doc : letto.doc || null;
  if (!await magazzinoElimina(id)) return void avviso('Non si è eliminato', { durata: 6 });
  NON_LETTI.delete(id);
  if (canale) canale.postMessage({ tipo: 'eliminato', id, scheda: SCHEDA });
  await aggiornaIndice();
  if (eraAperto) { W = null; await apriUltimo(); }
  disegna();
  avviso('Eliminato: ' + (voce ? voce.nome : 'disegno'), copiaDoc ? { azione: { testo: 'Annulla', fai: async () => { if (!await magazzinoSalva(copiaDoc, { tenere: true })) return void avviso('Non si è potuto rimettere', { durata: 6 }); await aggiornaIndice(); disegna(); } } } : {});
}

// apriUltimo(): apre l'ultimo disegno usato, o il più recente che si legge; se non ce ne sono ne crea uno. È ciò che fa l'app alla partenza.
async function apriUltimo() {
  const elenco = await aggiornaIndice();
  if (elenco.esito === 'chiuso') { archivioChiuso = true; lavoroApri(docNuovo('Disegno 1')); return 'chiuso'; }
  let ultimo = null;
  try { ultimo = localStorage.getItem('{{NOME}}-ultimo'); } catch (e) { /* si apre il più recente */ }
  for (const voce of [...INDICE.filter(v => v.id === ultimo), ...INDICE.filter(v => v.id !== ultimo)]) {
    const esito = await apriDisegno(voce.id);
    if (esito === 'ok') return 'ok';
    if (esito === 'illeggibile') { NON_LETTI.add(voce.id); avviso('Un disegno non si legge: è in Disegni', { durata: 8 }); }
  }
  await nuovoDisegno();
  return 'nuovo';
}

// apriFile(): fa scegliere un file fra i formati che l'app sa leggere e lo apre come disegno nuovo. Un file con l'id di un disegno
// già in archivio si apre in copia, così non lo sostituisce; lo stesso per i formati che si lavorano sempre in copia (DWG).
function apriFile() {
  if (document.getElementById('scelta-disegno')) document.getElementById('scelta-disegno').remove();
  const scelta = el('input', { type: 'file', id: 'scelta-disegno', hidden: true, accept: estensioniLeggibili().join(','), onchange: async () => {
    scelta.remove();
    const file = scelta.files[0], conv = convertitoreDi(file.name);
    try {
      const letto = await formatoLeggi(file.name, conv && conv.binario ? await file.arrayBuffer() : await file.text());
      const copiato = INDICE.some(v => v.id === letto.doc.id);
      if (copiato) letto.doc.id = idCasuale('d');
      await nuovoDisegno(null, letto.doc);
      location.hash = '#';
      if (rqEVuoto(docIngombro(W.doc)) === false && !letto.doc.vista) faiComando('zoom', { modo: 'estensioni' }, 'codice');
      avviso(letto.copia ? 'Aperto in copia: l\'originale resta com\'è' : copiato ? 'Aperto come copia: ' + W.doc.nome : 'Aperto: ' + W.doc.nome, { durata: 6 });
      for (const nota of letto.avvisi) W.sessione.scrivi('nota', nota);
    } catch (e) { if (!e.utente) throw e; avviso(e.message, { durata: 6 }); }
  } });
  document.body.append(scelta);
  scelta.click();
}

// scaricaDisegno('lucido'): scrive il disegno aperto in un formato e lo fa scaricare
async function scaricaDisegno(formato) {
  try { const f = await formatoScrivi(formato, W.doc); scarica(f.nomeFile, f.contenuto, f.mime); avviso('Scaricato: ' + f.nomeFile); }
  catch (e) { if (!e.utente) throw e; avviso(e.message, { durata: 6 }); }
}
