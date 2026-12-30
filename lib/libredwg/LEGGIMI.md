# LibreDWG in WebAssembly

Convertitore fra DWG e DXF usato da lucido per leggere e scrivere i file DWG. Non entra nella pagina: il lavoratore `dwg-lavoratore.js` lo carica solo quando si apre o si salva un DWG.

| File | Che cos'è |
|---|---|
| `libredwg.wasm`, `libredwg.js` | LibreDWG 0.13.3 compilata con Emscripten, più il codice di colla generato da Emscripten |
| `dwg-lavoratore.js` | il Web Worker di lucido che chiama la libreria |
| `COPYING` | la licenza di LibreDWG: GNU GPL versione 3 o successiva |

Provenienza: sorgenti di LibreDWG 0.13.3, dal pacchetto `libredwg-0.13.3.tar.xz` pubblicato fra le versioni del progetto GNU LibreDWG su GitHub (LibreDWG/libredwg). Copyright Free Software Foundation, Inc.

Modifiche ai sorgenti: quattro correzioni a `src/in_dxf.c`, scritte in `strumenti/libredwg/correzioni.patch` (rotazione e allineamento dei testi importati da DXF; blocco delle quote importate da DXF; penna, blocco e spegnimento dei lucidi importati da DXF; lettura del DXF non più lenta in modo quadratico). Il ponte `strumenti/libredwg/lucido_dwg.c` espone tre funzioni: da DWG a DXF, da DXF a DWG in formato 2000, versione dell'ultimo file letto.

Come si rifà: `bash strumenti/libredwg/compila.sh`. I passi sono spiegati in `docs/moduli/formati.md`.
