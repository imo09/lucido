#!/bin/bash
# Rifà lib/libredwg/libredwg.js e lib/libredwg/libredwg.wasm: LibreDWG compilata in WebAssembly, con lettura e scrittura.
# Uso:   bash strumenti/libredwg/compila.sh [cartella di lavoro]
# Servono: bash, git, curl, tar con xz, make, patch, python3 e circa 2 GB liberi. Scarica emsdk (github.com e storage.googleapis.com)
# e i sorgenti di LibreDWG (github.com). Dura una decina di minuti. I passi sono spiegati in docs/moduli/formati.md.
set -e
QUI=$(cd "$(dirname "$0")" && pwd)
RADICE=$(cd "$QUI/../.." && pwd)
LAVORO=${1:-${TMPDIR:-/tmp}/lucido-libredwg}
VERSIONE_LIBREDWG=0.13.3
mkdir -p "$LAVORO"
cd "$LAVORO"

# 1. Emscripten
if [ ! -d emsdk ]; then git clone --depth 1 https://github.com/emscripten-core/emsdk.git; fi
(cd emsdk && ./emsdk install latest && ./emsdk activate latest)
cd emsdk && . ./emsdk_env.sh && cd "$LAVORO"

# 2. sorgenti di LibreDWG: il pacchetto della versione, che ha già lo script configure
if [ ! -d "libredwg-$VERSIONE_LIBREDWG" ]; then
  curl -sL -o libredwg.tar.xz "https://github.com/LibreDWG/libredwg/releases/download/$VERSIONE_LIBREDWG/libredwg-$VERSIONE_LIBREDWG.tar.xz"
  tar xJf libredwg.tar.xz
  # le correzioni di lucido ai sorgenti (testi, quote e lucidi importati da DXF, velocità): senza, il DWG scritto perde rotazioni, allineamenti, disegno delle quote e penne
  patch -p1 -d "libredwg-$VERSIONE_LIBREDWG" < "$QUI/correzioni.patch"
fi

# 3. la libreria statica (la scrittura è compresa: non si passa --disable-write)
mkdir -p costruzione
cd costruzione
if [ ! -f src/.libs/libredwg.a ]; then
  emconfigure "../libredwg-$VERSIONE_LIBREDWG/configure" --disable-shared --disable-bindings --disable-python --disable-trace --enable-release --disable-werror CFLAGS="-O2"
  emmake make -C src -j4
fi
cd ..

# 4. il ponte e il modulo WebAssembly
emcc -O2 -DHAVE_CONFIG_H -I "libredwg-$VERSIONE_LIBREDWG/include" -I "libredwg-$VERSIONE_LIBREDWG/src" -I costruzione/src \
  "$QUI/lucido_dwg.c" costruzione/src/.libs/libredwg.a -o "$RADICE/lib/libredwg/libredwg.js" \
  -sMODULARIZE=1 -sEXPORT_NAME=LibreDWG -sENVIRONMENT=web,worker,node -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=67108864 \
  -sSTACK_SIZE=5242880 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,ccall,UTF8ToString
cp "libredwg-$VERSIONE_LIBREDWG/COPYING" "$RADICE/lib/libredwg/COPYING"
ls -l "$RADICE/lib/libredwg"
