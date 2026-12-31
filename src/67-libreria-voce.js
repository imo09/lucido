// LIBRERIA PERSONALE SU DROPBOX: la voce che viaggia con i disegni (contratti, K4; docs/moduli/sincronizza.md). Senza pagina: si provano con node.
// Che cosa c'è dentro e come si uniscono due librerie: 37-libreria-unione.js.
function libVoceBuona(v) {
  if (v && v.versione > LIB_VALORE) throw new SincErrore('piuNuovo', 'Scritto da una versione più nuova: aggiorna l\'app');
  if (!v || !v.blocchi || typeof v.blocchi !== 'object' || Array.isArray(v.blocchi)) throw new SincErrore('illeggibile', 'Su Dropbox c\'è un file che non si legge');
  return v;
}
function libVoceMia() { try { return libGrezza(); } catch (e) { throw new SincErrore('illeggibile', 'La libreria personale di questo dispositivo non si legge'); } }
sincVoce({
  nome: 'libreria', titolo: 'Libreria personale',
  leggi: async () => libVoceMia(),
  scrivi: async (valore, letto) => {
    libVoceBuona(valore);
    if (sincTesto(libVoceMia()) !== sincTesto(letto)) return false;
    try { libGrezzaScrivi(valore); } catch (e) { throw new SincErrore('spazio', 'Sul dispositivo non c\'è posto per la libreria personale'); }
    return true;
  },
  unisci: async (mio, altro) => libUnisci(mio, libVoceBuona(altro))
});
