/*
CFTP for q-weighted partitions with general boundary
P(lambda) proportional to q^|lambda| where lambda is contained in a given boundary partition

Compile with (run from this directory):

em++ 2026-01-04-q-partition-cftp-general.cpp -o ../../js/2026-01-04-q-partition-cftp-general.js \
  -s WASM=1 \
  -s "EXPORTED_FUNCTIONS=['_initSimulationWithBoundary','_runCFTPEpoch','_runGlauberSteps','_getPartitionData','_getLowerData','_getUpperData','_getBoundaryData','_freeString','_getM','_getN','_getArea','_getGap','_setQ','_getCftpT']" \
  -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","UTF8ToString"]' \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s INITIAL_MEMORY=64MB \
  -s ENVIRONMENT=web \
  -s SINGLE_FILE=1 \
  -O3 -ffast-math

*/

#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <vector>
#include <string>
#include <sstream>

// Fast xorshift128+ PRNG
class RNG {
public:
    uint64_t s[2];

    RNG(uint64_t seed = 12345) {
        s[0] = seed;
        s[1] = seed ^ 0xDEADBEEF12345678ULL;
    }

    uint64_t next() {
        uint64_t s1 = s[0];
        const uint64_t s0 = s[1];
        s[0] = s0;
        s1 ^= s1 << 23;
        s1 ^= s1 >> 17;
        s1 ^= s0;
        s1 ^= s0 >> 26;
        s[1] = s1;
        return s[0] + s[1];
    }

    double uniform() {
        return (next() >> 11) * (1.0 / 9007199254740992.0);
    }

    uint32_t randInt(uint32_t n) {
        return next() % n;
    }
};

// Global state
static int N = 50;           // Width (max column = boundary[0])
static int M = 50;           // Height (number of rows)
static double q = 1.0;       // Weight parameter
static std::vector<int> boundary;  // Boundary partition (maxParts for each row)

// p[i] is the column after i steps from (0,M) to (N,0). A right step
// increases it by one and an up step leaves it alone. Swapping adjacent
// steps changes only their shared vertex, including its boundary check.
static std::vector<int> path;         // Current path
static std::vector<int> lowerPath;    // CFTP lower bound (empty partition)
static std::vector<int> upperPath;    // CFTP upper bound (boundary partition)
static std::vector<int> boundaryPath; // Path encoding of boundary (for constraint checking)

// Block-based CFTP seed storage: O(log T) memory instead of O(T)
// Each block stores one seed that deterministically generates all steps in that block
struct EpochBlock {
    uint64_t seed;
    int64_t length;  // number of steps in this block
};
static std::vector<EpochBlock> epochBlocks;
static int64_t cftp_T = 0;           // Total CFTP time window
static RNG globalRng;

// Convert partition to path representation
inline void partitionToPath(const std::vector<int>& parts, std::vector<int>& p) {
    p.assign(M + N + 1, 0);
    int idx = 0;
    int col = 0;
    for (int row = M - 1; row >= 0; row--) {
        while (col < parts[row]) p[++idx] = ++col;
        p[++idx] = col;
    }
    while (col < N) p[++idx] = ++col;
}

inline void emptyPath(std::vector<int>& p) {
    p.assign(M + N + 1, 0);
    for (int col = 1; col <= N; col++) p[M + col] = col;
}

// Convert path to partition representation
inline void pathToPartition(const std::vector<int>& p, std::vector<int>& parts) {
    parts.assign(M, 0);
    int row = M - 1;
    for (int i = 0; i < M + N; i++) {
        if (p[i] == p[i+1]) parts[row--] = p[i];
    }
}

// Parse comma-separated integers from string
inline std::vector<int> parseIntArray(const char* str) {
    std::vector<int> result;
    std::string s(str);
    std::istringstream iss(s);
    std::string token;
    while (std::getline(iss, token, ',')) {
        result.push_back(std::atoi(token.c_str()));
    }
    return result;
}

extern "C" {

void initSimulationWithBoundary(const char* boundaryStr, double qVal) {
    boundary = parseIntArray(boundaryStr);
    if (boundary.empty()) {
        boundary.assign(50, 50);
    }

    M = boundary.size();
    N = boundary[0];
    q = qVal;

    for (int i = 1; i < M; i++) {
        if (boundary[i] > boundary[i-1]) {
            boundary[i] = boundary[i-1];
        }
    }

    partitionToPath(boundary, boundaryPath);

    emptyPath(path);
    lowerPath = path;
    upperPath = boundaryPath;

    epochBlocks.clear();
    cftp_T = 0;
    globalRng = RNG((uint64_t)time(nullptr));
}

int getM() { return M; }
int getN() { return N; }
double getCftpT() { return (double)cftp_T; }

void setQ(double qVal) {
    q = qVal;
}

// The neighboring columns fix the range of the middle one. Straight
// segments have just one choice, and the boundary may forbid a corner.
inline void updateVertex(std::vector<int>& p, int i, bool wantAdd) {
    const int left = p[i-1], right = p[i+1];
    const int lo = std::max(left, right - 1);
    const int hi = std::min(std::min(left + 1, right), boundaryPath[i]);
    p[i] = wantAdd ? hi : lo;
}

inline void glauberStepPath(std::vector<int>& p, RNG& rng) {
    int len = M + N;
    if (len < 2) return;

    int i = 1 + rng.randInt(len - 1);
    double u = rng.uniform();

    // Keep the single-chain convention: low draws accept either flip.
    bool wantAdd = p[i] == p[i-1] ? u < q / (1.0 + q) : u >= 1.0 / (1.0 + q);
    updateVertex(p, i, wantAdd);
}

// Coupled Glauber step for CFTP with boundary constraint
// Takes RNG by reference (sequential draws within a block)
inline void coupledGlauberStepPath(std::vector<int>& lower, std::vector<int>& upper, RNG& rng) {
    int len = M + N;
    if (len < 2) return;

    int i = 1 + rng.randInt(len - 1);
    double u = rng.uniform();

    bool wantAdd = (u < q / (1.0 + q));

    updateVertex(lower, i, wantAdd);
    updateVertex(upper, i, wantAdd);
}

int getArea() {
    int area = 0;
    for (int i = 0; i < M + N; i++) {
        // Preserve the exported area above the path (prior up steps
        // for each right step), complementary to the partition size.
        if (path[i] != path[i+1]) area += i - path[i];
    }
    return area;
}

int getGap() {
    int gap = 0;
    for (int i = 0; i < M + N; i++) {
        if (lowerPath[i+1]-lowerPath[i] != upperPath[i+1]-upperPath[i]) gap++;
    }
    return gap / 2;
}

// Run one backward-doubling epoch of CFTP
// Block-based: stores one seed per epoch block (O(log T) memory)
// Returns: 0=not coalesced, 1=coalesced (exact sample ready)
int runCFTPEpoch() {
    // New block length: first call adds 1, subsequent calls double
    int64_t blockLen = (cftp_T == 0) ? 1 : cftp_T;
    epochBlocks.insert(epochBlocks.begin(), EpochBlock{globalRng.next(), blockLen});
    cftp_T += blockLen;  // 0->1, 1->2, 2->4, 4->8, ...

    // Reset to extremal states
    emptyPath(lowerPath);
    upperPath = boundaryPath;

    // Replay all blocks in chronological order (earliest first)
    for (const auto& block : epochBlocks) {
        RNG blockRng(block.seed);
        for (int64_t s = 0; s < block.length; s++) {
            coupledGlauberStepPath(lowerPath, upperPath, blockRng);
        }
    }

    if (lowerPath == upperPath) {
        path = lowerPath;
        return 1;
    }

    return 0;
}

void runGlauberSteps(int numSteps) {
    for (int i = 0; i < numSteps; i++) {
        glauberStepPath(path, globalRng);
    }
}

char* getPartitionData() {
    std::vector<int> parts;
    pathToPartition(path, parts);
    std::ostringstream oss;
    oss << "[";
    for (int i = 0; i < M; i++) {
        if (i > 0) oss << ",";
        oss << parts[i];
    }
    oss << "]";
    std::string s = oss.str();
    char* result = (char*)malloc(s.size() + 1);
    strcpy(result, s.c_str());
    return result;
}

char* getLowerData() {
    std::vector<int> parts;
    pathToPartition(lowerPath, parts);
    std::ostringstream oss;
    oss << "[";
    for (int i = 0; i < M; i++) {
        if (i > 0) oss << ",";
        oss << parts[i];
    }
    oss << "]";
    std::string s = oss.str();
    char* result = (char*)malloc(s.size() + 1);
    strcpy(result, s.c_str());
    return result;
}

char* getUpperData() {
    std::vector<int> parts;
    pathToPartition(upperPath, parts);
    std::ostringstream oss;
    oss << "[";
    for (int i = 0; i < M; i++) {
        if (i > 0) oss << ",";
        oss << parts[i];
    }
    oss << "]";
    std::string s = oss.str();
    char* result = (char*)malloc(s.size() + 1);
    strcpy(result, s.c_str());
    return result;
}

char* getBoundaryData() {
    std::ostringstream oss;
    oss << "[";
    for (int i = 0; i < M; i++) {
        if (i > 0) oss << ",";
        oss << boundary[i];
    }
    oss << "]";
    std::string s = oss.str();
    char* result = (char*)malloc(s.size() + 1);
    strcpy(result, s.c_str());
    return result;
}

void freeString(char* ptr) {
    free(ptr);
}

} // extern "C"
