/*
em++ 2025-05-27-double-dimer.cpp -o ../../js/2025-05-27-double-dimer.js \
 -s WASM=1 \
 -s ASYNCIFY=1 \
 -s "EXPORTED_FUNCTIONS=['_simulateAztec','_simulateAztecWithWeights','_simulateAztecWithWeightsAndDist','_freeString','_getProgress']" \
 -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString"]' \
 -s ALLOW_MEMORY_GROWTH=1 \
 -s INITIAL_MEMORY=16MB \
 -s ENVIRONMENT=web \
 -s SINGLE_FILE=1 \
 -fexceptions -O3 -flto
*/

#include "double-dimer.h"

using namespace aztec_shuffling;

extern "C" {

// The pages use 0 for Bernoulli, 1 for lognormal, and 2 for Gamma weights.
EMSCRIPTEN_KEEPALIVE
char* simulateAztecWithWeightsAndDist(int n, int distType, double param1, double param2, double param3) {
    return double_dimer::samplePair(n, [=] {
        if (distType == 2) return generateGammaEdgeWeights(n, param1, param1);

        MatrixDouble weights(2*n, 2*n);
        if (distType == 1) {
            std::normal_distribution<> normal(0.0, 1.0);
            for (int i = 0; i < 2*n; ++i)
                for (int j = 0; j < 2*n; ++j)
                    weights[i][j] = std::exp(param1 * normal(shuffleRng));
        } else {
            for (int i = 0; i < 2*n; ++i)
                for (int j = 0; j < 2*n; ++j)
                    weights[i][j] = shuffleRng.next_double() < param3 ? param1 : param2;
        }
        return weights;
    });
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztecWithWeights(int n, double value1, double value2, double prob1) {
    return simulateAztecWithWeightsAndDist(n, 0, value1, value2, prob1);
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztec(int n) {
    return simulateAztecWithWeights(n, 0.5, 1.5, 0.5);
}

} // extern "C"
