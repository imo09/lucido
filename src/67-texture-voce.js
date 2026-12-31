// TEXTURE PERSONALI SU DROPBOX: la voce che viaggia con i disegni (contratti, K4), come quella dei blocchi (67-libreria-voce.js). Senza pagina:
// si provano con node. Il valore è lo stesso del deposito: { versione, blocchi: { NOME: definizione }, storia }.
function texVoceMia() { try { return texGrezze(); } catch (e) { throw new SincErrore('illeggibile', 'Le texture personali di questo dispositivo non si leggono'); } }
sincVoce({
  nome: 'texture', titolo: 'Texture personali',
  leggi: async () => texVoceMia(),
  scrivi: async (valore, letto) => {
    libVoceBuona(valore);
    if (sincTesto(texVoceMia()) !== sincTesto(letto)) return false;
    try { texGrezzeScrivi(valore); } catch (e) { throw new SincErrore('spazio', 'Sul dispositivo non c\'è posto per le texture personali'); }
    return true;
  },
  unisci: async (mio, altro) => libUnisci(mio, libVoceBuona(altro))
});
