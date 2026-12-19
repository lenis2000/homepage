/*
em++ 2025-11-18-double-dimer-gamma.cpp -o ../../js/2025-11-18-double-dimer-gamma.js \
 -s WASM=1 \
 -s ASYNCIFY=1 \
 -s "EXPORTED_FUNCTIONS=['_simulateBiasedGamma','_freeString','_getProgress']" \
 -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString"]' \
 -s ALLOW_MEMORY_GROWTH=1 \
 -s INITIAL_MEMORY=16MB \
 -s ENVIRONMENT=web \
 -s SINGLE_FILE=1 \
 -fexceptions -O3 -flto
*/

#include "double-dimer.h"

using namespace aztec_shuffling;

extern "C" EMSCRIPTEN_KEEPALIVE
char* simulateBiasedGamma(int n, double alpha, double beta) {
    return double_dimer::samplePair(n, [=] {
        return generateGammaEdgeWeights(n, alpha, beta);
    });
}
