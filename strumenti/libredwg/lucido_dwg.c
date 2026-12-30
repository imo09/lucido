/* lucido - ponte verso LibreDWG, compilato in WebAssembly da strumenti/libredwg/compila.sh.
   Due funzioni che lavorano su file del disco in memoria di Emscripten:
     lucido_dwg_dxf(ingresso, uscita)   legge un DWG e scrive un DXF in testo; risponde il codice di errore di LibreDWG
     lucido_dxf_dwg(ingresso, uscita)   legge un DXF in testo e scrive un DWG in formato 2000
     lucido_versione()                  la sigla dell'ultimo file letto, per esempio "AC1027"
   Licenza GPL-3.0-or-later, come LibreDWG. */
#include <stdio.h>
#include <string.h>
#include <emscripten.h>
#include "config.h"
#include <dwg.h>
#include "bits.h"

/* dichiarate negli header interni di LibreDWG (out_dxf.h, in_dxf.h), che non si possono includere insieme */
int dwg_write_dxf (Bit_Chain *restrict dat, Dwg_Data *restrict dwg);

static char ultima_versione[16] = "";

EMSCRIPTEN_KEEPALIVE
const char *lucido_versione (void) { return ultima_versione; }

EMSCRIPTEN_KEEPALIVE
const char *lucido_libreria (void) { return PACKAGE_VERSION; }

EMSCRIPTEN_KEEPALIVE
int lucido_dwg_dxf (const char *ingresso, const char *uscita)
{
  Dwg_Data dwg;
  Bit_Chain dat = { 0 };
  int errore;
  memset (&dwg, 0, sizeof (Dwg_Data));
  dwg.opts = 0;
  ultima_versione[0] = '\0';
  errore = dwg_read_file (ingresso, &dwg);
  if (errore >= DWG_ERR_CRITICAL)
    {
      dwg_free (&dwg);
      return errore;
    }
  strncpy (ultima_versione, dwg_version_type (dwg.header.from_version ? dwg.header.from_version : dwg.header.version), sizeof (ultima_versione) - 1);
  dat.version = dwg.header.version;
  dat.from_version = dwg.header.from_version;
  dat.fh = fopen (uscita, "wb");
  if (!dat.fh)
    {
      dwg_free (&dwg);
      return DWG_ERR_IOERROR;
    }
  errore = dwg_write_dxf (&dat, &dwg);
  fclose (dat.fh);
  dwg_free (&dwg);
  return errore;
}

EMSCRIPTEN_KEEPALIVE
int lucido_dxf_dwg (const char *ingresso, const char *uscita)
{
  Dwg_Data dwg;
  int errore;
  memset (&dwg, 0, sizeof (Dwg_Data));
  dwg.opts = 0;
  dwg.header.version = R_2000;
  errore = dxf_read_file (ingresso, &dwg);
  if (errore >= DWG_ERR_CRITICAL)
    {
      dwg_free (&dwg);
      return errore;
    }
  dwg.header.version = R_2000;
  if (dwg.header.from_version == R_INVALID)
    dwg.header.from_version = R_2000;
  errore = dwg_write_file (uscita, &dwg);
  dwg_free (&dwg);
  return errore;
}
