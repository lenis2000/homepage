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

#include <emscripten.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <random>
#include <stdexcept>
#include <string>
#include <vector>

using namespace std;

static constexpr int kMaxSupportedN = 1500;
volatile int progressCounter = 0;

struct Xoshiro256pp {
    using result_type = uint64_t;

    uint64_t s[4];

    explicit Xoshiro256pp(uint64_t seed = 0) {
        seedState(seed);
    }

    static constexpr result_type min() {
        return 0;
    }

    static constexpr result_type max() {
        return UINT64_MAX;
    }

    static inline uint64_t rotl(const uint64_t x, int k) {
        return (x << k) | (x >> (64 - k));
    }

    static inline uint64_t splitmix64(uint64_t& x) {
        uint64_t z = (x += 0x9e3779b97f4a7c15ULL);
        z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
        z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
        return z ^ (z >> 31);
    }

    void seedState(uint64_t seed) {
        uint64_t x = seed;
        for (int i = 0; i < 4; ++i) {
            s[i] = splitmix64(x);
        }
    }

    inline uint64_t next() {
        const uint64_t result = rotl(s[0] + s[3], 23) + s[0];
        const uint64_t t = s[1] << 17;

        s[2] ^= s[0];
        s[3] ^= s[1];
        s[1] ^= s[2];
        s[0] ^= s[3];
        s[2] ^= t;
        s[3] = rotl(s[3], 45);

        return result;
    }

    inline uint64_t operator()() {
        return next();
    }

    inline double next_double() {
        const uint64_t v = (next() >> 12) | 0x3FF0000000000000ULL;
        double d;
        std::memcpy(&d, &v, sizeof(d));
        return d - 1.0;
    }
};

static uint64_t makeSamplerSeed() {
    std::random_device rd;
    uint64_t seed = static_cast<uint64_t>(
        std::chrono::high_resolution_clock::now().time_since_epoch().count());
    seed ^= static_cast<uint64_t>(rd()) << 32;
    seed ^= static_cast<uint64_t>(rd());
    return seed;
}

static Xoshiro256pp shuffleRng(makeSamplerSeed());

template <typename T>
class FlatMatrix {
private:
    vector<T> data_;
    int rows_ = 0;
    int cols_ = 0;

public:
    FlatMatrix() = default;

    FlatMatrix(int dim, const T* source)
        : data_(source, source + static_cast<size_t>(dim)*dim), rows_(dim), cols_(dim) {}

    FlatMatrix(int rows, int cols, const T& value = T()) {
        reset(rows, cols, value);
    }

    void reset(int rows, int cols, const T& value = T()) {
        if (rows < 0 || cols < 0) {
            throw std::runtime_error("Negative matrix dimension");
        }

        const size_t needed = static_cast<size_t>(rows) * static_cast<size_t>(cols);
        data_.assign(needed, value);
        rows_ = rows;
        cols_ = cols;
    }

    T* operator[](int row) {
        return data_.data() + static_cast<size_t>(row) * static_cast<size_t>(cols_);
    }

    const T* operator[](int row) const {
        return data_.data() + static_cast<size_t>(row) * static_cast<size_t>(cols_);
    }

    T& at(int row, int col) {
        return (*this)[row][col];
    }

    const T& at(int row, int col) const {
        return (*this)[row][col];
    }

    int size() const {
        return rows_;
    }

    int rows() const {
        return rows_;
    }

    int cols() const {
        return cols_;
    }
};

using MatrixDouble = FlatMatrix<double>;
using MatrixInt = FlatMatrix<int>;

// The packed page API owns a disposable WASM copy. Reduce it directly.
// The older JSON exports still give us their own private matrix.
struct WeightView {
    double* data;
    int dim;

    WeightView(double* data, int dim) : data(data), dim(dim) {}
    WeightView(MatrixDouble& matrix) : WeightView(matrix[0], matrix.size()) {}
    double* operator[](int i) const { return data + i*dim; }
};

class PackedDecisionPyramid {
public:
    int levels = 0;
    vector<uint64_t> offsets;
    vector<uint32_t> words;

    PackedDecisionPyramid() = default;
    explicit PackedDecisionPyramid(int n) { reset(n); }

    void reset(int n) {
        if (n < 0) {
            throw std::runtime_error("Negative decision-pyramid level count");
        }

        levels = n;
        offsets.assign(static_cast<size_t>(levels) + 1, 0);
        for (int r = 1; r <= levels; ++r) {
            offsets[r] = offsets[r - 1] + static_cast<uint64_t>(r) * static_cast<uint64_t>(r);
        }

        const uint64_t totalWords = (offsets[levels] + 31ULL) >> 5;
        words.assign(static_cast<size_t>(totalWords), 0U);
    }

};

static int checkedN(int n) {
    if (n < 1) {
        throw std::runtime_error("N must be at least 1");
    }
    if (n > kMaxSupportedN) {
        throw std::runtime_error("N exceeds supported maximum " + std::to_string(kMaxSupportedN));
    }
    return n;
}

// A layer of finite positive values in [1e-95, 1e95] has representable
// products, reciprocals and outputs even at the worst possible ratio.
// Outside that interval, switch the entire remaining recurrence to logs
// *before* multiplying. A single global rescaling loses small weights.
static bool normalizeMatrixIfNeeded(WeightView matrix, int dim, bool useLogs) {
    if (!useLogs) return false;
    for (int i = 0; i < dim; ++i)
        for (int j = 0; j < dim; ++j)
            matrix[i][j] = std::log(matrix[i][j]);
    return true;
}

static void setProgressInRange(int start, int end, int completed, int total) {
    progressCounter = total ? start + (end - start) * completed / total : end;
}

// Each 2x2 cell supplies one probability AND up to four next-layer
// weights with a common denominator. The destination rows/columns are
// (2i,2i-1) and (2j,2j-1), so a forward scan can overwrite its inputs.
// Zero edges are formal epsilon powers, independent of the log scale.
// Specialize the ordinary positive case to avoid carrying exponent grids.
template<bool LogSpace, bool WithZeros>
static bool reduceLayer(WeightView weights, MatrixInt& powers, int rows,
                        PackedDecisionPyramid& primary, PackedDecisionPyramid* secondary) {
    bool extreme = false;
    uint32_t index = primary.offsets[rows-1];
    for (int i = 0; i < 2 * rows; i += 2) {
        double* top = weights[i];
        double* bottom = weights[i+1];
        for (int j = 0; j < 2 * rows; j += 2, ++index) {
            const double a = top[j], b = top[j+1], c = bottom[j], d = bottom[j+1];
            double probability, aa, bb, cc, dd;
            if constexpr (LogSpace) {
                const double x = a + d, y = b + c;
                int cmp = 0;
                if constexpr (WithZeros) {
                    const int pa = powers[i][j], pb = powers[i][j+1];
                    const int pc = powers[i+1][j], pd = powers[i+1][j+1];
                    const int main = pa + pd, other = pb + pc;
                    const int power = std::min(main, other);
                    cmp = main - other;
                    powers[i][j] = pa - power;
                    if (j) powers[i][j-1] = pb - power;
                    if (i) powers[i-1][j] = pc - power;
                    if (i && j) powers[i-1][j-1] = pd - power;
                }
                double logDenom;
                if (cmp != 0) {
                    probability = cmp < 0 ? 1 : 0;
                    logDenom = cmp < 0 ? x : y;
                } else {
                    const double r = std::exp(-std::abs(x - y));
                    probability = (x >= y ? 1 : r) / (1 + r);
                    logDenom = std::max(x, y) + std::log1p(r);
                }
                aa = a - logDenom; bb = b - logDenom;
                cc = c - logDenom; dd = d - logDenom;
            } else {
                const double main = a * d, denom = main + b * c;
                if (!(denom > 0) || !std::isfinite(denom))
                    throw std::runtime_error("Degenerate square-move denominator");
                const double inv = 1 / denom;
                probability = main * inv;
                aa = a * inv; bb = b * inv;
                cc = c * inv; dd = d * inv;
                extreme |= std::min({aa, bb, cc, dd}) < 1e-95 ||
                           std::max({aa, bb, cc, dd}) > 1e95;
            }
            const uint32_t bit = 1U << (index & 31);
            if (shuffleRng.next_double() < probability) primary.words[index >> 5] |= bit;
            if (secondary && shuffleRng.next_double() < probability) secondary->words[index >> 5] |= bit;

            top[j] = aa;
            if (j) top[j-1] = bb;
            if (i) weights[i-1][j] = cc;
            if (i && j) weights[i-1][j-1] = dd;
        }
    }
    return extreme;
}

static void computeDecisionPyramids(
    WeightView weights,
    PackedDecisionPyramid& primary,
    PackedDecisionPyramid* secondary = nullptr,
    int progressStart = 0,
    int progressEnd = 20) {

    const int dim = weights.dim;
    const int levels = dim / 2;
    bool uniform = true, zeros = false, extreme = false;
    const double first = weights[0][0];
    for (int i = 0; i < dim; ++i) {
        for (int j = 0; j < dim; ++j) {
            const double w = weights[i][j];
            if (!std::isfinite(w)) throw std::runtime_error("Weight matrix contains a non-finite value");
            if (w < 0) throw std::runtime_error("Weight matrix contains a negative value");
            uniform &= w == first;
            zeros |= w == 0;
            extreme |= w < 1e-95 || w > 1e95;
        }
    }
    if (uniform) {
        // Fair creation coins can be drawn as needed during growth. This
        // avoids allocating either cubic bit pyramid for uniform tilings.
        primary.levels = levels;
        if (secondary) secondary->levels = levels;
        progressCounter = progressEnd;
        return;
    }
    primary.reset(levels);
    if (secondary) secondary->reset(levels);

    MatrixInt powers;
    if (zeros) {
        powers.reset(dim, dim, 0);
        for (int i = 0; i < dim; ++i) {
            for (int j = 0; j < dim; ++j) {
                if (weights[i][j] == 0) {
                    weights[i][j] = 1;
                    powers[i][j] = 1;
                }
            }
        }
    }
    bool logs = normalizeMatrixIfNeeded(weights, dim, extreme);
    double lastYield = emscripten_get_now();
    for (int r = levels; r > 0; --r) {
        if (zeros) {
            reduceLayer<true, true>(weights, powers, r, primary, secondary);
        } else if (logs) {
            reduceLayer<true, false>(weights, powers, r, primary, secondary);
        } else if (reduceLayer<false, false>(weights, powers, r, primary, secondary)) {
            logs = normalizeMatrixIfNeeded(weights, 2*r-2, true);
        }
        if (emscripten_get_now() - lastYield >= 16) {
            setProgressInRange(progressStart, progressEnd, levels-r+1, levels);
            emscripten_sleep(0);
            lastYield = emscripten_get_now();
        }
    }
    progressCounter = progressEnd;
}

// One byte per EKLP cell. Bits 1,2,4,8 denote TL,TR,BL,BR markers.
// The padded border stays empty as the active square grows. Each slide
// gathers one bit from each old cell, already at its post-slide corner.
// Opposite pairs cancel. Creation checks only the four facing edges.
using Config = FlatMatrix<uint8_t>;

static Config aztecgen(const PackedDecisionPyramid& decisions, int progressStart = 20, int progressEnd = 95) {
    const int n = decisions.levels;
    Config current(n+2, n+2), next(n+2, n+2);
    const bool fair = decisions.words.empty();
    uint64_t coins = 0;
    int remaining = 0;
    double lastYield = emscripten_get_now();
    for (int r = 1; r <= n; ++r) {
        for (int i = 1; i <= r; ++i) {
            const auto* above = current[i-1];
            const auto* row = current[i];
            auto* dest = next[i];
            for (int j = 1; j <= r; ++j) {
                const int markers = (above[j-1] & 8) | (above[j] & 4) |
                                    (row[j-1] & 2) | (row[j] & 1);
                dest[j] = markers == 9 || markers == 6 ? 0 : markers;
            }
        }
        uint32_t bit = fair ? 0 : decisions.offsets[r-1];
        for (int i = 1; i <= r; ++i) {
            auto* row = next[i];
            const auto* above = next[i-1];
            const auto* below = next[i+1];
            for (int j = 1; j <= r; ++j, ++bit) {
                if (!(row[j] | (row[j-1] & 10) | (row[j+1] & 5) |
                      (above[j] & 12) | (below[j] & 3))) {
                    if (fair) {
                        if (!remaining) {
                            coins = shuffleRng.next();
                            remaining = 64;
                        }
                        row[j] = coins & 1 ? 9 : 6;
                        coins >>= 1;
                        --remaining;
                    } else {
                        row[j] = (decisions.words[bit >> 5] >> (bit & 31)) & 1 ? 9 : 6;
                    }
                }
            }
        }
        std::swap(current, next);
        if (emscripten_get_now() - lastYield >= 16) {
            setProgressInRange(progressStart, progressEnd, r, n);
            emscripten_sleep(0);
            lastYield = emscripten_get_now();
        }
    }
    progressCounter = progressEnd;
    return current;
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

static MatrixDouble generateGammaEdgeWeights(int n, double alpha, double beta) {
    if (!(alpha > 0.0) || !(beta > 0.0) || !std::isfinite(alpha) || !std::isfinite(beta)) {
        throw std::runtime_error("Gamma alpha and beta must be positive finite values");
    }

    std::gamma_distribution<double> gammaAlpha(alpha, 1.0);
    std::gamma_distribution<double> gammaBeta(beta, 1.0);

    const int dim = 2 * n;
    MatrixDouble weights(dim, dim, 1.0);

    for (int i = 0; i < dim; ++i) {
        if ((i & 1) == 0) {
            for (int j = 0; j < dim; ++j) {
                weights[i][j] = ((j & 1) == 0) ? gammaBeta(shuffleRng) : gammaAlpha(shuffleRng);
            }
        }
    }

    return weights;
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
