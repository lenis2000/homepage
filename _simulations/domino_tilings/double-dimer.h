#pragma once

#include "aztec-shuffling.h"

namespace double_dimer {

using namespace aztec_shuffling;

// Both pages read coordinates scaled by 10, in EKLP marker order. Only the
// positions vary within a parity class, and all coordinates are integers.
static void appendConfig(std::string& json, const Config& config) {
    static constexpr const char* shapes[] = {
        ",\"w\":40,\"h\":20,\"color\":\"green\"}",
        ",\"w\":20,\"h\":40,\"color\":\"red\"}",
        ",\"w\":20,\"h\":40,\"color\":\"yellow\"}",
        ",\"w\":40,\"h\":20,\"color\":\"blue\"}"
    };
    const int dim = 2 * (config.size() - 2);
    bool first = true;
    for (int i = 0; i < dim; ++i) {
        const auto* row = config[1 + i/2];
        for (int j = 0; j < dim; ++j) {
            const int corner = 2*(i & 1) + (j & 1);
            if (!(row[1 + j/2] & (1 << corner))) continue;
            const int vertical = (i ^ j) & 1;
            if (!first) json += ',';
            first = false;
            json += "{\"x\":";
            json += std::to_string(10 * (j - i - 2 + vertical));
            json += ",\"y\":";
            json += std::to_string(10 * (dim - i - j - vertical));
            json += shapes[corner];
        }
    }
}

static char* copyResult(const std::string& json) {
    char* out = static_cast<char*>(std::malloc(json.size() + 1));
    if (out) std::memcpy(out, json.c_str(), json.size() + 1);
    return out;
}

template<typename MakeWeights>
static char* samplePair(int n, MakeWeights makeWeights) {
    progressCounter = 0;
    try {
        if (n < 1 || n > 400) throw std::runtime_error("Order must be between 1 and 400");
        Config first, second;
        std::string json = "{\"weightMatrix\":[";
        {
            MatrixDouble weights = makeWeights();
            // Square moves overwrite the matrix, so save the preview first.
            const int side = std::min(8, 2*n);
            for (int i = 0; i < side; ++i) {
                if (i) json += ',';
                json += '[';
                for (int j = 0; j < side; ++j) {
                    if (j) json += ',';
                    char value[32];
                    const double w = weights[i][j];
                    std::snprintf(value, sizeof(value), w >= 1e25 ? "%.17g" : "%.2f", w);
                    json += value;
                }
                json += ']';
            }
            PackedDecisionPyramid one, two;
            computeDecisionPyramids(weights, one, &two, 0, 50);
            first = aztecgen(one, 50, 70);
            second = aztecgen(two, 70, 90);
        }
        // Release the weights and decision bits before allocating the output.
        json.reserve(2048 + 2 * n * (n+1) * 56);
        json += "],\"config1\":[";
        appendConfig(json, first);
        json += "],\"config2\":[";
        appendConfig(json, second);
        json += "]}";
        progressCounter = 100;
        return copyResult(json);
    } catch (const std::exception& e) {
        progressCounter = 100;
        return copyResult(std::string("{\"error\":\"") + e.what() + "\"}");
    }
}

} // namespace double_dimer

extern "C" {

EMSCRIPTEN_KEEPALIVE
void freeString(char* str) {
    std::free(str);
}

EMSCRIPTEN_KEEPALIVE
int getProgress() {
    return aztec_shuffling::progressCounter;
}

} // extern "C"
