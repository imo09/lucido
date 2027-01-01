// COPIA DI SICUREZZA A SCHERMO (Buona prassi B22): esportare con o senza allegati, con il peso detto prima, e il promemoria. Il motore è 31-copia.js.

// esporta(): scarica un file con le preferenze, tutti i disegni e i blocchi personali. Il disegno aperto entra com'è adesso in memoria, anche se
// l'ultimo salvataggio non è riuscito: è il rimedio che la striscia propone. Se in archivio ci sono allegati chiede se portarli, e dice quanto pesa.
// con (vero o falso) decide senza chiedere; prima: la copia che si fa da sola prima di importare. Risponde quando il file è partito.
async function esporta({ con, prima = false } = {}) {
  const tutto = await magazzinoTutti(), disegni = tutto.disegni.filter(d => !W || d.id !== W.doc.id), allegati = await allegatiTutti();
  if (W) disegni.unshift(W.doc);
  const nome = '{{NOME}}-' + (prima ? 'prima-di-importare-' : 'copia-') + giorno(), libreria = libCopia(), texture = texCopia(), testo = pacchetto(D, disegni, tutto.illeggibili.concat(libCopiaGuasta(), texCopiaGuasta()), undefined, libreria, texture);
  // con un disegno che non si legge non si sa quali allegati usa: allora viaggiano tutti
  const voci = tutto.illeggibili.length ? allegati : copAllegatiDi(disegni, allegati), leggero = new Blob([testo]).size, pesante = leggero + voci.reduce((s, a) => s + (a.peso || 0), 0);
  const fai = async tutti => {
    let nomeFile = nome + '.json', mancanti = 0;
    if (tutti) {
      nomeFile = nome + COP_ESTENSIONE;
      const fatto = await copComponi(testo, voci, allegatoLeggi);
      mancanti = fatto.mancanti;
      scarica(nomeFile, new Blob(fatto.pezzi), 'application/octet-stream');
    } else scarica(nomeFile, testo);
    if (!prima) { copSegna({ quando: Date.now() }); if (percorso()[0] === 'impostazioni') disegna(); }
    avviso(mancanti ? conta(mancanti, 'allegato non si legge', 'allegati non si leggono') + ': copia senza' : 'Copia esportata: ' + nomeFile, mancanti ? { durata: 6 } : {});
  };
  if (!voci.length) return fai(false);
  if (con !== undefined) return fai(con);
  const scegli = tutti => { f.close(); fai(tutti); };
  const f = finestra('Esporta la copia',
    el('h2', { testo: 'Copia di sicurezza' }),
    el('p', { testo: copElenco([conta(disegni.length, 'disegno', 'disegni'), libQuanti(libreria), texQuante(texture)].filter(Boolean)) + ', con ' + conta(voci.length, 'allegato', 'allegati') + ': immagini, PDF e disegni messi sotto.' }),
    el('p', { testo: `Con gli allegati il file pesa ${copPeso(pesante)}, senza ${copPeso(leggero)}. Senza, i sottofondi vanno collegati di nuovo.` }),
    el('div.azioni', {},
      el('button.btn', { type: 'button', testo: 'Annulla', onclick: () => f.close() }),
      el('button.btn', { type: 'button', id: 'copia-senza', testo: 'Senza', onclick: () => scegli(false) }),
      el('button.btn.principale', { type: 'button', id: 'copia-con', testo: 'Con allegati', onclick: () => scegli(true) })));
}

// copRifai(allegati): gli allegati appena arrivati che il disegno aperto ha sotto si rileggono, perché un momento fa mancavano
function copRifai(allegati) { const ids = new Set(allegati.map(a => a.id)); if (W) for (const s of W.doc.sottofondi) if (ids.has(s.allegato)) rifPrepara(s.allegato, s.pagina, { daCapo: true }); }

// copUltima() -> "Ultima copia: 12/12/2026, 10:42", per le Impostazioni
function copUltima() { const { quando: q } = copMemoria(); return q ? 'Ultima copia: ' + quando(q) : 'Nessuna copia fatta da qui'; }
const COP_OGNI = [[7, '7 giorni'], [14, '14 giorni'], [30, '30 giorni'], [0, 'Mai']];

// Il promemoria: poco dopo l'avvio, un avviso con il pulsante Esporta. Al massimo una volta al giorno.
function copRicorda() {
  const giorni = D && !archivioChiuso ? copVecchia(INDICE, copMemoria(), D.imp.promemoria) : 0;
  if (!giorni) return false;
  avviso(copMemoria().quando ? `Ultima copia: ${giorni} giorni fa` : 'Disegni senza copia di sicurezza', { azione: { testo: 'Esporta', fai: () => esporta() }, durata: 12 });
  copSegna({ ricordato: Date.now() });
  return true;
}
setTimeout(copRicorda, 6000);
voceMenu({ menu: 'File', id: 'copia-sicurezza', titolo: 'Copia di sicurezza', icona: 'copiasicurezza', ordine: 63, fai: () => esporta() });
