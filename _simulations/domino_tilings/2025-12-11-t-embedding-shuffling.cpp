/*
  2025-12-11-t-embedding-shuffling.cpp

  Weighted EKLP shuffling for the T-embedding page random sampler.

  Build from _simulations/domino_tilings:

  em++ 2025-12-11-t-embedding-shuffling.cpp -o 2025-12-11-t-embedding-shuffling.js \
    -s WASM=1 \
    -s ASYNCIFY=1 \
    -s MODULARIZE=1 \
    -s 'EXPORT_NAME="createShufflingModule"' \
    -s "EXPORTED_FUNCTIONS=['_simulateAztecWithWeightMatrix','_simulateAztecGammaDirect','_simulateAztecPeriodicDirect','_simulateAztecIIDDirect','_simulateAztecDoubleDimer','_freeString','_getProgress','_malloc','_free']" \
    -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString","setValue","getValue","HEAPF64","HEAPU8"]' \
    -s ALLOW_MEMORY_GROWTH=1 \
    -s INITIAL_MEMORY=16MB \
    -s ENVIRONMENT=web \
    -fexceptions \
    -s SINGLE_FILE=1 \
    -O3 -flto && mv 2025-12-11-t-embedding-shuffling.js ../../js/
*/

#include "aztec-shuffling.h"

using namespace std;
using namespace aztec_shuffling;

static constexpr int kMaxSupportedN = 1500;

static int checkedN(int n) {
    if (n < 1) {
        throw std::runtime_error("N must be at least 1");
    }
    if (n > kMaxSupportedN) {
        throw std::runtime_error("N exceeds supported maximum " + std::to_string(kMaxSupportedN));
    }
    return n;
}

static void appendJsonNumber(string& json, double value) {
    char buf[32];
    const int len = std::snprintf(buf, sizeof(buf), "%.15g", value);
    if (len > 0) {
        json.append(buf, static_cast<size_t>(len));
    }
}

static void appendDominoJSON(string& json, bool& first, double x, double y, double w, double h, const char* color) {
    if (!first) {
        json.push_back(',');
    } else {
        first = false;
    }

    json += "{\"x\":";
    appendJsonNumber(json, x);
    json += ",\"y\":";
    appendJsonNumber(json, y);
    json += ",\"w\":";
    appendJsonNumber(json, w);
    json += ",\"h\":";
    appendJsonNumber(json, h);
    json += ",\"color\":\"";
    json += color;
    json += "\"}";
}

static bool appendStandardDominoFromMarker(string& json, bool& first, int i, int j, int size) {
    const bool oddI = i & 1;
    const bool oddJ = j & 1;
    double x;
    double y;
    double w;
    double h;
    const char* color;

    if (oddI && oddJ) {
        color = "blue";
        x = j - i - 2;
        y = size + 1 - (i + j) - 1;
        w = 4;
        h = 2;
    } else if (oddI && !oddJ) {
        color = "yellow";
        x = j - i - 1;
        y = size + 1 - (i + j) - 2;
        w = 2;
        h = 4;
    } else if (!oddI && !oddJ) {
        color = "green";
        x = j - i - 2;
        y = size + 1 - (i + j) - 1;
        w = 4;
        h = 2;
    } else if (!oddI && oddJ) {
        color = "red";
        x = j - i - 1;
        y = size + 1 - (i + j) - 2;
        w = 2;
        h = 4;
    } else {
        return false;
    }

    appendDominoJSON(json, first, x, y, w, h, color);
    return true;
}

static void appendDominoConfig(string& json, const Config& config) {
    bool first = true;
    const int size = 2*(config.size()-2);

    for (int i = 0; i < size; ++i) {
        for (int j = 0; j < size; ++j) {
            if (config[1+i/2][1+j/2] & (1 << (2*(i&1) + (j&1)))) {
                appendStandardDominoFromMarker(json, first, i, j, size);
            }
        }
    }
}

static string serializeDominoConfig(const Config& config) {
    const int size = 2*(config.size()-2);
    string json;
    json.reserve(std::max<size_t>(2, static_cast<size_t>(size) * static_cast<size_t>(size) * 24));
    json.push_back('[');
    appendDominoConfig(json, config);
    json.push_back(']');
    return json;
}

static string serializeDoubleDimerConfig(const Config& config1, const Config& config2) {
    const int size = 2*(config1.size()-2);
    string json;
    json.reserve(std::max<size_t>(32, static_cast<size_t>(size) * static_cast<size_t>(size) * 48));
    json += "{\"config1\":[";
    appendDominoConfig(json, config1);
    json += "],\"config2\":[";
    appendDominoConfig(json, config2);
    json += "]}";
    return json;
}

static char* makeCString(const string& value) {
    char* out = static_cast<char*>(std::malloc(value.size() + 1));
    if (!out) {
        return nullptr;
    }
    std::memcpy(out, value.c_str(), value.size() + 1);
    return out;
}

static string escapeJsonString(const string& value) {
    string escaped;
    escaped.reserve(value.size());
    for (char c : value) {
        switch (c) {
            case '"':
            case '\\':
                escaped.push_back('\\');
                escaped.push_back(c);
                break;
            case '\n':
                escaped += "\\n";
                break;
            case '\r':
                escaped += "\\r";
                break;
            case '\t':
                escaped += "\\t";
                break;
            default:
                escaped.push_back(c);
                break;
        }
    }
    return escaped;
}

static char* makeErrorCString(const string& message) {
    string error = string("{\"error\":\"") + escapeJsonString(message) + "\"}";
    return makeCString(error);
}

static MatrixDouble copyWeightMatrixFromPointer(int n, const double* weights) {
    if (!weights) {
        throw std::runtime_error("Weight pointer is null");
    }

    return MatrixDouble(2*n, weights);
}

static MatrixDouble generatePeriodicEdgeWeights(
    int n,
    int k,
    int l,
    const double* alphaWeights,
    const double* betaWeights,
    const double* gammaWeights) {

    if (k < 1 || l < 1) {
        throw std::runtime_error("Periodic dimensions must be positive");
    }
    if (!alphaWeights || !betaWeights || !gammaWeights) {
        throw std::runtime_error("Periodic weight pointer is null");
    }

    const int dim = 2 * n;
    MatrixDouble weights(dim, dim, 1.0);

    for (int cellI = 0; cellI < n; ++cellI) {
        for (int cellJ = 0; cellJ < n; ++cellJ) {
            const int pi = ((cellI % k) + k) % k;
            const int pj = ((cellJ % l) + l) % l;
            const size_t idx = static_cast<size_t>(pi) * static_cast<size_t>(l) + static_cast<size_t>(pj);
            const double alpha = alphaWeights[idx];
            const double beta = betaWeights[idx];
            const double gamma = gammaWeights[idx];
            if (!std::isfinite(alpha) || !std::isfinite(beta) || !std::isfinite(gamma)) {
                throw std::runtime_error("Periodic weights must be finite");
            }
            if (alpha <= 0.0 || beta <= 0.0 || gamma <= 0.0) {
                throw std::runtime_error("Periodic weights must be positive");
            }

            const int row = 2 * cellI;
            const int col = 2 * cellJ;
            weights[row][col + 1] = alpha;
            weights[row][col] = beta;
            weights[row + 1][col] = gamma;
        }
    }

    return weights;
}

static string runSingleSampleJSON(MatrixDouble& weights) {
    PackedDecisionPyramid decisions;
    computeDecisionPyramids(weights, decisions, nullptr, 0, 20);
    Config dominoConfig = aztecgen(decisions, 20, 95);
    progressCounter = 100;
    return serializeDominoConfig(dominoConfig);
}

static string runDoubleDimerSampleJSON(MatrixDouble& weights) {
    PackedDecisionPyramid decisions1;
    PackedDecisionPyramid decisions2;
    computeDecisionPyramids(weights, decisions1, &decisions2, 0, 20);

    Config dominoConfig1 = aztecgen(decisions1, 20, 57);
    Config dominoConfig2 = aztecgen(decisions2, 57, 95);

    progressCounter = 100;
    return serializeDoubleDimerConfig(dominoConfig1, dominoConfig2);
}

static char* returnJSON(const string& json) {
    char* out = makeCString(json);
    if (!out) {
        throw std::runtime_error("Failed to allocate memory for output");
    }
    return out;
}

static char* returnError(const std::exception& e) {
    progressCounter = 100;
    return makeErrorCString(e.what());
}

// The page reads byte masks directly. Keep the JSON exports below for
// existing callers, including the standalone talks using this bundle.
static void copyMarkers(const Config& config, uint8_t* dest, int n) {
    for (int i = 1; i <= n; ++i)
        std::memcpy(dest + (i-1)*n, config[i] + 1, n);
}

extern "C" {

EMSCRIPTEN_KEEPALIVE
uint8_t* simulateAztecPacked(int n, double* input, int two) {
    try {
        progressCounter = 0;
        n = checkedN(n);
        PackedDecisionPyramid primary, secondary;
        if (!input) throw std::runtime_error("Weight pointer is null");
        computeDecisionPyramids(WeightView(input, 2*n), primary, two ? &secondary : nullptr, 0, 50);
        std::unique_ptr<uint8_t, decltype(&std::free)> output(
            static_cast<uint8_t*>(std::malloc(3 + (two ? 2 : 1)*n*n)), &std::free);
        auto* result = output.get();
        if (!result) throw std::runtime_error("Failed to allocate memory for output");
        result[0] = two ? 2 : 1;
        result[1] = n & 255;
        result[2] = n >> 8;
        copyMarkers(aztecgen(primary, 50, two ? 75 : 100), result+3, n);
        if (two) copyMarkers(aztecgen(secondary, 75, 100), result+3+n*n, n);
        progressCounter = 100;
        return output.release();
    } catch (const std::exception& e) {
        return reinterpret_cast<uint8_t*>(returnError(e));
    }
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztecIIDDirect(int n, double* edgeWeights) {
    try {
        progressCounter = 0;
        n = checkedN(n);
        MatrixDouble weights = copyWeightMatrixFromPointer(n, edgeWeights);
        emscripten_sleep(0);
        return returnJSON(runSingleSampleJSON(weights));
    } catch (const std::exception& e) {
        return returnError(e);
    }
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztecPeriodicDirect(
    int n,
    int k,
    int l,
    double* alphaWeights,
    double* betaWeights,
    double* gammaWeights) {

    try {
        progressCounter = 0;
        n = checkedN(n);
        MatrixDouble weights = generatePeriodicEdgeWeights(n, k, l, alphaWeights, betaWeights, gammaWeights);
        emscripten_sleep(0);
        return returnJSON(runSingleSampleJSON(weights));
    } catch (const std::exception& e) {
        return returnError(e);
    }
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztecGammaDirect(int n, double alpha, double beta) {
    try {
        progressCounter = 0;
        n = checkedN(n);
        MatrixDouble weights = generateGammaEdgeWeights(n, alpha, beta);
        emscripten_sleep(0);
        return returnJSON(runSingleSampleJSON(weights));
    } catch (const std::exception& e) {
        return returnError(e);
    }
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztecDoubleDimer(int n, double* edgeWeights) {
    try {
        progressCounter = 0;
        n = checkedN(n);
        MatrixDouble weights = copyWeightMatrixFromPointer(n, edgeWeights);
        emscripten_sleep(0);
        return returnJSON(runDoubleDimerSampleJSON(weights));
    } catch (const std::exception& e) {
        return returnError(e);
    }
}

EMSCRIPTEN_KEEPALIVE
char* simulateAztecWithWeightMatrix(int n, double* weightsPtr) {
    try {
        progressCounter = 0;
        n = checkedN(n);
        MatrixDouble weights = copyWeightMatrixFromPointer(n, weightsPtr);
        emscripten_sleep(0);
        return returnJSON(runSingleSampleJSON(weights));
    } catch (const std::exception& e) {
        return returnError(e);
    }
}

EMSCRIPTEN_KEEPALIVE
void freeString(char* str) {
    std::free(str);
}

EMSCRIPTEN_KEEPALIVE
int getProgress() {
    return progressCounter;
}

} // extern "C"
