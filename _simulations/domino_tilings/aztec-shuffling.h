#pragma once

// Common EKLP kernel for the T-embedding sampler and the double-dimer pages.
// Each WASM module has a single translation unit and owns its RNG and progress.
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

namespace aztec_shuffling {

using namespace std;

static volatile int progressCounter = 0;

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

} // namespace aztec_shuffling
