/*
q-RSK Sampling of Domino Tilings of the Aztec Diamond

Uses the RSK-type growth diagram algorithm with q-Whittaker deformation.
Based on arXiv:1504.00666 "Integrable probability: From representation theory to Macdonald processes"

Uses Boost.Multiprecision for high-precision q computations (50 decimal digits).
Toggle between high-precision (Boost) and fast (log1p/expm1) modes via setHighPrecision().

Compile with:
em++ 2025-12-04-RSK-sampling.cpp -o 2025-12-04-RSK-sampling.js \
 -I/opt/homebrew/include \
 -s WASM=1 \
 -s ASYNCIFY=1 \
 -s MODULARIZE=1 \
 -s "EXPORT_NAME='createRSKModule'" \
 -s "EXPORTED_FUNCTIONS=['_sampleAztecRSK','_freeString','_getProgress','_setHighPrecision','_getHighPrecision']" \
 -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString"]' \
 -s ALLOW_MEMORY_GROWTH=1 \
 -s INITIAL_MEMORY=16MB \
 -s ENVIRONMENT=web \
 -s SINGLE_FILE=1 \
 -O3 -flto -DNDEBUG \
 && mv 2025-12-04-RSK-sampling.js ../../js/
*/

#include <emscripten.h>
#include <vector>
#include <string>
#include <cmath>
#include <random>
#include <cstring>
#include <cstdlib>
#include <cstdio>
#include <algorithm>
#include <boost/multiprecision/cpp_dec_float.hpp>

using mp_float = boost::multiprecision::cpp_dec_float_50;

using namespace std;

// Global RNG
static std::mt19937 rng(std::random_device{}());
static std::uniform_real_distribution<double> uniform01(0.0, 1.0);

// Progress counter
volatile int progressCounter = 0;

// Partition type
using Partition = vector<int>;

// Get i-th part of partition (0-indexed), return 0 if out of range
inline int getPart(const Partition& partition, int i) {
    return (i >= 0 && i < (int)partition.size()) ? partition[i] : 0;
}

// Precision mode flag (can be toggled from JS)
static bool useHighPrecision = false;  // Default: use fast log1p/expm1 (~15-16 digits)

// Fast double-precision version using log1p/expm1
// Accurate to ~15-16 digits, avoids catastrophic cancellation for q close to 1
inline double oneMinusQtoN_fast(double q, int n) {
    if (n <= 0) return 0.0;
    if (q <= 0.0) return 1.0;
    if (q >= 1.0) return 0.0;
    // For large n, skip if q^n is negligible (exp(n*ln(q)) < 10^-22)
    if (n > 50 && static_cast<double>(n) * log1p(q - 1.0) < -50.0) return 1.0;
    // 1 - q^n = 1 - exp(n*log(q)) = -expm1(n*log1p(q-1))
    return -expm1(static_cast<double>(n) * log1p(q - 1.0));
}

// High-precision version using Boost (50 decimal digits)
// Uses local variables to avoid WASM static initialization issues
inline double oneMinusQtoN_boost(double q, int n) {
    if (n <= 0) return 0.0;
    if (q <= 0.0) return 1.0;
    if (q >= 1.0) return 0.0;
    // For large n, skip expensive Boost computation if q^n is negligible
    if (n > 50 && static_cast<double>(n) * log1p(q - 1.0) < -50.0) return 1.0;

    // Use local mp_float to avoid static initialization issues in WASM
    mp_float mp_q_local(q);
    mp_float result = mp_float(1) - boost::multiprecision::pow(mp_q_local, n);
    return static_cast<double>(result);
}

// Only the integer gap changes inside the growth diagram. Keep each
// 1 - q^gap at the selected precision, including the Boost evaluation,
// for this sample alone. Each row can increase a part by at most one,
// so both gaps are bounded by n + 1. Compute only gaps actually visited.
class QFactors {
    const double q;
    const bool highPrecision;
    vector<double> values;

public:
    QFactors(int n, double q) : q(q), highPrecision(useHighPrecision), values(n + 2, -1.0) {}

    double operator()(int gap) {
        if (gap <= 0) return 0.0;
        double& value = values[gap];
        if (value < 0) {
            value = highPrecision ? oneMinusQtoN_boost(q, gap) : oneMinusQtoN_fast(q, gap);
        }
        return value;
    }
};

// f_k is the probability that particle k stays put at the start of an
// island. At the first particle the denominator is 1.
inline double computeF(int k, const Partition& lam, const Partition& mu, QFactors& factors) {
    const int delta = getPart(lam, k) - mu[k] + 1;
    if (delta <= 0) return 0.0;
    if (k == 0) return factors(delta);
    const double denominator = factors(mu[k-1] - mu[k] + 1);
    return denominator == 0.0 ? 1.0 : factors(delta) / denominator;
}

// q-Whittaker VH growth rule, arXiv:1504.00666 Section 5.1.
// Scan the islands in order, applying moves directly to the rolling row.
void sampleVHq(const Partition& lam, const Partition& mu, const Partition& kappa,
               int bit, bool schur, QFactors& factors, Partition& out) {
    out.assign(lam.begin(), lam.end());
    out.resize(max(lam.size(), mu.size() + 1), 0);
    out[0] += bit;

    const int length = static_cast<int>(mu.size());
    for (int k = 0; k < length; ) {
        if (mu[k] - getPart(kappa, k) != 1) {
            ++k;
            continue;
        }
        int end = k + 1;
        while (end < length && mu[end] - getPart(kappa, end) == 1) ++end;

        // The island [k, end) can also move the following particle.
        // The leading particle already jumped if bit=1 and k=0.
        int stoppedAt = end;
        if (bit && k == 0) {
            stoppedAt = 0;
        } else if (schur) {
            for (int i = k; i < end; ++i) {
                if (getPart(lam, i) >= mu[i]) {
                    stoppedAt = i;
                    break;
                }
            }
        } else if (uniform01(rng) < computeF(k, lam, mu, factors)) {
            stoppedAt = k;
        } else {
            for (int i = k + 1; i < end; ++i) {
                const double g = factors(getPart(lam, i) - mu[i] + 1);
                if (uniform01(rng) < g) {
                    stoppedAt = i;
                    break;
                }
            }
        }
        for (int i = k; i <= end; ++i) {
            if (i != stoppedAt) ++out[i];
        }
        k = end;
    }

    for (int i = 0; i < length; ++i) out[i] = max(out[i], mu[i]);
    while (!out.empty() && out.back() == 0) out.pop_back();
}

// Sample Aztec diamond partition sequence using RSK growth diagram
// x and y are Schur process parameters (arrays of length n)
// q is the q-Whittaker parameter (0 <= q < 1), q=0 is Schur/uniform
vector<Partition> aztecDiamondSample(int n, const vector<double>& x_in, const vector<double>& y_in, double q) {
    if (n == 0) {
        return {Partition()};
    }

    // Copy and extend x and y to length n
    vector<double> x = x_in;
    vector<double> y = y_in;
    while ((int)x.size() < n) x.push_back(1.0);
    while ((int)y.size() < n) y.push_back(1.0);

    // Rolling buffer: only keep two rows instead of full (n+1)x(n+1) grid
    // Reduces memory from O(n^2 * partition_size) to O(n * partition_size)
    vector<Partition> prevRow(n + 1);  // tau[i-1][.]
    vector<Partition> currRow(n + 1);  // tau[i][.]

    // Pre-allocate partition capacity to avoid repeated heap allocation
    for (int j = 0; j <= n; j++) {
        prevRow[j].reserve(n / 2);
        currRow[j].reserve(n / 2);
    }

    // Boundary caches for output reconstruction
    vector<Partition> boundaryA(n + 1); // boundaryA[i] = tau[i][n+1-i]
    vector<Partition> boundaryB(n);     // boundaryB[i] = tau[i][n-i], i=1..n-1

    // Fill staircase row by row
    const int totalCells = n * (n + 1) / 2;
    int cellsDone = 0;
    QFactors factors(n, q);
    double lastYield = emscripten_get_now();

    for (int i = 1; i <= n; i++) {
        const int rowLen = n + 1 - i;
        const double xi_base = x[i - 1];

        for (int j = 1; j <= rowLen; j++) {
            // Schur process Bernoulli: p = x_i * y_j / (1 + x_i * y_j)
            const double xi = xi_base * y[j - 1];
            const double p = xi / (1.0 + xi);
            const int bit = (uniform01(rng) < p) ? 1 : 0;

            sampleVHq(prevRow[j], currRow[j-1], prevRow[j-1], bit, q == 0.0, factors, currRow[j]);

            cellsDone++;
        }

        // Extract boundary values before swapping rows
        // boundaryA[i] = currRow[n+1-i] (rightmost cell, not read by next row)
        boundaryA[i] = std::move(currRow[n + 1 - i]);
        // boundaryB[i] = currRow[n-i] (copy, since next row reads prevRow[n-i])
        if (i < n) {
            boundaryB[i] = currRow[n - i];
        }

        // Update progress and yield less frequently
        progressCounter = 10 + (cellsDone * 80) / totalCells;
        if (emscripten_get_now() - lastYield >= 16) {
            emscripten_sleep(0);
            lastYield = emscripten_get_now();
        }

        // Swap rows: currRow becomes prevRow for next iteration (O(1) swap)
        swap(prevRow, currRow);
    }

    // Reconstruct output partition sequence from boundary cache
    // Order: empty, A[n], B[n-1], A[n-1], B[n-2], ..., B[1], A[1], empty
    vector<Partition> result;
    result.reserve(2 * n + 1);
    result.emplace_back(); // empty partition at start
    for (int i = n; i >= 1; i--) {
        result.push_back(std::move(boundaryA[i]));
        if (i > 1) {
            result.push_back(std::move(boundaryB[i - 1]));
        }
    }
    result.emplace_back(); // empty partition at end

    return result;
}

// Parse JSON array of doubles
vector<double> parseJsonArray(const char* json) {
    vector<double> result;
    if (!json || json[0] != '[') return result;

    const char* p = json + 1;
    while (*p) {
        // Skip whitespace
        while (*p == ' ' || *p == '\t' || *p == '\n' || *p == ',') p++;
        if (*p == ']') break;

        // Parse number
        char* end;
        double val = strtod(p, &end);
        if (end != p) {
            result.push_back(val);
            p = end;
        } else {
            break;
        }
    }
    return result;
}

extern "C" {

EMSCRIPTEN_KEEPALIVE
char* sampleAztecRSK(int n, const char* xJson, const char* yJson, double q) {
    try {
        progressCounter = 0;

        // Parse x and y parameters
        vector<double> x = parseJsonArray(xJson);
        vector<double> y = parseJsonArray(yJson);

        progressCounter = 5;

        // Sample the partition sequence
        vector<Partition> partitions = aztecDiamondSample(n, x, y, q);

        progressCounter = 95;

        // Build JSON output using string directly (faster than ostringstream)
        // Estimate size: each partition element ~4 chars avg, plus brackets/commas
        size_t totalParts = 0;
        for (const auto& p : partitions) totalParts += p.size();
        string jsonStr;
        jsonStr.reserve(totalParts * 5 + partitions.size() * 3 + 10);

        // Use stack buffer for int-to-string to avoid heap fragmentation from to_string()
        char numBuf[16];
        jsonStr = "[";
        for (size_t i = 0; i < partitions.size(); i++) {
            if (i > 0) jsonStr += ',';
            jsonStr += '[';
            const Partition& p = partitions[i];
            for (size_t j = 0; j < p.size(); j++) {
                if (j > 0) jsonStr += ',';
                int len = snprintf(numBuf, sizeof(numBuf), "%d", p[j]);
                jsonStr.append(numBuf, len);
            }
            jsonStr += ']';
        }
        jsonStr += ']';

        progressCounter = 100;
        char* out = (char*)malloc(jsonStr.size() + 1);
        if (out) {
            strcpy(out, jsonStr.c_str());
        }
        return out;

    } catch (const exception& e) {
        progressCounter = 100;
        // Escape quotes/backslashes in error message for valid JSON
        string what_str = e.what();
        string escaped;
        escaped.reserve(what_str.size());
        for (char c : what_str) {
            if (c == '"' || c == '\\') escaped += '\\';
            escaped += c;
        }
        string errorMsg = string("{\"error\":\"") + escaped + "\"}";
        char* out = (char*)malloc(errorMsg.size() + 1);
        if (out) {
            strcpy(out, errorMsg.c_str());
        }
        return out;
    }
}

EMSCRIPTEN_KEEPALIVE
void freeString(char* str) {
    free(str);
}

EMSCRIPTEN_KEEPALIVE
int getProgress() {
    return progressCounter;
}

EMSCRIPTEN_KEEPALIVE
void setHighPrecision(int enabled) {
    useHighPrecision = (enabled != 0);
}

EMSCRIPTEN_KEEPALIVE
int getHighPrecision() {
    return useHighPrecision ? 1 : 0;
}

} // extern "C"
