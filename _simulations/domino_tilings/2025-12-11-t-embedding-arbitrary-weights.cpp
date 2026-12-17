/*
  2025-12-11-t-embedding-arbitrary-weights.cpp

  T-embedding of Aztec diamond using Berggren-Russkikh Proposition recurrence.
  Uses arbitrary coefficients α_n, β_{j,n}, γ_{j,k,n} for the recurrence formulas.

  The interactive reduction keeps the full graph for the step-by-step view.
  Bulk computation uses the same local moves on a rotated grid of black faces.

  Build from _simulations/domino_tilings (EMSCRIPTEN_KEEPALIVE exports the API):
    em++ 2025-12-11-t-embedding-arbitrary-weights.cpp -o ../../js/2025-12-11-t-embedding-arbitrary-weights.js -O3 -flto -DNDEBUG -s EXPORTED_FUNCTIONS=_malloc,_free -s EXPORTED_RUNTIME_METHODS=ccall,cwrap,UTF8ToString,setValue,HEAPF64 -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=16MB -s ENVIRONMENT=web,worker -s SINGLE_FILE=1 -s MALLOC=emmalloc
*/

#include <emscripten.h>
#include <cmath>
#include <limits>
#include <array>
#include <cstdint>
#include <vector>
#include <string>
#include <sstream>
#include <iomanip>
#include <cstdlib>
#include <cstring>
#include <cstdio>
#include <map>
#include <set>
#include <unordered_map>
#include <unordered_set>
#include <algorithm>

// Use standard double precision
using mp_real = double;

// Keep graph labels and ratios finite even if their logarithms lie outside
// double range. The reductions themselves keep the original logarithms.
static double weightRatio(double difference) {
    const double ratio = std::exp(difference);
    if (ratio == 0) return std::numeric_limits<double>::denorm_min();
    return std::min(ratio, std::numeric_limits<double>::max());
}

// Hash function for std::pair<int,int> to use with unordered_map
struct PairHash {
    size_t operator()(const std::pair<int,int>& p) const {
        return std::hash<int64_t>()((int64_t)p.first << 32 | (uint32_t)p.second);
    }
};

// Hash function for std::pair<int64_t,int64_t>
struct PairHash64 {
    size_t operator()(const std::pair<int64_t,int64_t>& p) const {
        size_t h1 = std::hash<int64_t>()(p.first);
        size_t h2 = std::hash<int64_t>()(p.second);
        return h1 ^ (h2 * 0x9e3779b97f4a7c15ULL + (h1 << 6) + (h1 >> 2));
    }
};

// =============================================================================
// GLOBAL STATE
// =============================================================================

static const int MAX_N = 1500;  // Maximum supported n value

static double g_totalComputeTimeMs = 0.0;  // Cumulative computation time in milliseconds

static int g_n = 6;           // Diamond size parameter (default n=6)
// =============================================================================
// AZTEC DIAMOND GRAPH STRUCTURE
// =============================================================================

// NOTE: In the Berggren-Russkikh paper, an Aztec diamond with k vertices along
// each edge of the outer rhombus is called A_{k+1}. So our "level k" graph
// corresponds to A_{k+1} in the paper notation.

// Aztec diamond graph vertex (at half-integer coordinates)
struct AztecVertex {
    double x, y;      // Half-integer coordinates (e.g., 0.5, -1.5)
    bool isWhite;     // Bipartite coloring: white if (i+j+k) is even, where x=i+0.5, y=j+0.5
    bool inVgauge;    // True if vertex is in V_gauge set (for highlighting)
    bool toContract;  // True if vertex will be contracted in next step
    bool active = true;  // Soft deletion: false means vertex is logically removed
};

// Aztec diamond graph edge with weight stored in LOG SPACE for numerical stability
struct AztecEdge {
    int v1, v2;       // Indices into vertex array
    mp_real logWeight;   // Natural logarithm of the edge weight
    bool isHorizontal; // True if horizontal edge, false if vertical
    bool gaugeTransformed; // True if this edge was modified by gauge transform
    bool active = true;  // Soft deletion: false means edge is logically removed

    // Helper to get actual weight
    mp_real weight() const { return weightRatio(logWeight); }
    // Helper to set weight from actual value
    void setWeight(const mp_real& w) { logWeight = log(w); }
    // Helper for gauge transform: multiply by lambda
    void multiplyWeight(const mp_real& lambda) { logWeight += log(lambda); }
    // Helper for division: divide by d
    void divideWeight(const mp_real& d) { logWeight -= log(d); }
};

// Global Aztec graph storage
static int g_aztecLevel = 4;  // Current graph level k (default n=4)
static int g_aztecReductionStep = 0;  // 0=original, 1=gauge transformed, 2=degree-2 removed, 3=parallel merged
static std::vector<AztecVertex> g_aztecVertices;
static std::vector<AztecEdge> g_aztecEdges;

// Fixed-capacity adjacency list entry (max degree 4 for grid graphs)
// Eliminates per-vertex heap allocations
struct TinyVec {
    int data[4];
    int sz = 0;

    void clear() { sz = 0; }
    void push_back(int val) { if (sz < 4) data[sz++] = val; }
    int size() const { return sz; }
    int* begin() { return data; }
    int* end() { return data + sz; }
    const int* begin() const { return data; }
    const int* end() const { return data + sz; }
    int operator[](int i) const { return data[i]; }
};

// Helper for O(E log E) edge merging via sort instead of O(E log E) map insertions
// Sorting is cache-friendly and avoids per-insertion heap allocations
struct SortableEdge {
    int v1, v2;           // Normalized vertex indices (v1 < v2)
    int originalIndex;    // Index into original edge array

    bool operator<(const SortableEdge& other) const {
        if (v1 != other.v1) return v1 < other.v1;
        return v2 < other.v2;
    }

    bool sameEndpoints(const SortableEdge& other) const {
        return v1 == other.v1 && v2 == other.v2;
    }
};

// Global adjacency cache: g_adj[vertex_idx] = list of edge indices incident to that vertex
static std::vector<TinyVec> g_adj;

// Black quad centers (preserved across transformations)
static std::vector<std::pair<double, double>> g_blackQuadCenters;

// Cached black quad vertex indices (computed in Step 12, reused in Step 8)
struct CachedBlackQuad {
    int blIdx, brIdx, tlIdx, trIdx;
    double cx, cy;
};
static std::vector<CachedBlackQuad> g_cachedBlackQuads;
static int g_cachedBlackQuadsLevel = -1;  // Level for which cache is valid

// Store graph history for stepping back (stack of states)
// Only enabled for n <= 15 to avoid memory bottleneck at large n
struct AztecGraphState {
    std::vector<AztecVertex> vertices;
    std::vector<AztecEdge> edges;
    std::vector<std::pair<double, double>> blackQuadCenters;
    int step;
    int level;
};
static std::vector<AztecGraphState> g_aztecHistory;
static const int HISTORY_MAX_N = 15;  // Disable history above this n

// Double edge ratios for T-embedding alpha values (captured from step 11)
struct DoubleEdgeRatios {
    int k;                 // Level when captured
    mp_real ratio_top;     // Top edge pair ratio (red/blue)
    mp_real ratio_bottom;  // Bottom edge pair ratio
    mp_real ratio_left;    // Left edge pair ratio
    mp_real ratio_right;   // Right edge pair ratio
    // Store numerator and denominator separately for display
    mp_real num_top, den_top;
    mp_real num_bottom, den_bottom;
    mp_real num_left, den_left;
    mp_real num_right, den_right;
};
static std::vector<DoubleEdgeRatios> g_doubleEdgeRatios;

// Beta edge ratios for T-embedding beta values (captured from step 11)
// These are from double edges connecting external (boundary) to inner vertices
struct BetaEdgeRatios {
    int k;  // Level for T_{k-1} → T_k computation
    std::map<std::pair<int,int>, mp_real> ratios;  // (i,j) → ratio for position
    std::map<std::pair<int,int>, mp_real> numerators;   // (i,j) → numerator
    std::map<std::pair<int,int>, mp_real> denominators; // (i,j) → denominator
};
static std::vector<BetaEdgeRatios> g_betaEdgeRatios;


// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

// Only the active diamond and a one-cell neighbor halo need to be addressed.
struct FastGrid {
    std::vector<int> grid;
    int offset = 0;
    int dim = 0;

    void reset(int n) {
        offset = n + 2;
        dim = 2 * offset + 1;
        grid.assign(dim * dim, -1);
    }

    // Map integer coords (i,j) to index
    inline int& at(int i, int j) {
        return grid[(i + offset) * dim + (j + offset)];
    }

    inline int at(int i, int j) const {
        return grid[(i + offset) * dim + (j + offset)];
    }

    // Check bounds (optional, for safety)
    inline bool inBounds(int i, int j) const {
        return (std::abs(i) < offset && std::abs(j) < offset);
    }
};

static FastGrid g_vertexGrid;

// Rebuild the global adjacency cache from current vertices and edges
// Only includes active edges connecting active vertices
// Uses TinyVec for zero per-vertex allocations
static void rebuildAdjacency() {
    g_adj.assign(g_aztecVertices.size(), TinyVec());  // Single allocation, no per-vertex heap allocs
    for (size_t i = 0; i < g_aztecEdges.size(); ++i) {
        if (!g_aztecEdges[i].active) continue;  // Skip inactive edges
        int v1 = g_aztecEdges[i].v1;
        int v2 = g_aztecEdges[i].v2;
        // Only add if both endpoints are active
        if (v1 >= 0 && v1 < (int)g_aztecVertices.size() && g_aztecVertices[v1].active &&
            v2 >= 0 && v2 < (int)g_aztecVertices.size() && g_aztecVertices[v2].active) {
            g_adj[v1].push_back((int)i);
            g_adj[v2].push_back((int)i);
        }
    }
}

// Pack half-integer coordinates (x,y) into a unique 64-bit key
// For vertex at x = i + 0.5, y = j + 0.5, packs (i, j) into int64_t
inline int64_t makePosKey(double x, double y) {
    int i = static_cast<int>(std::round(x - 0.5));
    int j = static_cast<int>(std::round(y - 0.5));
    return (static_cast<int64_t>(i) << 32) | (static_cast<uint32_t>(j));
}

// Pack integer coordinates (i,j) directly into a 64-bit key
inline int64_t makeIntKey64(int i, int j) {
    return (static_cast<int64_t>(i) << 32) | (static_cast<uint32_t>(j));
}

// =============================================================================
// AZTEC GRAPH GENERATION
// =============================================================================

// Forward declarations for face detection and weight storage (defined later)
static void clearStoredWeights();
static void resetLevels();
static void computeFaces();
static void tryCaptureFaceWeights();

// Generate Aztec diamond graph for level k
// Vertices at half-integer coordinates (i+0.5, j+0.5) where |x| + |y| <= k + 0.5
static void generateAztecGraphInternal(int k) {
    g_aztecVertices.clear();
    g_aztecEdges.clear();
    g_aztecLevel = k;
    g_cachedBlackQuadsLevel = -1;  // Invalidate quad cache
    clearStoredWeights();  // Clear stored face weights when graph changes

    auto& vertexGrid = g_vertexGrid;
    vertexGrid.reset(k);
    g_aztecVertices.reserve(2 * k * (k + 1));
    g_aztecEdges.reserve(4 * k * k);

    // Generate vertices
    for (int i = -k; i <= k; i++) {
        for (int j = -k; j <= k; j++) {
            double x = i + 0.5;
            double y = j + 0.5;
            if (std::abs(x) + std::abs(y) <= k + 0.5) {
                AztecVertex v;
                v.x = x;
                v.y = y;
                // Bipartite coloring depends on i + j + k
                // where x = i + 0.5, y = j + 0.5
                // isWhite when (i + j + k) is even
                v.isWhite = ((i + j + k) % 2 == 0);
                v.inVgauge = false;
                v.toContract = false;

                vertexGrid.at(i, j) = (int)g_aztecVertices.size();
                g_aztecVertices.push_back(v);
            }
        }
    }

    // Generate edges (connect adjacent vertices)
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        double x = g_aztecVertices[idx].x;
        double y = g_aztecVertices[idx].y;
        int i = static_cast<int>(std::round(x - 0.5));
        int j = static_cast<int>(std::round(y - 0.5));

        // Check right neighbor (i+1, j)
        if (vertexGrid.inBounds(i + 1, j)) {
            int neighborIdx = vertexGrid.at(i + 1, j);
            if (neighborIdx != -1) {
                AztecEdge e;
                e.v1 = (int)idx;
                e.v2 = neighborIdx;
                e.setWeight(mp_real(1));  // Default uniform weight
                e.isHorizontal = true;
                e.gaugeTransformed = false;
                g_aztecEdges.push_back(e);
            }
        }

        // Check top neighbor (i, j+1)
        if (vertexGrid.inBounds(i, j + 1)) {
            int neighborIdx = vertexGrid.at(i, j + 1);
            if (neighborIdx != -1) {
                AztecEdge e;
                e.v1 = (int)idx;
                e.v2 = neighborIdx;
                e.setWeight(mp_real(1));  // Default uniform weight
                e.isHorizontal = false;
                e.gaugeTransformed = false;
                g_aztecEdges.push_back(e);
            }
        }
    }

    // Reset reduction step
    g_aztecReductionStep = 0;
    g_aztecHistory.clear();

    // Rebuild adjacency cache
    rebuildAdjacency();
}

// =============================================================================
// AZTEC DIAMOND REDUCTION: A_{n+1} -> A'_{n+1} (3-step process)
// =============================================================================
//
// Step 1: Gauge transform - multiply weights at V_gauge vertices to equalize edges
// Step 2: Contract degree-2 vertices (black on j+k=±n, white on j-k=±n except corners)
// Step 3: Merge parallel edges
//
// The V_gauge set depends on n mod 4 (see paper for exact definition)

// Save current state to history (only for small n)
static void pushAztecState() {
    if (g_aztecLevel > HISTORY_MAX_N) return;  // Skip for large n
    AztecGraphState state;
    state.vertices = g_aztecVertices;
    state.edges = g_aztecEdges;
    state.blackQuadCenters = g_blackQuadCenters;
    state.step = g_aztecReductionStep;
    state.level = g_aztecLevel;
    g_aztecHistory.push_back(std::move(state));
}

// Restore previous state from history
static bool popAztecState() {
    if (g_aztecHistory.empty()) return false;
    AztecGraphState state = std::move(g_aztecHistory.back());
    g_aztecHistory.pop_back();
    g_aztecVertices = std::move(state.vertices);
    g_aztecEdges = std::move(state.edges);
    g_blackQuadCenters = std::move(state.blackQuadCenters);
    g_aztecReductionStep = state.step;
    g_aztecLevel = state.level;
    g_cachedBlackQuadsLevel = -1;  // Invalidate quad cache on state restore
    rebuildAdjacency();  // Rebuild adjacency after restoring state
    return true;
}

// Helper: get integer coordinates from half-integer
static void getIntCoords(double x, double y, int& i, int& j) {
    i = static_cast<int>(std::round(x - 0.5));
    j = static_cast<int>(std::round(y - 0.5));
}

// Check if vertex is in V_gauge set (for n even)
// V_gauge depends on n mod 4 - see paper for exact definition
static bool isInVgauge(double x, double y, int n) {
    if (n % 2 != 0) return false;  // V_gauge only for even n

    int i, j;
    getIntCoords(x, y, i, j);

    // Check if on boundary (|i|+|j| = n)
    if (std::abs(i) + std::abs(j) != n) return false;

    if (n % 4 == 2) {
        // n = 4m + 2
        // vertices (j±1/2, k∓1/2) with j even and j+k = ±n
        // vertices (j±1/2, k±1/2) with j odd and (∓j)+(±k) = n
        if (i % 2 == 0 && (i + j == n || i + j == -n)) return true;
        if (std::abs(i) % 2 == 1) {
            if ((-i + j == n) || (i - j == n) || (-i - j == n) || (i + j == n)) {
                // More complex condition - simplified for now
                return true;
            }
        }
    } else if (n % 4 == 0) {
        // n = 4m
        // vertices (j∓1/2, k±1/2) with j even and j+k = ±n
        // vertices (j∓1/2, k∓1/2) with j odd and (∓j)+(±k) = n
        if (i % 2 == 0 && (i + j == n || i + j == -n)) return true;
        if (std::abs(i) % 2 == 1) {
            return true;  // Simplified
        }
    }
    return false;
}

// Check if vertex should be contracted (degree-2 boundary vertex)
static bool shouldContract(double x, double y, int n, bool isWhite) {
    int i, j;
    getIntCoords(x, y, i, j);

    // Black vertices on j+k = ±n (NE/SW diagonals)
    if (!isWhite && (i + j == n || i + j == -n)) {
        return true;
    }

    // White vertices on j-k = ±n (NW/SE diagonals), excluding corners
    if (isWhite && (i - j == n || i - j == -n)) {
        // Exclude corners where {|i|, |j|} = {0, n}
        bool isCorner = (std::abs(i) == 0 && std::abs(j) == n) ||
                        (std::abs(i) == n && std::abs(j) == 0);
        if (!isCorner) return true;
    }

    return false;
}

// STEP 1: Gauge transform on BLACK vertices
// For n=4 (A_5), process 2n=8 black vertices on diagonals i-j = ±(n-1)
// At each vertex, compute λ to make edge to boundary = reference edge on boundary
static void aztecStep1_GaugeTransform() {
    if (g_aztecReductionStep != 0) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;

    // No topology changes until step 3.
    const auto& vertexGrid = g_vertexGrid;

    // Use global g_adj (TinyVec-based) instead of building local adjacency
    // g_adj is already current from generateAztecGraphInternal() or previous step's rebuildAdjacency()

    // Find black vertices on diagonals i - j = ±(n-1)
    // These are gauge vertices, but we exclude corners (vertices without valid boundary neighbor)
    struct GaugeVertex {
        int idx;
        int i, j;
        bool isLeftDiagonal;  // i - j = -(n-1)
    };
    std::vector<GaugeVertex> leftDiagVertices, rightDiagVertices;

    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        double x = g_aztecVertices[idx].x;
        double y = g_aztecVertices[idx].y;
        bool isWhite = g_aztecVertices[idx].isWhite;

        if (isWhite) continue;  // Only black vertices

        int i, j;
        getIntCoords(x, y, i, j);

        // Check if on diagonal i - j = ±(n-1)
        if (i - j == -(n - 1)) {
            // Left diagonal: boundary at (i, j+1), check if it exists
            int bi = i, bj = j + 1;
            if (vertexGrid.inBounds(bi, bj) && vertexGrid.at(bi, bj) != -1) {
                leftDiagVertices.push_back({(int)idx, i, j, true});
            }
        } else if (i - j == (n - 1)) {
            // Right diagonal: boundary at (i, j-1), check if it exists
            int bi = i, bj = j - 1;
            if (vertexGrid.inBounds(bi, bj) && vertexGrid.at(bi, bj) != -1) {
                rightDiagVertices.push_back({(int)idx, i, j, false});
            }
        }
    }

    // Sort vertices for processing order:
    // Left diagonal: process from high j to low j (start near corner at high j)
    // Right diagonal: process from low j to high j (start near corner at low j)
    std::sort(leftDiagVertices.begin(), leftDiagVertices.end(),
              [](const GaugeVertex& a, const GaugeVertex& b) { return a.j > b.j; });
    std::sort(rightDiagVertices.begin(), rightDiagVertices.end(),
              [](const GaugeVertex& a, const GaugeVertex& b) { return a.j < b.j; });

    // Mark all gauge vertices
    for (const auto& gv : leftDiagVertices) {
        g_aztecVertices[gv.idx].inVgauge = true;
    }
    for (const auto& gv : rightDiagVertices) {
        g_aztecVertices[gv.idx].inVgauge = true;
    }

    // Helper function to find edge index between two vertices using global g_adj
    auto findEdge = [](int v1, int v2) -> int {
        if (v1 < 0 || v1 >= (int)g_adj.size()) return -1;
        for (int eIdx : g_adj[v1]) {
            const auto& e = g_aztecEdges[eIdx];
            if ((e.v1 == v1 && e.v2 == v2) || (e.v1 == v2 && e.v2 == v1)) return eIdx;
        }
        return -1;
    };

    // Process left diagonal vertices
    for (const auto& gv : leftDiagVertices) {
        int vIdx = gv.idx;
        int i = gv.i, j = gv.j;

        // Boundary vertex at (i, j+1)
        int bi = i, bj = j + 1;
        if (!vertexGrid.inBounds(bi, bj) || vertexGrid.at(bi, bj) == -1) continue;
        int bIdx = vertexGrid.at(bi, bj);

        // Reference vertex at (i+1, j+1) - either corner or previous gauge vertex
        int ri = i + 1, rj = j + 1;
        if (!vertexGrid.inBounds(ri, rj) || vertexGrid.at(ri, rj) == -1) continue;
        int rIdx = vertexGrid.at(ri, rj);

        // Find edge from gauge vertex to boundary
        int edgeToBoundaryIdx = findEdge(vIdx, bIdx);
        if (edgeToBoundaryIdx < 0) continue;

        // Find reference edge (boundary to reference vertex)
        int refEdgeIdx = findEdge(bIdx, rIdx);
        if (refEdgeIdx < 0) continue;

        // Compute gauge factor in LOG SPACE: log(λ) = log(ref) - log(boundary)
        mp_real logLambda = g_aztecEdges[refEdgeIdx].logWeight - g_aztecEdges[edgeToBoundaryIdx].logWeight;

        // Apply λ to all edges adjacent to this gauge vertex (add log(λ) to logWeight)
        for (int eIdx : g_adj[vIdx]) {
            g_aztecEdges[eIdx].logWeight += logLambda;
            g_aztecEdges[eIdx].gaugeTransformed = true;
        }
    }

    // Process right diagonal vertices
    for (const auto& gv : rightDiagVertices) {
        int vIdx = gv.idx;
        int i = gv.i, j = gv.j;

        // Boundary vertex at (i, j-1)
        int bi = i, bj = j - 1;
        if (!vertexGrid.inBounds(bi, bj) || vertexGrid.at(bi, bj) == -1) continue;
        int bIdx = vertexGrid.at(bi, bj);

        // Reference vertex at (i-1, j-1) - either corner or previous gauge vertex
        int ri = i - 1, rj = j - 1;
        if (!vertexGrid.inBounds(ri, rj) || vertexGrid.at(ri, rj) == -1) continue;
        int rIdx = vertexGrid.at(ri, rj);

        // Find edge from gauge vertex to boundary
        int edgeToBoundaryIdx = findEdge(vIdx, bIdx);
        if (edgeToBoundaryIdx < 0) continue;

        // Find reference edge (boundary to reference vertex)
        int refEdgeIdx = findEdge(bIdx, rIdx);
        if (refEdgeIdx < 0) continue;

        // Compute gauge factor in LOG SPACE: log(λ) = log(ref) - log(boundary)
        mp_real logLambda = g_aztecEdges[refEdgeIdx].logWeight - g_aztecEdges[edgeToBoundaryIdx].logWeight;

        // Apply λ to all edges adjacent to this gauge vertex (add log(λ) to logWeight)
        for (int eIdx : g_adj[vIdx]) {
            g_aztecEdges[eIdx].logWeight += logLambda;
            g_aztecEdges[eIdx].gaugeTransformed = true;
        }
    }

    g_aztecReductionStep = 1;
    rebuildAdjacency();
}

// STEP 2: WHITE gauge transform
// Goal: Equalize edges at BLACK boundary vertices on x+y = ±n (where x,y are half-integer coords)
// In integer coords (i,j) where x=i+0.5, y=j+0.5: these are vertices with i+j = n-1 or i+j = -(n+1)
// For A_{n+1}: boundary BLACK vertices have x+y = n, i.e., i+j+1 = n, i.e., i+j = n-1
// Each BLACK boundary vertex has 2 WHITE neighbors; we gauge one to equalize its two edges.
static void aztecStep2_WhiteGaugeTransform() {
    if (g_aztecReductionStep != 1) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;

    // Clear previous vertex highlights
    for (auto& v : g_aztecVertices) {
        v.inVgauge = false;
        v.toContract = false;
    }

    // No topology changes until step 3.
    const auto& vertexGrid = g_vertexGrid;

    // Use global g_adj (TinyVec-based) instead of building local adjacency
    // g_adj is already current from previous step's rebuildAdjacency()

    // Find BLACK boundary vertices on x+y = n (positive) and x+y = -n (negative)
    // x+y = n means (i+0.5) + (j+0.5) = n, i.e., i+j = n-1
    // x+y = -n means i+j = -n-1
    struct BlackBoundaryVertex {
        int idx;
        int i, j;
        bool isPositiveDiag;
    };
    std::vector<BlackBoundaryVertex> positiveDiagVertices, negativeDiagVertices;

    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (g_aztecVertices[idx].isWhite) continue;  // Only BLACK vertices

        int i, j;
        getIntCoords(g_aztecVertices[idx].x, g_aztecVertices[idx].y, i, j);
        double x = g_aztecVertices[idx].x;
        double y = g_aztecVertices[idx].y;
        double sum = x + y;

        // Positive diagonal: x + y = n
        if (std::abs(sum - n) < 0.01) {
            positiveDiagVertices.push_back({(int)idx, i, j, true});
        }
        // Negative diagonal: x + y = -n
        else if (std::abs(sum + n) < 0.01) {
            negativeDiagVertices.push_back({(int)idx, i, j, false});
        }
    }

    // Sort: positive by i ascending (from corner to corner), negative by i descending
    std::sort(positiveDiagVertices.begin(), positiveDiagVertices.end(),
              [](const BlackBoundaryVertex& a, const BlackBoundaryVertex& b) { return a.i < b.i; });
    std::sort(negativeDiagVertices.begin(), negativeDiagVertices.end(),
              [](const BlackBoundaryVertex& a, const BlackBoundaryVertex& b) { return a.i > b.i; });

    // Helper to find edge index using global g_adj
    auto findEdge = [](int v1, int v2) -> int {
        if (v1 < 0 || v1 >= (int)g_adj.size()) return -1;
        for (int eIdx : g_adj[v1]) {
            const auto& e = g_aztecEdges[eIdx];
            if ((e.v1 == v1 && e.v2 == v2) || (e.v1 == v2 && e.v2 == v1)) return eIdx;
        }
        return -1;
    };

    // Process positive diagonal (x + y = n)
    // For BLACK vertex at (i, j), its two WHITE neighbors are at (i-1, j) and (i, j-1)
    for (const auto& bv : positiveDiagVertices) {
        int bIdx = bv.idx;
        int i = bv.i, j = bv.j;

        // Two neighbors: (i-1, j) and (i, j-1)
        int n1i = i - 1, n1j = j;
        int n2i = i, n2j = j - 1;

        if (!vertexGrid.inBounds(n1i, n1j) || vertexGrid.at(n1i, n1j) == -1) continue;
        if (!vertexGrid.inBounds(n2i, n2j) || vertexGrid.at(n2i, n2j) == -1) continue;

        int n1Idx = vertexGrid.at(n1i, n1j);
        int n2Idx = vertexGrid.at(n2i, n2j);

        int edge1Idx = findEdge(bIdx, n1Idx);
        int edge2Idx = findEdge(bIdx, n2Idx);
        if (edge1Idx < 0 || edge2Idx < 0) continue;

        bool edge1Trans = g_aztecEdges[edge1Idx].gaugeTransformed;
        bool edge2Trans = g_aztecEdges[edge2Idx].gaugeTransformed;

        int refEdgeIdx, eqEdgeIdx, gaugeNeighborIdx;
        if (edge1Trans && !edge2Trans) {
            refEdgeIdx = edge1Idx;
            eqEdgeIdx = edge2Idx;
            gaugeNeighborIdx = n2Idx;
        } else if (edge2Trans && !edge1Trans) {
            refEdgeIdx = edge2Idx;
            eqEdgeIdx = edge1Idx;
            gaugeNeighborIdx = n1Idx;
        } else if (!edge1Trans && !edge2Trans) {
            refEdgeIdx = edge1Idx;
            eqEdgeIdx = edge2Idx;
            gaugeNeighborIdx = n2Idx;
        } else {
            continue;  // Both already transformed
        }

        // Compute gauge factor in LOG SPACE: log(λ) = log(ref) - log(eq)
        mp_real logLambda = g_aztecEdges[refEdgeIdx].logWeight - g_aztecEdges[eqEdgeIdx].logWeight;

        // Highlight the WHITE gauge vertex
        g_aztecVertices[gaugeNeighborIdx].inVgauge = true;

        // Apply λ to ALL edges at the gauge neighbor (add log(λ) to logWeight)
        for (int eIdx : g_adj[gaugeNeighborIdx]) {
            g_aztecEdges[eIdx].logWeight += logLambda;
            g_aztecEdges[eIdx].gaugeTransformed = true;
        }
    }

    // Process negative diagonal (x + y = -n)
    // For BLACK vertex at (i, j), its two WHITE neighbors are at (i+1, j) and (i, j+1)
    for (const auto& bv : negativeDiagVertices) {
        int bIdx = bv.idx;
        int i = bv.i, j = bv.j;

        // Two neighbors: (i+1, j) and (i, j+1)
        int n1i = i + 1, n1j = j;
        int n2i = i, n2j = j + 1;

        if (!vertexGrid.inBounds(n1i, n1j) || vertexGrid.at(n1i, n1j) == -1) continue;
        if (!vertexGrid.inBounds(n2i, n2j) || vertexGrid.at(n2i, n2j) == -1) continue;

        int n1Idx = vertexGrid.at(n1i, n1j);
        int n2Idx = vertexGrid.at(n2i, n2j);

        int edge1Idx = findEdge(bIdx, n1Idx);
        int edge2Idx = findEdge(bIdx, n2Idx);
        if (edge1Idx < 0 || edge2Idx < 0) continue;

        bool edge1Trans = g_aztecEdges[edge1Idx].gaugeTransformed;
        bool edge2Trans = g_aztecEdges[edge2Idx].gaugeTransformed;

        int refEdgeIdx, eqEdgeIdx, gaugeNeighborIdx;
        if (edge1Trans && !edge2Trans) {
            refEdgeIdx = edge1Idx;
            eqEdgeIdx = edge2Idx;
            gaugeNeighborIdx = n2Idx;
        } else if (edge2Trans && !edge1Trans) {
            refEdgeIdx = edge2Idx;
            eqEdgeIdx = edge1Idx;
            gaugeNeighborIdx = n1Idx;
        } else if (!edge1Trans && !edge2Trans) {
            refEdgeIdx = edge1Idx;
            eqEdgeIdx = edge2Idx;
            gaugeNeighborIdx = n2Idx;
        } else {
            continue;  // Both already transformed
        }

        // Compute gauge factor in LOG SPACE: log(λ) = log(ref) - log(eq)
        mp_real logLambda = g_aztecEdges[refEdgeIdx].logWeight - g_aztecEdges[eqEdgeIdx].logWeight;

        // Highlight the WHITE gauge vertex
        g_aztecVertices[gaugeNeighborIdx].inVgauge = true;

        // Apply λ to ALL edges at the gauge neighbor (add log(λ) to logWeight)
        for (int eIdx : g_adj[gaugeNeighborIdx]) {
            g_aztecEdges[eIdx].logWeight += logLambda;
            g_aztecEdges[eIdx].gaugeTransformed = true;
        }
    }

    g_aztecReductionStep = 2;
    rebuildAdjacency();
}

// STEP 3: Contract boundary - remove all boundary vertices and their edges
// Removes vertices on i-j = ±n AND i+j = ±n
static void aztecStep3_Contract() {
    if (g_aztecReductionStep != 2) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;

    // Find vertices to remove (all 4 boundary diagonals):
    // - i-j = n (SE boundary) and i-j = -n (NW boundary)
    // - i+j = n-1 (NE boundary) and i+j = -(n+1) (SW boundary)
    // BUT keep two black corner vertices: (n-1, 0) and (-n, -1)
    std::set<int> verticesToRemove;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        int i = (int)std::round(g_aztecVertices[idx].x - 0.5);
        int j = (int)std::round(g_aztecVertices[idx].y - 0.5);
        int diff = i - j;
        int sum = i + j;

        // Check if this is one of the four dangling vertices to keep
        // (2 black + 2 white to maintain bipartiteness)
        bool keepVertex = false;
        // BLACK vertices to keep:
        if (i == (n - 1) && j == 0) keepVertex = true;   // NE corner: (n-0.5, 0.5)
        if (i == -n && j == -1) keepVertex = true;        // SW corner: (-n+0.5, -0.5)
        // WHITE vertices to keep:
        if (i == -1 && j == (n - 1)) keepVertex = true;   // NW corner: (-0.5, n-0.5)
        if (i == 0 && j == -n) keepVertex = true;         // SE corner: (0.5, -n+0.5)

        if (!keepVertex && (diff == n || diff == -n || sum == (n - 1) || sum == -(n + 1))) {
            verticesToRemove.insert((int)idx);
        }
    }

    // Build new vertex list and mapping from old to new indices using vector for O(1) lookup
    std::vector<AztecVertex> newVertices;
    std::vector<int> oldToNew(g_aztecVertices.size(), -1);
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (verticesToRemove.find((int)idx) == verticesToRemove.end()) {
            oldToNew[idx] = (int)newVertices.size();
            newVertices.push_back(g_aztecVertices[idx]);
        }
    }

    // Build new edge list, removing edges connected to removed vertices
    std::vector<AztecEdge> newEdges;
    for (const auto& e : g_aztecEdges) {
        // O(1) check using vector instead of O(log n) set lookup
        if (oldToNew[e.v1] != -1 && oldToNew[e.v2] != -1) {
            AztecEdge newEdge = e;
            newEdge.v1 = oldToNew[e.v1];
            newEdge.v2 = oldToNew[e.v2];
            newEdge.gaugeTransformed = false;  // Clear highlighting
            newEdges.push_back(newEdge);
        }
    }

    // Update global state
    g_aztecVertices = newVertices;
    g_aztecEdges = newEdges;

    // Clear highlighting on remaining vertices (but preserve isWhite color!)
    for (auto& v : g_aztecVertices) {
        v.inVgauge = false;
        v.toContract = false;
        // Note: v.isWhite is preserved - it was set when vertex was created
    }

    // Level stays the same - this is A'_{n+1} (contracted), not A_n
    // g_aztecLevel stays unchanged
    g_aztecReductionStep = 3;
    rebuildAdjacency();
}

// STEP 4: Black contraction - merge black vertices on i-j = -(n-1) and i-j = (n-1) into single vertices
// Double edges between pairs get summed weights
static void aztecStep4_BlackContraction() {
    if (g_aztecReductionStep != 3) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;

    // Build vertex index for quick lookup using int64_t keys (much faster than strings)
    std::map<int64_t, int> vertexIndex;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        vertexIndex[makePosKey(g_aztecVertices[idx].x, g_aztecVertices[idx].y)] = (int)idx;
    }

    // Find black vertices on i-j = -(n-1) (negative diagonal)
    std::vector<int> negDiagBlack;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (g_aztecVertices[idx].isWhite) continue;
        int i = (int)std::round(g_aztecVertices[idx].x - 0.5);
        int j = (int)std::round(g_aztecVertices[idx].y - 0.5);
        if (i - j == -(n - 1)) {
            negDiagBlack.push_back((int)idx);
        }
    }

    // Find black vertices on i-j = (n-1) (positive diagonal)
    std::vector<int> posDiagBlack;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (g_aztecVertices[idx].isWhite) continue;
        int i = (int)std::round(g_aztecVertices[idx].x - 0.5);
        int j = (int)std::round(g_aztecVertices[idx].y - 0.5);
        if (i - j == (n - 1)) {
            posDiagBlack.push_back((int)idx);
        }
    }

    // Contract each diagonal: keep first vertex, redirect edges from others, set position
    // Use vector for O(1) redirect lookup (-1 means no redirect)
    std::vector<int> redirect(g_aztecVertices.size(), -1);

    auto contractDiagonal = [&](std::vector<int>& diagVertices, double newX, double newY) {
        if (diagVertices.size() == 0) return;

        int keepIdx = diagVertices[0];  // Keep the first vertex

        // Set the contracted vertex position
        g_aztecVertices[keepIdx].x = newX;
        g_aztecVertices[keepIdx].y = newY;

        // Map from old vertex index to new (redirected) index
        for (size_t i = 1; i < diagVertices.size(); i++) {
            redirect[diagVertices[i]] = keepIdx;
        }

        // Mark vertices for removal (all except first)
        for (size_t i = 1; i < diagVertices.size(); i++) {
            g_aztecVertices[diagVertices[i]].toContract = true;  // Mark for removal
        }
    };

    // Contract negative diagonal (i-j = -(n-1)) to position (-n+0.5, n-0.5)
    contractDiagonal(negDiagBlack, -n + 0.5, n - 0.5);
    // Contract positive diagonal (i-j = n-1) to position (n-0.5, -n+0.5)
    contractDiagonal(posDiagBlack, n - 0.5, -n + 0.5);

    // Redirect edges using O(1) vector lookup
    for (auto& e : g_aztecEdges) {
        if (redirect[e.v1] != -1) e.v1 = redirect[e.v1];
        if (redirect[e.v2] != -1) e.v2 = redirect[e.v2];
    }

    // Remove marked vertices - use vector for O(1) lookup
    std::vector<AztecVertex> newVertices;
    std::vector<int> oldToNew(g_aztecVertices.size(), -1);
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (!g_aztecVertices[idx].toContract) {
            oldToNew[idx] = (int)newVertices.size();
            newVertices.push_back(g_aztecVertices[idx]);
        }
    }

    // Remap edge indices and collect edges
    std::vector<AztecEdge> remappedEdges;
    for (auto& e : g_aztecEdges) {
        if (oldToNew[e.v1] != -1 && oldToNew[e.v2] != -1) {
            AztecEdge newEdge = e;
            newEdge.v1 = oldToNew[e.v1];
            newEdge.v2 = oldToNew[e.v2];
            // Skip self-loops
            if (newEdge.v1 != newEdge.v2) {
                remappedEdges.push_back(newEdge);
            }
        }
    }

    // Merge double edges using vector-sort-scan pattern (cache-friendly, no per-edge allocations)
    // Collect edges with normalized vertex order for sorting
    std::vector<SortableEdge> sortableEdges;
    sortableEdges.reserve(remappedEdges.size());
    for (size_t i = 0; i < remappedEdges.size(); ++i) {
        int v1 = remappedEdges[i].v1;
        int v2 = remappedEdges[i].v2;
        if (v1 > v2) std::swap(v1, v2);
        sortableEdges.push_back({v1, v2, (int)i});
    }

    // Sort to bring duplicate edges together
    std::sort(sortableEdges.begin(), sortableEdges.end());

    // Linear scan to merge duplicates using log-sum-exp for numerical stability
    // log(e^a + e^b) = max(a,b) + log(1 + e^{-|a-b|})
    std::vector<AztecEdge> newEdges;
    newEdges.reserve(sortableEdges.size());

    for (size_t i = 0; i < sortableEdges.size(); ) {
        // Find range of edges with same endpoints
        size_t j = i + 1;
        while (j < sortableEdges.size() && sortableEdges[i].sameEndpoints(sortableEdges[j])) {
            ++j;
        }

        // Merge edges in range [i, j) using log-sum-exp
        const AztecEdge& firstEdge = remappedEdges[sortableEdges[i].originalIndex];
        mp_real mergedLogWeight = firstEdge.logWeight;

        for (size_t k = i + 1; k < j; ++k) {
            mp_real b = remappedEdges[sortableEdges[k].originalIndex].logWeight;
            // Log-sum-exp: log(e^a + e^b) = max(a,b) + log(1 + e^{-|a-b|})
            mp_real maxAB = (mergedLogWeight > b) ? mergedLogWeight : b;
            mp_real diff = std::abs(mergedLogWeight - b);
            mergedLogWeight = maxAB + log(mp_real(1) + exp(-diff));
        }

        // Create merged edge
        AztecEdge mergedEdge;
        mergedEdge.v1 = sortableEdges[i].v1;
        mergedEdge.v2 = sortableEdges[i].v2;
        mergedEdge.logWeight = mergedLogWeight;
        mergedEdge.isHorizontal = firstEdge.isHorizontal;
        mergedEdge.gaugeTransformed = false;
        mergedEdge.active = true;
        newEdges.push_back(mergedEdge);

        i = j;  // Move to next group
    }

    // Update global state
    g_aztecVertices = newVertices;
    g_aztecEdges = newEdges;

    // Clear highlighting
    for (auto& v : g_aztecVertices) {
        v.inVgauge = false;
        v.toContract = false;
    }

    g_aztecReductionStep = 4;
    rebuildAdjacency();
}

// STEP 5: White contraction - merge white vertices on i+j = -n and i+j = n-2 into single vertices
// Double edges between pairs get summed weights
static void aztecStep5_WhiteContraction() {
    if (g_aztecReductionStep != 4) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;

    // Find white vertices on i+j = -n (SW diagonal)
    std::vector<int> negDiagWhite;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (!g_aztecVertices[idx].isWhite) continue;  // Only WHITE vertices
        int i = (int)std::round(g_aztecVertices[idx].x - 0.5);
        int j = (int)std::round(g_aztecVertices[idx].y - 0.5);
        if (i + j == -n) {
            negDiagWhite.push_back((int)idx);
        }
    }

    // Find white vertices on i+j = n-2 (NE diagonal)
    std::vector<int> posDiagWhite;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (!g_aztecVertices[idx].isWhite) continue;  // Only WHITE vertices
        int i = (int)std::round(g_aztecVertices[idx].x - 0.5);
        int j = (int)std::round(g_aztecVertices[idx].y - 0.5);
        if (i + j == n - 2) {
            posDiagWhite.push_back((int)idx);
        }
    }

    // Contract each diagonal: keep first vertex, redirect edges from others, set position
    // Use vector for O(1) redirect lookup (-1 means no redirect)
    std::vector<int> redirect(g_aztecVertices.size(), -1);

    auto contractDiagonal = [&](std::vector<int>& diagVertices, double newX, double newY) {
        if (diagVertices.size() == 0) return;

        int keepIdx = diagVertices[0];  // Keep the first vertex

        // Set the contracted vertex position
        g_aztecVertices[keepIdx].x = newX;
        g_aztecVertices[keepIdx].y = newY;

        // Map from old vertex index to new (redirected) index
        for (size_t i = 1; i < diagVertices.size(); i++) {
            redirect[diagVertices[i]] = keepIdx;
        }

        // Mark vertices for removal (all except first)
        for (size_t i = 1; i < diagVertices.size(); i++) {
            g_aztecVertices[diagVertices[i]].toContract = true;
        }
    };

    // Contract SW diagonal (i+j = -n) to position (-(n-0.5), -(n-0.5)) = (-n+0.5, -n+0.5)
    contractDiagonal(negDiagWhite, -n + 0.5, -n + 0.5);
    // Contract NE diagonal (i+j = n-2) to position (n-0.5, n-0.5)
    contractDiagonal(posDiagWhite, n - 0.5, n - 0.5);

    // Redirect edges using O(1) vector lookup
    for (auto& e : g_aztecEdges) {
        if (redirect[e.v1] != -1) e.v1 = redirect[e.v1];
        if (redirect[e.v2] != -1) e.v2 = redirect[e.v2];
    }

    // Remove marked vertices - use vector for O(1) lookup
    std::vector<AztecVertex> newVertices;
    std::vector<int> oldToNew(g_aztecVertices.size(), -1);
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (!g_aztecVertices[idx].toContract) {
            oldToNew[idx] = (int)newVertices.size();
            newVertices.push_back(g_aztecVertices[idx]);
        }
    }

    // Remap edge indices and collect edges
    std::vector<AztecEdge> remappedEdges;
    for (auto& e : g_aztecEdges) {
        if (oldToNew[e.v1] != -1 && oldToNew[e.v2] != -1) {
            AztecEdge newEdge = e;
            newEdge.v1 = oldToNew[e.v1];
            newEdge.v2 = oldToNew[e.v2];
            // Skip self-loops
            if (newEdge.v1 != newEdge.v2) {
                remappedEdges.push_back(newEdge);
            }
        }
    }

    // Merge double edges using vector-sort-scan pattern (cache-friendly, no per-edge allocations)
    // Collect edges with normalized vertex order for sorting
    std::vector<SortableEdge> sortableEdges;
    sortableEdges.reserve(remappedEdges.size());
    for (size_t i = 0; i < remappedEdges.size(); ++i) {
        int v1 = remappedEdges[i].v1;
        int v2 = remappedEdges[i].v2;
        if (v1 > v2) std::swap(v1, v2);
        sortableEdges.push_back({v1, v2, (int)i});
    }

    // Sort to bring duplicate edges together
    std::sort(sortableEdges.begin(), sortableEdges.end());

    // Linear scan to merge duplicates using log-sum-exp for numerical stability
    // log(e^a + e^b) = max(a,b) + log(1 + e^{-|a-b|})
    std::vector<AztecEdge> newEdges;
    newEdges.reserve(sortableEdges.size());

    for (size_t i = 0; i < sortableEdges.size(); ) {
        // Find range of edges with same endpoints
        size_t j = i + 1;
        while (j < sortableEdges.size() && sortableEdges[i].sameEndpoints(sortableEdges[j])) {
            ++j;
        }

        // Merge edges in range [i, j) using log-sum-exp
        const AztecEdge& firstEdge = remappedEdges[sortableEdges[i].originalIndex];
        mp_real mergedLogWeight = firstEdge.logWeight;

        for (size_t k = i + 1; k < j; ++k) {
            mp_real b = remappedEdges[sortableEdges[k].originalIndex].logWeight;
            // Log-sum-exp: log(e^a + e^b) = max(a,b) + log(1 + e^{-|a-b|})
            mp_real maxAB = (mergedLogWeight > b) ? mergedLogWeight : b;
            mp_real diff = std::abs(mergedLogWeight - b);
            mergedLogWeight = maxAB + log(mp_real(1) + exp(-diff));
        }

        // Create merged edge
        AztecEdge mergedEdge;
        mergedEdge.v1 = sortableEdges[i].v1;
        mergedEdge.v2 = sortableEdges[i].v2;
        mergedEdge.logWeight = mergedLogWeight;
        mergedEdge.isHorizontal = firstEdge.isHorizontal;
        mergedEdge.gaugeTransformed = false;
        mergedEdge.active = true;
        newEdges.push_back(mergedEdge);

        i = j;  // Move to next group
    }

    // Update global state
    g_aztecVertices = newVertices;
    g_aztecEdges = newEdges;

    // Clear highlighting
    for (auto& v : g_aztecVertices) {
        v.inVgauge = false;
        v.toContract = false;
    }

    g_aztecReductionStep = 5;
    rebuildAdjacency();
}

// STEP 6: Shading - mark faces for grey/black rendering (Folding step 1)
// This is a visual step - grey faces have white at top-left, black faces have black at top-left
// Also computes black quad centers for later use
static void aztecStep6_Shading() {
    if (g_aztecReductionStep != 5) return;
    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    // Build vertex index using 64-bit integer keys (unordered for O(1) lookup)
    std::unordered_map<int64_t, int> vertexIndex;
    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        vertexIndex[makePosKey(g_aztecVertices[i].x, g_aztecVertices[i].y)] = (int)i;
    }

    // Build edge lookup using ordered pairs of vertex keys (unordered for O(1) lookup)
    std::unordered_set<std::pair<int64_t, int64_t>, PairHash64> edgeSet;
    for (const auto& e : g_aztecEdges) {
        int64_t k1 = makePosKey(g_aztecVertices[e.v1].x, g_aztecVertices[e.v1].y);
        int64_t k2 = makePosKey(g_aztecVertices[e.v2].x, g_aztecVertices[e.v2].y);
        edgeSet.insert(k1 < k2 ? std::make_pair(k1, k2) : std::make_pair(k2, k1));
    }

    // Helper to check if edge exists
    auto hasEdge = [&](int64_t k1, int64_t k2) {
        return edgeSet.count(k1 < k2 ? std::make_pair(k1, k2) : std::make_pair(k2, k1)) > 0;
    };

    // Find all black quad centers
    // Black quads have WHITE vertices at NW (TL) and SE (BR) corners
    g_blackQuadCenters.clear();
    std::unordered_set<int64_t> visitedFaces;

    for (const auto& v : g_aztecVertices) {
        double x = v.x, y = v.y;
        int64_t faceKey = makePosKey(x, y);
        if (visitedFaces.count(faceKey)) continue;

        // Look for face with BL at (x, y)
        int64_t blKey = makePosKey(x, y);
        int64_t brKey = makePosKey(x + 1, y);
        int64_t tlKey = makePosKey(x, y + 1);
        int64_t trKey = makePosKey(x + 1, y + 1);

        if (vertexIndex.count(blKey) && vertexIndex.count(brKey) &&
            vertexIndex.count(tlKey) && vertexIndex.count(trKey)) {
            // Check all 4 edges exist
            if (hasEdge(blKey, brKey) && hasEdge(tlKey, trKey) &&
                hasEdge(blKey, tlKey) && hasEdge(brKey, trKey)) {
                visitedFaces.insert(faceKey);

                int blIdx = vertexIndex[blKey];
                int brIdx = vertexIndex[brKey];
                int tlIdx = vertexIndex[tlKey];
                int trIdx = vertexIndex[trKey];

                bool tlWhite = g_aztecVertices[tlIdx].isWhite;
                bool brWhite = g_aztecVertices[brIdx].isWhite;

                // Black quad: WHITE at NW and SE
                if (tlWhite && brWhite) {
                    double cx = (g_aztecVertices[blIdx].x + g_aztecVertices[brIdx].x +
                                 g_aztecVertices[tlIdx].x + g_aztecVertices[trIdx].x) / 4.0;
                    double cy = (g_aztecVertices[blIdx].y + g_aztecVertices[brIdx].y +
                                 g_aztecVertices[tlIdx].y + g_aztecVertices[trIdx].y) / 4.0;
                    g_blackQuadCenters.push_back({cx, cy});
                }
            }
        }
    }

    g_aztecReductionStep = 6;
    rebuildAdjacency();
}

// STEP 7: Mark diagonal vertices (Folding step 2)
// Rule: highlight vertices where |x| + |y| <= n - 3
static void aztecStep7_MarkDiagonalVertices() {
    if (g_aztecReductionStep != 6) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;

    for (size_t vIdx = 0; vIdx < g_aztecVertices.size(); vIdx++) {
        double x = g_aztecVertices[vIdx].x;
        double y = g_aztecVertices[vIdx].y;

        // Highlight if |x| + |y| <= n - 3
        if (std::abs(x) + std::abs(y) <= n - 3 + 0.01) {  // small epsilon for float comparison
            g_aztecVertices[vIdx].inVgauge = true;
        }
    }

    g_aztecReductionStep = 7;
    // Skip rebuildAdjacency() - only marked inVgauge flags, no topology change
    // Step 8 builds its own local vertex/edge lookups
}

// STEP 8: Split green vertices into 3-vertex chains (Folding step 3)
// WHITE vertex -> NW white -- middle black -- SE white
// BLACK vertex -> SW black -- middle white -- NE black
// Non-selected vertices in black quads shift towards center
static void aztecStep8_SplitVertices() {
    if (g_aztecReductionStep != 7) return;

    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    const double shiftAmount = 0.2;  // Shift towards center for non-selected vertices

    // Find all black quads and their vertex indices
    // Black quads have WHITE vertices at NW (TL) and SE (BR) corners
    // Use cached quads from Step 12 if available, otherwise compute using g_adj
    struct BlackQuad {
        int blIdx, brIdx, tlIdx, trIdx;
        double cx, cy;  // center
    };
    std::vector<BlackQuad> blackQuads;
    std::unordered_set<int> verticesInBlackQuads;  // indices of vertices belonging to black quads

    if (g_cachedBlackQuadsLevel == g_aztecLevel && !g_cachedBlackQuads.empty()) {
        // Use cached quads from Step 12
        blackQuads.reserve(g_cachedBlackQuads.size());
        for (const auto& cq : g_cachedBlackQuads) {
            BlackQuad bq;
            bq.blIdx = cq.blIdx; bq.brIdx = cq.brIdx;
            bq.tlIdx = cq.tlIdx; bq.trIdx = cq.trIdx;
            bq.cx = cq.cx; bq.cy = cq.cy;
            blackQuads.push_back(bq);
            verticesInBlackQuads.insert(cq.blIdx);
            verticesInBlackQuads.insert(cq.brIdx);
            verticesInBlackQuads.insert(cq.tlIdx);
            verticesInBlackQuads.insert(cq.trIdx);
        }
    } else {
        // Fallback: compute quads using g_adj (topological search, no hash maps)
        // For each vertex as potential BL, find Right and Top neighbors via adjacency
        std::vector<bool> usedAsBL(g_aztecVertices.size(), false);

        for (int blIdx = 0; blIdx < (int)g_aztecVertices.size(); blIdx++) {
            if (usedAsBL[blIdx]) continue;

            double blX = g_aztecVertices[blIdx].x;
            double blY = g_aztecVertices[blIdx].y;

            // Find Right (BR) and Top (TL) neighbors using adjacency
            int brIdx = -1, tlIdx = -1;
            for (int eIdx : g_adj[blIdx]) {
                const auto& edge = g_aztecEdges[eIdx];
                int nIdx = (edge.v1 == blIdx) ? edge.v2 : edge.v1;
                double dx = g_aztecVertices[nIdx].x - blX;
                double dy = g_aztecVertices[nIdx].y - blY;

                if (std::abs(dx - 1.0) < 0.01 && std::abs(dy) < 0.01) brIdx = nIdx;  // Right
                if (std::abs(dx) < 0.01 && std::abs(dy - 1.0) < 0.01) tlIdx = nIdx;  // Top
            }

            if (brIdx == -1 || tlIdx == -1) continue;

            // Find TR: check if BR has a Top neighbor that is also TL's Right neighbor
            int trIdx = -1;
            for (int eIdx : g_adj[brIdx]) {
                const auto& edge = g_aztecEdges[eIdx];
                int nIdx = (edge.v1 == brIdx) ? edge.v2 : edge.v1;
                double dx = g_aztecVertices[nIdx].x - g_aztecVertices[brIdx].x;
                double dy = g_aztecVertices[nIdx].y - g_aztecVertices[brIdx].y;

                if (std::abs(dx) < 0.01 && std::abs(dy - 1.0) < 0.01) {
                    // Found BR's top neighbor, verify it connects to TL
                    for (int eIdx2 : g_adj[tlIdx]) {
                        const auto& edge2 = g_aztecEdges[eIdx2];
                        int nIdx2 = (edge2.v1 == tlIdx) ? edge2.v2 : edge2.v1;
                        if (nIdx2 == nIdx) {
                            trIdx = nIdx;
                            break;
                        }
                    }
                    if (trIdx != -1) break;
                }
            }

            if (trIdx == -1) continue;

            // Found a quad - check if it's a black quad (WHITE at TL and BR)
            bool tlWhite = g_aztecVertices[tlIdx].isWhite;
            bool brWhite = g_aztecVertices[brIdx].isWhite;

            if (tlWhite && brWhite) {
                usedAsBL[blIdx] = true;

                double cx = (g_aztecVertices[blIdx].x + g_aztecVertices[brIdx].x +
                             g_aztecVertices[tlIdx].x + g_aztecVertices[trIdx].x) / 4.0;
                double cy = (g_aztecVertices[blIdx].y + g_aztecVertices[brIdx].y +
                             g_aztecVertices[tlIdx].y + g_aztecVertices[trIdx].y) / 4.0;

                BlackQuad bq;
                bq.blIdx = blIdx; bq.brIdx = brIdx;
                bq.tlIdx = tlIdx; bq.trIdx = trIdx;
                bq.cx = cx; bq.cy = cy;
                blackQuads.push_back(bq);

                verticesInBlackQuads.insert(blIdx);
                verticesInBlackQuads.insert(brIdx);
                verticesInBlackQuads.insert(tlIdx);
                verticesInBlackQuads.insert(trIdx);
            }
        }
    }

    // Store black quad centers globally
    g_blackQuadCenters.clear();
    for (const auto& bq : blackQuads) {
        g_blackQuadCenters.push_back({bq.cx, bq.cy});
    }

    // For each black quad, shift non-selected vertices towards center
    for (const auto& bq : blackQuads) {
        int corners[4] = {bq.blIdx, bq.brIdx, bq.tlIdx, bq.trIdx};
        for (int i = 0; i < 4; i++) {
            int idx = corners[i];
            if (!g_aztecVertices[idx].inVgauge) {  // Only non-selected vertices
                double vx = g_aztecVertices[idx].x;
                double vy = g_aztecVertices[idx].y;
                // Direction towards center
                double dx = bq.cx - vx;
                double dy = bq.cy - vy;
                // Normalize and scale
                double len = std::sqrt(dx*dx + dy*dy);
                if (len > 0.01) {
                    g_aztecVertices[idx].x += shiftAmount * dx / len;
                    g_aztecVertices[idx].y += shiftAmount * dy / len;
                }
            }
        }
    }

    // Collect selected (green) vertex indices before adding new vertices
    std::vector<int> selectedVertices;
    for (size_t idx = 0; idx < g_aztecVertices.size(); idx++) {
        if (g_aztecVertices[idx].inVgauge) {
            selectedVertices.push_back((int)idx);
        }
    }

    // For each selected vertex, create mapping of which new vertex gets which edges
    // Using vectors indexed by vertex ID instead of hash maps for O(1) direct access
    size_t numV = g_aztecVertices.size();
    std::vector<int> oldToNW(numV, -1);  // selected idx -> new NW/SW vertex idx (-1 = not selected)
    std::vector<int> oldToSE(numV, -1);  // selected idx -> new SE/NE vertex idx (-1 = not selected)

    // Store original positions before any modification
    std::vector<std::pair<double, double>> originalPos(numV);
    std::vector<int8_t> originalColor(numV, -1);  // -1 = not selected, 0 = black, 1 = white
    for (int idx : selectedVertices) {
        originalPos[idx] = {g_aztecVertices[idx].x, g_aztecVertices[idx].y};
        originalColor[idx] = g_aztecVertices[idx].isWhite ? 1 : 0;
    }

    // Record edge count before adding chain edges
    size_t originalEdgeCount = g_aztecEdges.size();

    // Process each selected vertex - create outer vertices and chain edges
    for (int idx : selectedVertices) {
        double x = originalPos[idx].first;
        double y = originalPos[idx].second;
        bool isWhite = (originalColor[idx] == 1);

        // Create two new outer vertices with SAME color as original
        AztecVertex outer1, outer2;
        outer1.isWhite = isWhite;
        outer1.inVgauge = false;
        outer1.toContract = false;

        outer2.isWhite = isWhite;
        outer2.inVgauge = false;
        outer2.toContract = false;

        if (isWhite) {
            // WHITE: split NW-SE
            // NW vertex at (-0.2, +0.2) offset
            outer1.x = x - shiftAmount;
            outer1.y = y + shiftAmount;
            // SE vertex at (+0.2, -0.2) offset
            outer2.x = x + shiftAmount;
            outer2.y = y - shiftAmount;
        } else {
            // BLACK: split SW-NE
            // SW vertex at (-0.2, -0.2) offset
            outer1.x = x - shiftAmount;
            outer1.y = y - shiftAmount;
            // NE vertex at (+0.2, +0.2) offset
            outer2.x = x + shiftAmount;
            outer2.y = y + shiftAmount;
        }

        int outerIdx1 = (int)g_aztecVertices.size();
        int outerIdx2 = (int)g_aztecVertices.size() + 1;

        g_aztecVertices.push_back(outer1);
        g_aztecVertices.push_back(outer2);

        // Middle vertex stays at original position but color flipped
        g_aztecVertices[idx].isWhite = !isWhite;
        g_aztecVertices[idx].inVgauge = false;

        oldToNW[idx] = outerIdx1;  // NW for white, SW for black
        oldToSE[idx] = outerIdx2;  // SE for white, NE for black
    }

    // Redirect ONLY original edges (not chain edges) from selected vertices to outer vertices
    for (size_t eIdx = 0; eIdx < originalEdgeCount; eIdx++) {
        auto& e = g_aztecEdges[eIdx];
        // Check if v1 was a selected vertex (vector lookup instead of hash map)
        if (e.v1 < (int)numV && oldToNW[e.v1] != -1) {
            int oldIdx = e.v1;
            bool wasWhite = (originalColor[oldIdx] == 1);
            double oldX = originalPos[oldIdx].first;
            double oldY = originalPos[oldIdx].second;
            double otherX = g_aztecVertices[e.v2].x;
            double otherY = g_aztecVertices[e.v2].y;

            // Determine which direction the neighbor is
            double dx = otherX - oldX;
            double dy = otherY - oldY;

            if (wasWhite) {
                // WHITE: NW gets left and up, SE gets right and down
                if (dx < -0.01 || dy > 0.01) {
                    e.v1 = oldToNW[oldIdx];  // NW
                } else {
                    e.v1 = oldToSE[oldIdx];  // SE
                }
            } else {
                // BLACK: SW gets left and down, NE gets right and up
                if (dx < -0.01 || dy < -0.01) {
                    e.v1 = oldToNW[oldIdx];  // SW
                } else {
                    e.v1 = oldToSE[oldIdx];  // NE
                }
            }
        }

        // Check if v2 was a selected vertex (vector lookup instead of hash map)
        if (e.v2 < (int)numV && oldToNW[e.v2] != -1) {
            int oldIdx = e.v2;
            bool wasWhite = (originalColor[oldIdx] == 1);
            double oldX = originalPos[oldIdx].first;
            double oldY = originalPos[oldIdx].second;
            double otherX = g_aztecVertices[e.v1].x;
            double otherY = g_aztecVertices[e.v1].y;

            // Determine which direction the neighbor is
            double dx = otherX - oldX;
            double dy = otherY - oldY;

            if (wasWhite) {
                // WHITE: NW gets left and up, SE gets right and down
                if (dx < -0.01 || dy > 0.01) {
                    e.v2 = oldToNW[oldIdx];  // NW
                } else {
                    e.v2 = oldToSE[oldIdx];  // SE
                }
            } else {
                // BLACK: SW gets left and down, NE gets right and up
                if (dx < -0.01 || dy < -0.01) {
                    e.v2 = oldToNW[oldIdx];  // SW
                } else {
                    e.v2 = oldToSE[oldIdx];  // NE
                }
            }
        }
    }

    // Now add chain edges: outer1 -- middle -- outer2
    for (int idx : selectedVertices) {
        int outerIdx1 = oldToNW[idx];
        int outerIdx2 = oldToSE[idx];

        AztecEdge edge1, edge2;
        edge1.v1 = outerIdx1;
        edge1.v2 = idx;
        edge1.logWeight = 0;  // log(1) = 0
        edge1.isHorizontal = false;
        edge1.gaugeTransformed = false;

        edge2.v1 = idx;
        edge2.v2 = outerIdx2;
        edge2.logWeight = 0;  // log(1) = 0
        edge2.isHorizontal = false;
        edge2.gaugeTransformed = false;

        g_aztecEdges.push_back(edge1);
        g_aztecEdges.push_back(edge2);
    }

    // Clear highlighting
    for (auto& v : g_aztecVertices) {
        v.inVgauge = false;
        v.toContract = false;
    }

    g_aztecReductionStep = 8;
    rebuildAdjacency();
}

// STEP 9: Diagonal Gauge Transform (Folding step 3b)
// Gauge transform trivalent vertices connected to outer boundary vertices (n-1/2, n-1/2)
// to make all diagonal edge weights equal to 1 before urban renewal
static void aztecStep9_DiagonalGauge() {
    if (g_aztecReductionStep != 8) return;
    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    int n = g_aztecLevel;
    double outerCoord = n - 0.5;  // Outer boundary coordinate

    // Find the 4 outer boundary vertices at corners (±(n-0.5), ±(n-0.5))
    std::set<int> outerBoundaryVerts;
    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        double x = g_aztecVertices[i].x;
        double y = g_aztecVertices[i].y;
        if ((std::abs(std::abs(x) - outerCoord) < 0.01) &&
            (std::abs(std::abs(y) - outerCoord) < 0.01)) {
            outerBoundaryVerts.insert((int)i);
        }
    }

    // Build adjacency list - using vector for O(1) access
    std::vector<std::vector<std::pair<int, int>>> adj(g_aztecVertices.size());
    for (size_t eIdx = 0; eIdx < g_aztecEdges.size(); eIdx++) {
        int v1 = g_aztecEdges[eIdx].v1;
        int v2 = g_aztecEdges[eIdx].v2;
        adj[v1].push_back({v2, (int)eIdx});
        adj[v2].push_back({v1, (int)eIdx});
    }

    // Find trivalent vertices connected to outer boundary vertices
    // These are the n-2 vertices per corner that need gauge transform
    // IMPORTANT: Skip vertices that are themselves outer boundary corners
    for (int outerIdx : outerBoundaryVerts) {
        // Find neighbors of the outer boundary vertex
        for (const auto& [neighborIdx, diagEdgeIdx] : adj[outerIdx]) {
            // Skip if this neighbor is itself an outer boundary corner
            if (outerBoundaryVerts.count(neighborIdx)) {
                continue;
            }

            // Check if it's trivalent (degree 3)
            if (adj[neighborIdx].size() == 3) {
                // Work in LOG SPACE: divide becomes subtract
                mp_real logDiagWeight = g_aztecEdges[diagEdgeIdx].logWeight;
                // Skip if already ~1 (log(1) = 0)
                if (std::abs(logDiagWeight) > 1e-10) {
                    // Gauge transform: divide all edges at this vertex by diagWeight
                    // In log space: logW -= logDiagWeight
                    for (const auto& [_, edgeIdx] : adj[neighborIdx]) {
                        g_aztecEdges[edgeIdx].logWeight -= logDiagWeight;
                        g_aztecEdges[edgeIdx].gaugeTransformed = true;
                    }
                }
            }
        }
    }

    g_aztecReductionStep = 9;
    // Skip rebuildAdjacency() - only modified edge weights, no topology change
    // Step 10 builds its own local adjacency list
}

// STEP 10: Urban Renewal (Folding step 4)
// Optimized with Spatial Hashing: O(n^2) instead of O(n^4)
static void aztecStep10_UrbanRenewal() {
    if (g_aztecReductionStep != 9) return;
    pushAztecState();

    // Clear previous step's highlighting
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    // 1. Build Adjacency List (O(E) ~ O(n^2))
    std::vector<std::vector<std::pair<int, int>>> adj(g_aztecVertices.size());
    for (size_t eIdx = 0; eIdx < g_aztecEdges.size(); eIdx++) {
        int v1 = g_aztecEdges[eIdx].v1;
        int v2 = g_aztecEdges[eIdx].v2;
        adj[v1].push_back({v2, (int)eIdx});
        adj[v2].push_back({v1, (int)eIdx});
    }

    // 2. Build Transient Spatial Grid (O(V) ~ O(n^2))
    // We use a simple integer coordinate key. Since vertices are roughly unit distance,
    // a 1x1 grid is efficient.
    std::unordered_map<int64_t, std::vector<int>> spatialGrid;
    auto getGridKey = [](double x, double y) -> int64_t {
        // Floor guarantees correct bucket for negatives
        int gx = static_cast<int>(std::floor(x));
        int gy = static_cast<int>(std::floor(y));
        // Pack into int64: High 32 bits X, Low 32 bits Y
        return (static_cast<int64_t>(gx) << 32) | (static_cast<uint32_t>(gy));
    };

    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        spatialGrid[getGridKey(g_aztecVertices[i].x, g_aztecVertices[i].y)].push_back((int)i);
    }

    // Track vertices and edges to remove
    std::set<int> verticesToRemove;
    std::set<int> edgesToRemove;
    std::vector<AztecEdge> newEdges;

    // 3. Process each black quad (O(Q) ~ O(n^2))
    for (const auto& center : g_blackQuadCenters) {
        // Find the 4 inner vertices using the Grid (Constant time lookup vs Linear scan)
        std::vector<std::pair<double, int>> vertsWithDist;

        int cx = static_cast<int>(std::floor(center.first));
        int cy = static_cast<int>(std::floor(center.second));

        // Check 3x3 grid cells around the center
        for (int dx = -1; dx <= 1; dx++) {
            for (int dy = -1; dy <= 1; dy++) {
                int64_t key = (static_cast<int64_t>(cx + dx) << 32) | (static_cast<uint32_t>(cy + dy));
                auto it = spatialGrid.find(key);
                if (it != spatialGrid.end()) {
                    for (int idx : it->second) {
                        double d = std::hypot(g_aztecVertices[idx].x - center.first,
                                              g_aztecVertices[idx].y - center.second);
                        // Optimization: Inner vertices are usually ~0.707 units away.
                        // Threshold 1.5 safely captures them without false positives.
                        if (d < 1.5) {
                            vertsWithDist.push_back({d, idx});
                        }
                    }
                }
            }
        }

        // Sort by distance to find the closest 4
        std::sort(vertsWithDist.begin(), vertsWithDist.end());

        std::set<int> innerSet;
        std::vector<int> innerVerts;
        for (int i = 0; i < 4 && i < (int)vertsWithDist.size(); i++) {
            innerVerts.push_back(vertsWithDist[i].second);
            innerSet.insert(vertsWithDist[i].second);
        }

        if (innerVerts.size() != 4) continue;

        // Sort inner vertices by quadrant around center (replaces expensive atan2)
        // Quadrant order matches atan2 angle ordering: SW(0), SE(1), NE(2), NW(3)
        auto getQuadrant = [&](int idx) -> int {
            double dx = g_aztecVertices[idx].x - center.first;
            double dy = g_aztecVertices[idx].y - center.second;
            if (dy < 0) return (dx < 0) ? 0 : 1;  // SW=0, SE=1
            else        return (dx > 0) ? 2 : 3;  // NE=2, NW=3
        };
        std::sort(innerVerts.begin(), innerVerts.end(), [&](int a, int b) {
            return getQuadrant(a) < getQuadrant(b);
        });

        // For each inner vertex, find the outer diagonal vertex
        std::vector<int> outerVerts(4, -1);
        std::vector<int> diagEdgeIdx(4, -1);

        for (int i = 0; i < 4; i++) {
            int innerIdx = innerVerts[i];
            for (const auto& [neighborIdx, edgeIdx] : adj[innerIdx]) {
                if (innerSet.find(neighborIdx) == innerSet.end()) {
                    outerVerts[i] = neighborIdx;
                    diagEdgeIdx[i] = edgeIdx;
                    break;
                }
            }
        }

        // Verify we found all 4 outer vertices
        bool valid = true;
        for (int i = 0; i < 4; i++) {
            if (outerVerts[i] == -1) { valid = false; break; }
        }
        if (!valid) continue;

        // Find quad edges and weights
        std::vector<mp_real> logQuadWeights(4, mp_real(0));
        std::vector<int> quadEdgeIdx(4, -1);

        for (int i = 0; i < 4; i++) {
            int v1 = innerVerts[i];
            int v2 = innerVerts[(i + 1) % 4];
            for (const auto& [neighborIdx, edgeIdx] : adj[v1]) {
                if (neighborIdx == v2) {
                    quadEdgeIdx[i] = edgeIdx;
                    logQuadWeights[i] = g_aztecEdges[edgeIdx].logWeight;
                    break;
                }
            }
        }

        // Compute urban renewal transformation (Standard Logic)
        mp_real log_x = logQuadWeights[0], log_y = logQuadWeights[1];
        mp_real log_z = logQuadWeights[2], log_w = logQuadWeights[3];

        mp_real term1 = log_x + log_z;
        mp_real term2 = log_w + log_y;
        mp_real maxTerm = (term1 > term2) ? term1 : term2;
        mp_real diffTerm = abs(term1 - term2);
        // Fast path: if diff > 36, exp(-diff) < 1e-16 (below double epsilon)
        mp_real log_D = (diffTerm > 36.0) ? maxTerm : maxTerm + log(mp_real(1) + exp(-diffTerm));

        std::vector<mp_real> newLogWeights = {
            log_z - log_D, log_w - log_D,
            log_x - log_D, log_y - log_D
        };

        // Mark for removal
        for (int i = 0; i < 4; i++) verticesToRemove.insert(innerVerts[i]);
        for (int i = 0; i < 4; i++) {
            if (quadEdgeIdx[i] >= 0) edgesToRemove.insert(quadEdgeIdx[i]);
            if (diagEdgeIdx[i] >= 0) edgesToRemove.insert(diagEdgeIdx[i]);
        }

        // Add 4 new edges
        for (int i = 0; i < 4; i++) {
            AztecEdge newEdge;
            newEdge.v1 = outerVerts[i];
            newEdge.v2 = outerVerts[(i + 1) % 4];
            newEdge.logWeight = newLogWeights[i];
            newEdge.isHorizontal = false;
            newEdge.gaugeTransformed = true;
            newEdges.push_back(newEdge);
        }
    }

    // 4. Commit Changes (Batched Removal/Update)

    // Remove edges (filter idiom - O(E) instead of O(E²))
    {
        std::vector<AztecEdge> keptEdges;
        keptEdges.reserve(g_aztecEdges.size() - edgesToRemove.size());
        for (size_t i = 0; i < g_aztecEdges.size(); i++) {
            if (edgesToRemove.find((int)i) == edgesToRemove.end()) {
                keptEdges.push_back(g_aztecEdges[i]);
            }
        }
        g_aztecEdges = std::move(keptEdges);
    }

    // Remap vertices (Compact array)
    std::vector<int> vertexRemap(g_aztecVertices.size(), -1);
    std::vector<AztecVertex> finalVertices;
    int newIdx = 0;

    // Reserve to prevent reallocations
    finalVertices.reserve(g_aztecVertices.size() - verticesToRemove.size());

    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        if (verticesToRemove.find((int)i) == verticesToRemove.end()) {
            vertexRemap[i] = newIdx++;
            finalVertices.push_back(g_aztecVertices[i]);
        }
    }
    g_aztecVertices = std::move(finalVertices);

    // Update edge indices
    for (auto& e : g_aztecEdges) {
        e.v1 = vertexRemap[e.v1];
        e.v2 = vertexRemap[e.v2];
    }
    for (auto& e : newEdges) {
        e.v1 = vertexRemap[e.v1];
        e.v2 = vertexRemap[e.v2];
        g_aztecEdges.push_back(e);
    }

    // Clear black quad centers
    g_blackQuadCenters.clear();

    g_aztecReductionStep = 10;
    rebuildAdjacency();
}

// STEP 11: Combine Double Edges (Folding step 5)
// Replace each pair of double edges with a single edge, summing their weights
static void aztecStep11_CombineDoubleEdges() {
    if (g_aztecReductionStep != 10) return;
    pushAztecState();

    // Clear previous step's highlighting - only show edges modified in THIS step
    for (auto& e : g_aztecEdges) {
        e.gaugeTransformed = false;
    }

    // Group edges by vertex pair (normalized so smaller index first)
    // Using unordered_map for O(1) insertion instead of O(log E) with std::map
    std::unordered_map<std::pair<int,int>, std::vector<size_t>, PairHash> edgeGroups;
    for (size_t i = 0; i < g_aztecEdges.size(); i++) {
        int v1 = std::min(g_aztecEdges[i].v1, g_aztecEdges[i].v2);
        int v2 = std::max(g_aztecEdges[i].v1, g_aztecEdges[i].v2);
        edgeGroups[{v1, v2}].push_back(i);
    }

    // Find the boundary distance (max coordinate value) for ALL captures
    double maxCoord = 0;
    for (const auto& v : g_aztecVertices) {
        maxCoord = std::max(maxCoord, std::max(std::abs(v.x), std::abs(v.y)));
    }

    // Capture double edge ratios for T-embedding alpha values
    // Alpha edges: BOTH vertices on boundary (at max distance from origin)
    // This now works for any number of vertices, not just 4
    {
        DoubleEdgeRatios ratios;
        // Ratios are for computing T_k where k = g_aztecLevel - 2
        ratios.k = g_aztecLevel - 2;
        ratios.ratio_top = 1; ratios.num_top = 1; ratios.den_top = 1;
        ratios.ratio_bottom = 1; ratios.num_bottom = 1; ratios.den_bottom = 1;
        ratios.ratio_left = 1; ratios.num_left = 1; ratios.den_left = 1;
        ratios.ratio_right = 1; ratios.num_right = 1; ratios.den_right = 1;

        bool foundAnyAlpha = false;

        for (const auto& [vertPair, indices] : edgeGroups) {
            if (indices.size() == 2) {  // Double edge
                const auto& v1 = g_aztecVertices[vertPair.first];
                const auto& v2 = g_aztecVertices[vertPair.second];

                // Check if BOTH vertices are on the boundary (alpha edge)
                double dist1 = std::max(std::abs(v1.x), std::abs(v1.y));
                double dist2 = std::max(std::abs(v2.x), std::abs(v2.y));
                bool isAlphaEdge = (std::abs(dist1 - maxCoord) < 0.1 &&
                                    std::abs(dist2 - maxCoord) < 0.1);

                if (!isAlphaEdge) continue;

                // Get the two edges
                const auto& e0 = g_aztecEdges[indices[0]];
                const auto& e1 = g_aztecEdges[indices[1]];

                // For each edge, check if it goes from black to white
                bool e0_fromBlackToWhite = (g_aztecVertices[e0.v1].isWhite == false);
                bool e1_fromBlackToWhite = (g_aztecVertices[e1.v1].isWhite == false);

                // Compute ratio: black->white edge weight / white->black edge weight
                // In log space: log(ratio) = logWeight_num - logWeight_den
                mp_real logNum, logDen;
                if (e0_fromBlackToWhite && !e1_fromBlackToWhite) {
                    logNum = e0.logWeight;
                    logDen = e1.logWeight;
                } else if (!e0_fromBlackToWhite && e1_fromBlackToWhite) {
                    logNum = e1.logWeight;
                    logDen = e0.logWeight;
                } else {
                    // Both same direction - use default
                    logNum = e0.logWeight;
                    logDen = e1.logWeight;
                }
                // Convert back to actual values for storage (ratio is bounded)
                mp_real numerator = weightRatio(logNum);
                mp_real denominator = weightRatio(logDen);
                mp_real ratio = weightRatio(logNum - logDen);

                // Determine edge type by position (top/bottom/left/right)
                double x1 = v1.x, y1 = v1.y;
                double x2 = v2.x, y2 = v2.y;
                bool sameY = std::abs(y1 - y2) < 0.1;  // Horizontal edge
                bool sameX = std::abs(x1 - x2) < 0.1;  // Vertical edge

                if (sameY && (y1 + y2) / 2 > 0) {
                    ratios.ratio_top = ratio;
                    ratios.num_top = numerator;
                    ratios.den_top = denominator;
                    foundAnyAlpha = true;
                } else if (sameY && (y1 + y2) / 2 < 0) {
                    ratios.ratio_bottom = ratio;
                    ratios.num_bottom = numerator;
                    ratios.den_bottom = denominator;
                    foundAnyAlpha = true;
                } else if (sameX && (x1 + x2) / 2 < 0) {
                    ratios.ratio_left = ratio;
                    ratios.num_left = numerator;
                    ratios.den_left = denominator;
                    foundAnyAlpha = true;
                } else if (sameX && (x1 + x2) / 2 > 0) {
                    ratios.ratio_right = ratio;
                    ratios.num_right = numerator;
                    ratios.den_right = denominator;
                    foundAnyAlpha = true;
                }
            }
        }

        if (foundAnyAlpha) {
            g_doubleEdgeRatios.push_back(ratios);
        }
    }

    // Capture beta double edge ratios
    // Beta edges: one vertex on boundary, one inner
    if (g_aztecVertices.size() > 4) {
        // maxCoord already computed above

        BetaEdgeRatios betaRatios;
        // When we have N > 4 vertices at level L, these ratios are for computing T_{L-2}
        betaRatios.k = g_aztecLevel - 2;

        for (const auto& [vertPair, indices] : edgeGroups) {
            if (indices.size() == 2) {  // Double edge
                const auto& v1 = g_aztecVertices[vertPair.first];
                const auto& v2 = g_aztecVertices[vertPair.second];

                // Determine which is external (on boundary) vs inner
                double dist1 = std::max(std::abs(v1.x), std::abs(v1.y));
                double dist2 = std::max(std::abs(v2.x), std::abs(v2.y));

                // Alpha edges: both vertices on boundary (max distance)
                bool isAlphaEdge = (std::abs(dist1 - maxCoord) < 0.1 &&
                                    std::abs(dist2 - maxCoord) < 0.1);
                // Beta edges: exactly one vertex on boundary, one inner
                bool isBetaEdge = !isAlphaEdge &&
                                  ((std::abs(dist1 - maxCoord) < 0.1) !=
                                   (std::abs(dist2 - maxCoord) < 0.1));

                if (isBetaEdge) {
                    // Find the inner vertex (smaller max-distance from origin)
                    const auto& inner = (dist1 < dist2) ? v1 : v2;

                    // Map inner vertex coords to (i,j) via rounding
                    int i = (int)std::round(inner.x);
                    int j = (int)std::round(inner.y);

                    // Compute ratio based on white/black coloring
                    // Face weight formula uses edges from black to white
                    const auto& e0 = g_aztecEdges[indices[0]];
                    const auto& e1 = g_aztecEdges[indices[1]];

                    bool e0_fromBlackToWhite = (g_aztecVertices[e0.v1].isWhite == false);
                    bool e1_fromBlackToWhite = (g_aztecVertices[e1.v1].isWhite == false);

                    // Compute ratio in log space
                    mp_real logNum, logDen;
                    if (e0_fromBlackToWhite && !e1_fromBlackToWhite) {
                        logNum = e0.logWeight;
                        logDen = e1.logWeight;
                    } else if (!e0_fromBlackToWhite && e1_fromBlackToWhite) {
                        logNum = e1.logWeight;
                        logDen = e0.logWeight;
                    } else {
                        logNum = e0.logWeight;
                        logDen = e1.logWeight;
                    }
                    // Convert back to actual values for storage
                    mp_real numerator = weightRatio(logNum);
                    mp_real denominator = weightRatio(logDen);
                    mp_real ratio = weightRatio(logNum - logDen);
                    betaRatios.ratios[{i, j}] = ratio;
                    betaRatios.numerators[{i, j}] = numerator;
                    betaRatios.denominators[{i, j}] = denominator;
                }
            }
        }

        if (!betaRatios.ratios.empty()) {
            g_betaEdgeRatios.push_back(betaRatios);
        }
    }

    // Build new edge list with combined weights using log-sum-exp
    std::vector<AztecEdge> newEdges;
    for (const auto& [vertPair, indices] : edgeGroups) {
        bool isHoriz = g_aztecEdges[indices[0]].isHorizontal;
        bool gaugeT = g_aztecEdges[indices[0]].gaugeTransformed;

        // Sum weights in log space using log-sum-exp
        // Start with first edge's logWeight
        mp_real logTotalWeight = g_aztecEdges[indices[0]].logWeight;
        for (size_t i = 1; i < indices.size(); i++) {
            size_t idx = indices[i];
            // log(e^a + e^b) = max(a,b) + log(1 + e^{-|a-b|})
            mp_real a = logTotalWeight;
            mp_real b = g_aztecEdges[idx].logWeight;
            mp_real maxAB = (a > b) ? a : b;
            mp_real diff = abs(a - b);
            // Fast path: if diff > 36, exp(-diff) < 1e-16 (below double epsilon)
            logTotalWeight = (diff > 36.0) ? maxAB : maxAB + log(mp_real(1) + exp(-diff));
            gaugeT = gaugeT || g_aztecEdges[idx].gaugeTransformed;
        }

        // Create single combined edge
        AztecEdge combined;
        combined.v1 = vertPair.first;
        combined.v2 = vertPair.second;
        combined.logWeight = logTotalWeight;
        combined.isHorizontal = isHoriz;
        combined.gaugeTransformed = gaugeT;
        newEdges.push_back(combined);
    }

    g_aztecEdges = newEdges;
    g_aztecReductionStep = 11;
    rebuildAdjacency();
}

// STEP 12: Start Next Iteration (decrease level, back to fold 1)
static void aztecStep12_StartNextIteration() {
    if (g_aztecReductionStep != 11) return;
    if (g_aztecLevel <= 1) return;  // Can't reduce further

    pushAztecState();

    int oldLevel = g_aztecLevel;
    g_aztecLevel--;
    int newLevel = g_aztecLevel;

    // Move the 4 outer boundary vertices inward to match new level
    // Old boundary: ±(oldLevel - 0.5), New boundary: ±(newLevel - 0.5)
    double oldBound = oldLevel - 0.5;
    double newBound = newLevel - 0.5;

    for (auto& v : g_aztecVertices) {
        // Check if this is an outer corner vertex
        if (std::abs(std::abs(v.x) - oldBound) < 0.01 && std::abs(std::abs(v.y) - oldBound) < 0.01) {
            // Move to new boundary position (preserve sign)
            v.x = (v.x > 0) ? newBound : -newBound;
            v.y = (v.y > 0) ? newBound : -newBound;
        }
    }

    // Re-compute black quad centers using g_adj (topological search, no hash maps)
    // Black quads have WHITE vertices at NW (TL) and SE (BR) corners
    g_blackQuadCenters.clear();
    g_cachedBlackQuads.clear();
    std::vector<bool> usedAsBL(g_aztecVertices.size(), false);

    for (int blIdx = 0; blIdx < (int)g_aztecVertices.size(); blIdx++) {
        if (usedAsBL[blIdx]) continue;

        double blX = g_aztecVertices[blIdx].x;
        double blY = g_aztecVertices[blIdx].y;

        // Find Right (BR) and Top (TL) neighbors using adjacency
        int brIdx = -1, tlIdx = -1;
        for (int eIdx : g_adj[blIdx]) {
            const auto& edge = g_aztecEdges[eIdx];
            int nIdx = (edge.v1 == blIdx) ? edge.v2 : edge.v1;
            double dx = g_aztecVertices[nIdx].x - blX;
            double dy = g_aztecVertices[nIdx].y - blY;

            if (std::abs(dx - 1.0) < 0.01 && std::abs(dy) < 0.01) brIdx = nIdx;  // Right
            if (std::abs(dx) < 0.01 && std::abs(dy - 1.0) < 0.01) tlIdx = nIdx;  // Top
        }

        if (brIdx == -1 || tlIdx == -1) continue;

        // Find TR: check if BR has a Top neighbor that is also TL's Right neighbor
        int trIdx = -1;
        for (int eIdx : g_adj[brIdx]) {
            const auto& edge = g_aztecEdges[eIdx];
            int nIdx = (edge.v1 == brIdx) ? edge.v2 : edge.v1;
            double dx = g_aztecVertices[nIdx].x - g_aztecVertices[brIdx].x;
            double dy = g_aztecVertices[nIdx].y - g_aztecVertices[brIdx].y;

            if (std::abs(dx) < 0.01 && std::abs(dy - 1.0) < 0.01) {
                // Found BR's top neighbor, verify it connects to TL
                for (int eIdx2 : g_adj[tlIdx]) {
                    const auto& edge2 = g_aztecEdges[eIdx2];
                    int nIdx2 = (edge2.v1 == tlIdx) ? edge2.v2 : edge2.v1;
                    if (nIdx2 == nIdx) {
                        trIdx = nIdx;
                        break;
                    }
                }
                if (trIdx != -1) break;
            }
        }

        if (trIdx == -1) continue;

        // Found a quad - check if it's a black quad (WHITE at TL and BR)
        bool tlWhite = g_aztecVertices[tlIdx].isWhite;
        bool brWhite = g_aztecVertices[brIdx].isWhite;

        if (tlWhite && brWhite) {
            usedAsBL[blIdx] = true;

            double cx = (g_aztecVertices[blIdx].x + g_aztecVertices[brIdx].x +
                         g_aztecVertices[tlIdx].x + g_aztecVertices[trIdx].x) / 4.0;
            double cy = (g_aztecVertices[blIdx].y + g_aztecVertices[brIdx].y +
                         g_aztecVertices[tlIdx].y + g_aztecVertices[trIdx].y) / 4.0;
            g_blackQuadCenters.push_back({cx, cy});
            // Cache vertex indices for Step 8 reuse
            g_cachedBlackQuads.push_back({blIdx, brIdx, tlIdx, trIdx, cx, cy});
        }
    }
    g_cachedBlackQuadsLevel = newLevel;  // Cache is valid for the new level

    g_aztecReductionStep = 6;  // Back to fold 1: shaded
    rebuildAdjacency();
}

// Step down: advance to next reduction step
static void aztecStepDown() {
    switch (g_aztecReductionStep) {
        case 0: aztecStep1_GaugeTransform(); break;
        case 1: aztecStep2_WhiteGaugeTransform(); break;
        case 2: aztecStep3_Contract(); break;
        case 3: aztecStep4_BlackContraction(); break;
        case 4: aztecStep5_WhiteContraction(); break;
        case 5: aztecStep6_Shading(); break;
        case 6: aztecStep7_MarkDiagonalVertices(); break;
        case 7: aztecStep8_SplitVertices(); break;
        case 8: aztecStep9_DiagonalGauge(); break;
        case 9: aztecStep10_UrbanRenewal(); break;
        case 10: aztecStep11_CombineDoubleEdges(); break;
        case 11: aztecStep12_StartNextIteration(); break;
        default: break;  // Already fully reduced
    }

    // Only compute faces when needed for weight capture:
    // - Steps 1 and 3 only occur at initial level (subsequent levels start at step 6)
    // - Step 11 occurs at every level
    if (g_aztecReductionStep == 1 || g_aztecReductionStep == 3 || g_aztecReductionStep == 11) {
        computeFaces();
        tryCaptureFaceWeights();
    }
}

// Step up: restore previous state
static void aztecStepUp() {
    popAztecState();
}

// =============================================================================
// FACE DETECTION AND FACE WEIGHTS
// =============================================================================

// Structure to represent a face with its weight
struct AztecFace {
    std::vector<int> vertexIndices;  // Vertices around face in order
    std::vector<int> edgeIndices;    // Edges around face in order
    double cx, cy;                   // Centroid
    mp_real weight;                  // Face cross-ratio
    double logWeight;
};

// Global face storage
static std::vector<AztecFace> g_aztecFaces;

// =============================================================================
// STORED FACE WEIGHTS (checkpointed at 2k²+2k+1 face counts)
// =============================================================================

struct StoredFaceWeights {
    int k;                                        // Level index
    mp_real root;                                 // k=0 only: single ROOT weight
    double logRoot = 0;
    mp_real alpha_top, alpha_bottom;              // Extreme weights at (0,max), (0,-max)
    mp_real alpha_left, alpha_right;              // Extreme weights at (-max,0), (max,0)
    std::map<std::pair<int,int>, mp_real> beta;   // Diagonal weights beta(i,j), |i|+|j|=k
    std::map<std::pair<int,int>, mp_real> gamma;  // Inner weights gamma(i,j), |i|+|j|<=k-1
};

static std::vector<StoredFaceWeights> g_storedWeights;
static std::set<int> g_capturedKValues;  // Track which k values we've captured

// Check if n = 2k²+2k+1 for some non-negative integer k, return k or -1
static int checkFaceCountFormula(int n) {
    // 2k²+2k+1 = n => k = (-2 + sqrt(4 + 8(n-1))) / 4 = (-1 + sqrt(2n-1)) / 2
    // For k=0: n=1, k=1: n=5, k=2: n=13, k=3: n=25, k=4: n=41, ...
    for (int k = 0; k <= MAX_N; k++) {
        if (2*k*k + 2*k + 1 == n) return k;
    }
    return -1;
}

// Build face adjacency: two faces are adjacent if they share an edge
static std::vector<std::set<int>> buildFaceAdjacency() {
    int nFaces = (int)g_aztecFaces.size();
    std::vector<std::set<int>> adj(nFaces);

    // Build edge-to-face map
    std::map<int, std::vector<int>> edgeToFaces;
    for (int fi = 0; fi < nFaces; fi++) {
        for (int ei : g_aztecFaces[fi].edgeIndices) {
            edgeToFaces[ei].push_back(fi);
        }
    }

    // Faces sharing an edge are adjacent
    for (const auto& kv : edgeToFaces) {
        const auto& faces = kv.second;
        for (size_t i = 0; i < faces.size(); i++) {
            for (size_t j = i + 1; j < faces.size(); j++) {
                adj[faces[i]].insert(faces[j]);
                adj[faces[j]].insert(faces[i]);
            }
        }
    }
    return adj;
}

// Categorize and store face weights for level k using CONNECTIVITY
static void storeFaceWeightsForK(int k) {
    if (g_capturedKValues.count(k)) return;  // Already captured

    StoredFaceWeights sw;
    sw.k = k;
    sw.root = 0;
    sw.alpha_top = sw.alpha_bottom = sw.alpha_left = sw.alpha_right = 0;

    int nFaces = (int)g_aztecFaces.size();

    if (k == 0) {
        // Special case: just one ROOT face
        if (!g_aztecFaces.empty()) {
            sw.root = g_aztecFaces[0].weight;
            sw.logRoot = g_aztecFaces[0].logWeight;
        }
    } else {
        // Build face adjacency
        auto adj = buildFaceAdjacency();

        // Assign T-graph coordinates using BFS from center
        // First, find the face closest to centroid origin (will be our (0,0))
        int centerFace = 0;
        double minDist = 1e9;
        for (int fi = 0; fi < nFaces; fi++) {
            double d = std::abs(g_aztecFaces[fi].cx) + std::abs(g_aztecFaces[fi].cy);
            if (d < minDist) {
                minDist = d;
                centerFace = fi;
            }
        }

        // BFS to assign (i,j) coordinates based on connectivity
        std::map<int, std::pair<int,int>> faceCoords;  // face index -> (i,j)
        faceCoords[centerFace] = {0, 0};

        std::vector<int> queue;
        queue.push_back(centerFace);
        std::set<int> visited;
        visited.insert(centerFace);

        for (size_t head = 0; head < queue.size(); ++head) {
            int cur = queue[head];
            auto [ci, cj] = faceCoords[cur];

            // For each neighbor, assign coordinates based on relative centroid direction
            for (int nb : adj[cur]) {
                if (visited.count(nb)) continue;
                visited.insert(nb);

                double dx = g_aztecFaces[nb].cx - g_aztecFaces[cur].cx;
                double dy = g_aztecFaces[nb].cy - g_aztecFaces[cur].cy;

                int ni, nj;
                if (std::abs(dx) > std::abs(dy)) {
                    // Horizontal neighbor
                    ni = ci + (dx > 0 ? 1 : -1);
                    nj = cj;
                } else {
                    // Vertical neighbor
                    ni = ci;
                    nj = cj + (dy > 0 ? 1 : -1);
                }

                faceCoords[nb] = {ni, nj};
                queue.push_back(nb);
            }
        }

        // Now categorize faces by their assigned coordinates
        for (const auto& kv : faceCoords) {
            int fi = kv.first;
            int i = kv.second.first;
            int j = kv.second.second;
            mp_real weight = g_aztecFaces[fi].weight;
            int absSum = std::abs(i) + std::abs(j);


            // Alpha faces: |i|+|j|=k and on axis
            if (absSum == k && (i == 0 || j == 0)) {
                if (j > 0 && i == 0) sw.alpha_top = weight;
                else if (j < 0 && i == 0) sw.alpha_bottom = weight;
                else if (i > 0 && j == 0) sw.alpha_right = weight;
                else if (i < 0 && j == 0) sw.alpha_left = weight;
            }
            // Beta faces: |i|+|j|=k, off-axis
            else if (absSum == k && i != 0 && j != 0) {
                sw.beta[{i, j}] = weight;
            }
            // Gamma faces: |i|+|j| <= k-1
            else if (absSum <= k - 1) {
                sw.gamma[{i, j}] = weight;
            }
        }

    }

    resetLevels();
    g_storedWeights.push_back(std::move(sw));
    g_capturedKValues.insert(k);
}

// Clear stored weights (call when n changes)
static void clearStoredWeights() {
    resetLevels();
    g_storedWeights.clear();
    g_capturedKValues.clear();
    g_doubleEdgeRatios.clear();
    g_betaEdgeRatios.clear();
}

// Try to capture face weights if current face count matches formula
static void tryCaptureFaceWeights() {
    int numFaces = (int)g_aztecFaces.size();
    int k = checkFaceCountFormula(numFaces);
    if (k >= 0 && !g_capturedKValues.count(k)) {
        storeFaceWeightsForK(k);
    }
}

// =============================================================================
// T-EMBEDDING COMPUTATION (using stored face weights)
// =============================================================================

// Both maps obey exactly the same affine recurrence. Keep their four real
// components together so each coefficient and each neighbor is read once.
using Point = std::array<double, 4>;  // Re T, Im T, Re O, Im O
enum Tip { Right, Left, Top, Bottom };
enum Side { SW, NW, NE, SE };

struct Coefficients {
    std::array<double, 4> alpha;
    std::vector<std::array<double, 4>> beta;
    std::vector<double> gamma;

    explicit Coefficients(int k) : beta(k), gamma(k * k) {}
};

// The parity classes in |x|+|y| <= k form two squares in (x+y,x-y).
// At step k the (k+1)^2 square gets a new boundary. The k^2 square is
// updated in place using its four neighbors in the other square. All other
// values pass through unchanged, including the four fixed external tips.
class Embedding {
    const int stride;
    std::vector<Point> grid[2];
    Point tips[4];
    double verticalScale = 1;
    double* output;
    const bool allLevels;

    Point& at(int x, int y) {
        const int u = x + y + stride - 1;
        const int v = x - y + stride - 1;
        return grid[u & 1][(u / 2) * stride + v / 2];
    }

    static Point interpolate(const Point& a, const Point& b, double ratio) {
        if (ratio > 1e100) return interpolate(b, a, 1 / ratio);
        Point p;
        for (int c = 0; c < 4; ++c)
            p[c] = (a[c] + ratio * b[c]) / (1 + ratio);
        return p;
    }

    void writeLevel(int k) {
        if (!allLevels && k + 1 != stride) return;
        auto put = [&](const Point& p) {
            output[0] = p[0]; output[1] = p[1] * verticalScale;
            output[2] = p[2]; output[3] = p[3] * verticalScale;
            output += 4;
        };
        for (const auto& tip : tips) put(tip);
        for (int i = -k; i <= k; ++i) {
            const int r = k - std::abs(i);
            for (int j = -r; j <= r; ++j) put(at(i, j));
        }
    }

public:
    Embedding(int maxK, double* out, bool all)
        : stride(maxK + 1), output(out), allLevels(all) {
        for (auto& plane : grid) plane.resize(stride * stride);
    }

    void start(double height) {
        // Both imaginary components are linear in the boundary height.
        // Defer extreme scaling until output to protect the recurrence.
        if (height > 1e100 || height < 1e-100) {
            verticalScale = height;
            height = 1;
        }
        tips[Right] = {1, 0, 1, 0};
        tips[Left] = {-1, 0, 1, 0};
        tips[Top] = {0, height, 0, height};
        tips[Bottom] = {0, -height, 0, height};
        writeLevel(0);
    }

    void advance(int k, const Coefficients* weights) {
        const auto alpha = weights ? weights->alpha : std::array<double, 4>{1, 1, 1, 1};
        at(k, 0) = interpolate(at(k-1, 0), tips[Right], alpha[Right]);
        at(-k, 0) = interpolate(tips[Left], at(1-k, 0), alpha[Left]);
        at(0, k) = interpolate(tips[Top], at(0, k-1), alpha[Top]);
        at(0, -k) = interpolate(tips[Bottom], at(0, 1-k), alpha[Bottom]);

        for (int p = 1; p < k; ++p) {
            const auto beta = weights ? weights->beta[p] : std::array<double, 4>{1, 1, 1, 1};
            auto boundary = [&](int i, int j, Side side) {
                at(i, j) = interpolate(at(i + (i < 0 ? 1 : -1), j),
                                       at(i, j + (j < 0 ? 1 : -1)), beta[side]);
            };
            boundary(p-k, -p, SW);
            boundary(p-k, p, NW);
            boundary(p, k-p, NE);
            boundary(p, p-k, SE);
        }

        const int offset = stride - 1 - k;
        const Point* src = grid[offset & 1].data() + (offset / 2) * (stride + 1);
        Point* dst = grid[1 - (offset & 1)].data() + ((offset + 1) / 2) * (stride + 1);
        for (int a = 0; a < k; ++a, src += stride, dst += stride) {
            for (int b = 0; b < k; ++b) {
                const double gamma = weights ? weights->gamma[a*k + b] : 1.0;
                // Normalize a huge coefficient before multiplying coordinates.
                const double h = gamma > 1e100 ? 1 : gamma;
                const double v = gamma > 1e100 ? 1 / gamma : 1;
                for (int c = 0; c < 4; ++c) {
                    const double horizontal = src[b][c] + src[b + stride + 1][c];
                    const double vertical = src[b + stride][c] + src[b + 1][c];
                    dst[b][c] = (horizontal * h + vertical * v) / (h + v) - dst[b][c];
                }
            }
        }
        writeLevel(k);
    }
};

// An entire fold on the reduced graph needs just k*k black squares,
// four runs of k diagonal edges, and the four outer edges. All weights
// below are logarithms until the ratios are consumed by the recurrence.
struct Square {
    double bottom, right, top, left;
};

static double logSum(double a, double b) {
    const double d = std::abs(a - b);
    return std::max(a, b) + (d > 36 ? 0 : std::log1p(std::exp(-d)));
}

struct Fold {
    int k;
    std::vector<Square> cells;
    std::vector<std::array<double, 4>> diagonal;
    Square outer;

    Square& cell(int a, int b) { return cells[a * k + b]; }

    // The input tiles the original diamond by n*n black faces. Cell (a,b)
    // has center (a+b-n+1,a-b) and sides in counterclockwise order.
    Fold(int n, const double* weights) : k(n), cells(n*n), diagonal(n-2) {
        for (auto& q : cells) {
            auto read = [&]() { return std::log(std::max(*weights++, 1e-10)); };
            q = {read(), read(), read(), read()};
        }

        // Steps 1-2. Propagate the gauge along each side. The shared vertex
        // of consecutive cells gets the same multiplier in both cells.
        const int m = n - 1;
        for (int i = 0; i < n; ++i) {
            auto& nw = cell(m-i, 0);
            const double d = nw.top - nw.left;
            nw.bottom += d;
            nw.left += d;
            if (i < m) {
                cell(m-i-1, 0).top += d;
                cell(m-i-1, 0).right += d;
            }
            auto& se = cell(i, m);
            const double e = se.bottom - se.right;
            se.top += e;
            se.right += e;
            if (i < m) {
                cell(i+1, m).bottom += e;
                cell(i+1, m).left += e;
            }
        }
        for (int i = 0; i < n; ++i) {
            auto& ne = cell(m, i);
            const double d = ne.top - ne.right;
            ne.bottom += d;
            ne.right += d;
            if (i < m) {
                cell(m, i+1).top += d;
                cell(m, i+1).left += d;
            }
            auto& sw = cell(0, m-i);
            const double e = sw.bottom - sw.left;
            sw.top += e;
            sw.left += e;
            if (i < m) {
                cell(0, m-i-1).bottom += e;
                cell(0, m-i-1).right += e;
            }
        }

        // Steps 3-5. Contract the outer ring, combining parallel edges.
        const auto& l = cell(0, 0);
        const auto& r = cell(m, m);
        const auto& t = cell(m, 0);
        const auto& b = cell(0, m);
        outer = {logSum(b.right, b.top), logSum(r.left, r.top),
                 logSum(t.left, t.bottom), logSum(l.right, l.bottom)};
        for (int p = 1; p < m; ++p) {
            diagonal[p-1] = {
                logSum(cell(0, p).top, cell(0, p).right),
                logSum(cell(p, 0).bottom, cell(p, 0).right),
                logSum(cell(m, p).bottom, cell(m, p).left),
                logSum(cell(p, m).top, cell(p, m).left)
            };
        }
        for (int a = 0; a < n-2; ++a)
            for (int b = 0; b < n-2; ++b)
                cells[a*(n-2)+b] = cell(a+1, b+1);
        k -= 2;
        cells.resize(k*k);
    }

    void down(Coefficients* save) {
        // Capture exactly the odd-parity face weights used at level k.
        if (save) {
            for (int i = 0; i < k*k; ++i) {
                const auto& q = cells[i];
                save->gamma[i] = weightRatio((q.top - q.right) + (q.bottom - q.left));
            }
        }

        // Steps 6-9. Splitting creates unit edges in the interior. Only
        // boundary vertices need a gauge before urban renewal.
        const int m = k - 1;
        for (int p = 0; p < k; ++p) {
            auto gauge = [](double& a, double& b, double d) {
                if (std::abs(d) > 1e-10) { a -= d; b -= d; }
            };
            const auto& d = diagonal[p];
            gauge(cell(p, 0).left, cell(p, 0).top, d[NW]);
            gauge(cell(0, p).left, cell(0, p).bottom, d[SW]);
            gauge(cell(m, p).right, cell(m, p).top, d[NE]);
            gauge(cell(p, m).right, cell(p, m).bottom, d[SE]);
        }

        // Step 10. Each renewed edge is its opposite divided by the
        // sum of the horizontal and vertical products.
        for (auto& q : cells) {
            const double d = logSum(q.top + q.bottom, q.left + q.right);
            q = {q.top - d, q.left - d, q.bottom - d, q.right - d};
        }

        // Step 11. The outer edges persist, while adjacent cells supply
        // the two edges of each new diagonal. Preserve the ratio orientation
        // of the interactive graph (the right axis uses the opposite order).
        auto merge = [](double& edge, double add, double* ratio, bool reverse = false) {
            if (ratio) *ratio = weightRatio(reverse ? add - edge : edge - add);
            edge = logSum(edge, add);
        };
        merge(outer.right, cell(m, m).right, save ? &save->alpha[Right] : nullptr, true);
        merge(outer.left, cell(0, 0).left, save ? &save->alpha[Left] : nullptr);
        merge(outer.top, cell(m, 0).top, save ? &save->alpha[Top] : nullptr);
        merge(outer.bottom, cell(0, m).bottom, save ? &save->alpha[Bottom] : nullptr);
        for (int p = 1; p < k; ++p) {
            auto pair = [&](Side side, double black, double white) {
                if (save) save->beta[p][side] = weightRatio(black - white);
                diagonal[p-1][side] = logSum(black, white);
            };
            pair(SW, cell(0, p).left, cell(0, p-1).bottom);
            pair(NW, cell(p, 0).left, cell(p-1, 0).top);
            pair(NE, cell(m, p-1).right, cell(m, p).top);
            pair(SE, cell(p-1, m).right, cell(p, m).bottom);
        }

        // Step 12. The new squares are the gaps between four old ones.
        // Row-major compaction never overwrites a cell still needed.
        for (int a = 0; a < m; ++a) {
            for (int b = 0; b < m; ++b) {
                cells[a*m+b] = {cell(a, b+1).top, cell(a+1, b+1).left,
                                cell(a+1, b).bottom, cell(a, b).right};
            }
        }
        k = m;
        cells.resize(k*k);
        diagonal.resize(k);
    }
};

// All coefficients at n=1500 would take ~9 GB. Keep a checkpoint and
// replay a range when it exceeds the working budget. Split by the number
// of cells, since the upper half of the levels accounts for 7/8 of the
// work. Fill the lower blocks first to minimize replay near a cutoff.
static void unfold(Fold& fold, int stop, Embedding& embedding) {
    const int high = fold.k;
    constexpr int64_t budget = 12 * 1024 * 1024; // 96 MiB of gamma coefficients
    auto squares = [](int64_t k) { return k * (k+1) * (2*k+1) / 6; };
    const int64_t work = squares(high) - squares(stop);
    if (high - stop > 1 && work > budget) {
        const int64_t blocks = (work + budget - 1) / budget;
        const int64_t target = squares(stop) + ((blocks + 1) / 2) * budget;
        int mid = stop + 1, end = high;
        while (end - mid > 1) {
            const int probe = (end + mid) / 2;
            if (squares(probe) <= target) mid = probe;
            else end = probe;
        }
        {
            Fold lower = fold;
            while (lower.k > mid) lower.down(nullptr);
            unfold(lower, stop, embedding);
        }
        unfold(fold, mid, embedding);
        return;
    }
    std::vector<Coefficients> levels;
    levels.reserve(high - stop);
    while (fold.k > stop) {
        levels.emplace_back(fold.k);
        fold.down(&levels.back());
    }
    if (stop == 0) {
        const auto& q = fold.outer;
        embedding.start(std::exp(0.5 * ((q.top - q.right) + (q.bottom - q.left))));
    }
    for (int k = stop + 1; k <= high; ++k)
        embedding.advance(k, &levels[high-k]);
}

// Packed output: R,L,T,B tips followed by the diamond in (i,j) order.
// The optional all-levels mode is for GIFs (the page limits these to n<=100).
static int levelSize(int k) { return 2*k*(k+1) + 5; }

extern "C" EMSCRIPTEN_KEEPALIVE
int computeEmbeddingGrid(int n, const double* weights, double* out, int allLevels) {
    if (!out || n < 1 || n > MAX_N || (allLevels && n > 100)) return 0;
    if (n < 3) {
        double height = 1;
        if (weights) {
            // The only checkpoint is the central face. Its orientation
            // switches between the order-one and order-two diamonds.
            auto w = [&](int index) { return std::log(std::max(weights[index], 1e-10)); };
            const double logRoot = n == 1 ? w(0)+w(2)-w(1)-w(3) : w(1)+w(15)-w(6)-w(8);
            height = std::exp(-0.5 * logRoot);
        }
        Embedding(0, out, allLevels).start(height);
        return 1;
    }
    Embedding embedding(n-2, out, allLevels);
    if (weights) {
        Fold fold(n, weights);
        unfold(fold, 0, embedding);
    } else {
        embedding.start(1);
        for (int k = 1; k <= n-2; ++k) embedding.advance(k, nullptr);
    }
    return 1;
}

// The stepwise graph also uses the shared recurrence, but takes its
// coefficients from the actual faces and edge pairs shown in the UI.
static std::vector<double> g_levels;
static int g_lastK = -1;
static constexpr int KEEP_ALL_TEMB_LEVELS_MAX_K = 100;

static void resetLevels() {
    g_levels.clear();
    g_lastK = -1;
}

static int levelOffset(int k) {
    return 4 * (2*k*(k-1)*(k+1)/3 + 5*k);
}

static const double* graphLevel(int target) {
    if (target < 0 || target > MAX_N) return nullptr;
    const bool all = target <= KEEP_ALL_TEMB_LEVELS_MAX_K;
    const int offset = all ? levelOffset(target) : 0;
    if (target == g_lastK || (g_lastK <= KEEP_ALL_TEMB_LEVELS_MAX_K && target < g_lastK))
        return g_levels.data() + offset;

    g_levels.resize(offset + 4 * levelSize(target));
    Embedding embedding(target, g_levels.data(), all);
    std::vector<const StoredFaceWeights*> faces(target+1);
    std::vector<const DoubleEdgeRatios*> axes(target+1);
    std::vector<const BetaEdgeRatios*> sides(target+1);
    for (const auto& sw : g_storedWeights) if (sw.k <= target) faces[sw.k] = &sw;
    for (const auto& r : g_doubleEdgeRatios) if (r.k >= 0 && r.k <= target) axes[r.k] = &r;
    for (const auto& r : g_betaEdgeRatios) if (r.k >= 0 && r.k <= target) sides[r.k] = &r;
    embedding.start(faces[0] ? std::exp(-0.5 * faces[0]->logRoot) : 1);
    for (int k = 1; k <= target; ++k) {
        if (!faces[k] && !axes[k] && !sides[k]) {
            embedding.advance(k, nullptr);
            continue;
        }
        Coefficients w(k);
        const auto* r = axes[k];
        w.alpha = r ? std::array<double, 4>{r->ratio_right, r->ratio_left, r->ratio_top, r->ratio_bottom}
                    : std::array<double, 4>{1, 1, 1, 1};
        auto beta = [&](int i, int j) {
            if (sides[k]) {
                const auto& values = sides[k]->ratios;
                auto it = values.find({i, j});
                if (it != values.end()) return it->second;
            }
            if (faces[k]) {
                const auto& values = faces[k]->beta;
                auto it = values.find({i, j});
                if (it != values.end() && it->second > 0) return it->second;
            }
            return 1.;
        };
        for (int p = 1; p < k; ++p)
            w.beta[p] = {beta(p-k,-p), beta(p-k,p), beta(p,k-p), beta(p,p-k)};
        std::fill(w.gamma.begin(), w.gamma.end(), 1.);
        if (faces[k]) {
            for (const auto& [pos, value] : faces[k]->gamma) {
                const auto [x,y] = pos;
                const int u = x+y+k-1, v = x-y+k-1;
                if (!(u & 1) && value > 0) w.gamma[(u/2)*k + v/2] = value;
            }
        }
        embedding.advance(k, &w);
    }
    g_lastK = target;
    return g_levels.data() + offset;
}

extern "C" EMSCRIPTEN_KEEPALIVE
const double* getGraphLevelData(int k) {
    return graphLevel(k);
}

static std::string levelJSON(int k, bool origami) {
    const double* data = graphLevel(k);
    std::ostringstream oss;
    oss << std::setprecision(15) << "{\"k\":" << k << ",\"vertices\":[";
    if (data) {
        bool first = true;
        auto emit = [&](int i, int j, int index) {
            const double* p = data + 4*index + (origami ? 2 : 0);
            if (!first) oss << ',';
            first = false;
            oss << "{\"i\":" << i << ",\"j\":" << j
                << ",\"re\":" << p[0] << ",\"im\":" << p[1] << '}';
        };
        // Preserve the original JSON ordering, including T_0.
        if (k == 0) {
            emit(0, 0, 4);
            emit(1, 0, Right);
            emit(-1, 0, Left);
            emit(0, 1, Top);
            emit(0, -1, Bottom);
        } else {
            emit(-k-1, 0, Left);
            int index = 4;
            for (int i = -k; i <= k; ++i) {
                const int r = k - std::abs(i);
                if (i == 0) emit(0, -k-1, Bottom);
                for (int j = -r; j <= r; ++j) emit(i, j, index++);
                if (i == 0) emit(0, k+1, Top);
            }
            emit(k+1, 0, Right);
        }
    }
    oss << "]}";
    return oss.str();
}

static void computeFaces() {
    g_aztecFaces.clear();
    if (g_aztecVertices.empty() || g_aztecEdges.empty()) return;

    int nV = (int)g_aztecVertices.size();
    int nE = (int)g_aztecEdges.size();

    // Build adjacency: adj[v] = list of (angle, neighbor_vertex, edge_index)
    std::vector<std::vector<std::tuple<double, int, int>>> adj(nV);
    for (int ei = 0; ei < nE; ei++) {
        int u = g_aztecEdges[ei].v1;
        int v = g_aztecEdges[ei].v2;
        double dx_uv = g_aztecVertices[v].x - g_aztecVertices[u].x;
        double dy_uv = g_aztecVertices[v].y - g_aztecVertices[u].y;
        double dx_vu = -dx_uv, dy_vu = -dy_uv;
        adj[u].push_back({std::atan2(dy_uv, dx_uv), v, ei});
        adj[v].push_back({std::atan2(dy_vu, dx_vu), u, ei});
    }
    for (int v = 0; v < nV; v++) {
        std::sort(adj[v].begin(), adj[v].end());
    }

    // Two directed half-edges per edge. In a parallel pair the original
    // endpoint walk visits the pair once, reports its first edge index and
    // uses the last weight. Keep that convention for the intermediate display.
    std::vector<int> next(2 * nE), first(nE), last(nE);
    for (int v = 0; v < nV; ++v) {
        const auto& ring = adj[v];
        const int degree = (int)ring.size();
        for (int i = 0; i < degree; ) {
            const int u = std::get<1>(ring[i]);
            int end = i + 1;
            while (end < degree && std::get<1>(ring[end]) == u) ++end;
            const int outgoing = std::get<2>(ring[end % degree]);
            for (int j = i; j < end; ++j) {
                const int edge = std::get<2>(ring[j]);
                first[edge] = std::get<2>(ring[i]);
                last[edge] = std::get<2>(ring[end - 1]);
                next[2 * edge + (g_aztecEdges[edge].v1 == v)] =
                    2 * outgoing + (g_aztecEdges[outgoing].v1 != v);
            }
            i = end;
        }
    }

    std::vector<uint8_t> visited(2 * nE);
    for (int ei = 0; ei < nE; ++ei) {
        if (first[ei] != ei) continue;
        for (int dir = 0; dir < 2; ++dir) {
            int half = 2 * ei + dir;
            if (visited[half]) continue;
            std::vector<int> faceV, faceE;
            do {
                visited[half] = 1;
                const int edge = half / 2;
                const auto& e = g_aztecEdges[edge];
                faceV.push_back((half & 1) ? e.v2 : e.v1);
                faceE.push_back(edge);
                half = next[half];
            } while (!visited[half]);

            if (faceV.size() >= 3 && faceE.size() >= 3) {
                // Compute signed area to determine orientation
                double signedArea = 0;
                int nv = (int)faceV.size();
                for (int i = 0; i < nv; i++) {
                    int j = (i + 1) % nv;
                    double xi = g_aztecVertices[faceV[i]].x;
                    double yi = g_aztecVertices[faceV[i]].y;
                    double xj = g_aztecVertices[faceV[j]].x;
                    double yj = g_aztecVertices[faceV[j]].y;
                    signedArea += (xi * yj - xj * yi);
                }
                signedArea *= 0.5;

                // Keep only CW faces (negative area) - these are inner faces
                // Skip CCW faces (positive area) - outer boundary or duplicates
                if (signedArea > 0) continue;

                // Compute centroid
                double cx = 0, cy = 0;
                for (int vi : faceV) {
                    cx += g_aztecVertices[vi].x;
                    cy += g_aztecVertices[vi].y;
                }
                cx /= faceV.size();
                cy /= faceV.size();

                // Compute face weight (cross-ratio) in LOG SPACE
                // weight = product of (wt1/wt2) = exp(sum of (logWt1 - logWt2))
                mp_real logWeight = 0;  // log(1) = 0
                int n = (int)faceV.size();

                if (n >= 4 && n % 2 == 0) {
                    // Find first white vertex
                    int startIdx = 0;
                    for (int i = 0; i < n; i++) {
                        if (g_aztecVertices[faceV[i]].isWhite) { startIdx = i; break; }
                    }
                    for (int s = 0; s < n; s += 2) {
                        const int e1 = faceE[(startIdx + s) % n];
                        const int e2 = faceE[(startIdx + s + 1) % n];
                        logWeight += g_aztecEdges[last[e1]].logWeight - g_aztecEdges[last[e2]].logWeight;
                    }
                }
                // Convert back to actual weight for storage
                mp_real weight = weightRatio(logWeight);

                g_aztecFaces.push_back({std::move(faceV), std::move(faceE), cx, cy, weight, logWeight});
            }
        }
    }
}

// Generate JSON string for faces
static std::string getFacesJSON() {
    computeFaces();
    tryCaptureFaceWeights();  // Capture if face count matches 2k²+2k+1

    std::ostringstream oss;
    oss << std::setprecision(15);
    oss << "[";

    for (size_t i = 0; i < g_aztecFaces.size(); i++) {
        if (i > 0) oss << ",";
        const AztecFace& f = g_aztecFaces[i];

        // Determine face type based on first vertex color
        bool isTypeA = !g_aztecFaces.empty() &&
                       f.vertexIndices.size() > 0 &&
                       g_aztecVertices[f.vertexIndices[0]].isWhite;

        // Compute spatial indices from centroid (round to nearest integer)
        int fi = (int)std::round(f.cx);
        int fj = (int)std::round(f.cy);

        oss << "{\"idx\":" << i
            << ",\"step\":" << g_aztecReductionStep
            << ",\"n\":" << g_aztecLevel
            << ",\"fi\":" << fi
            << ",\"fj\":" << fj
            << ",\"cx\":" << f.cx
            << ",\"cy\":" << f.cy
            << ",\"weight\":" << f.weight
            << ",\"numVertices\":" << f.vertexIndices.size()
            << ",\"isTypeA\":" << (isTypeA ? "true" : "false")
            << ",\"vertices\":[";


        for (size_t j = 0; j < f.vertexIndices.size(); j++) {
            if (j > 0) oss << ",";
            oss << f.vertexIndices[j];
        }
        oss << "]}";
    }

    oss << "]";
    return oss.str();
}

// Generate JSON for stored face weights
static std::string getStoredWeightsJSON() {
    std::ostringstream oss;
    oss << std::setprecision(15);
    oss << "{";
    oss << "\"capturedLevels\":[";

    bool first = true;
    for (const auto& sw : g_storedWeights) {
        if (!first) oss << ",";
        first = false;

        oss << "{\"k\":" << sw.k;

        if (sw.k == 0) {
            oss << ",\"root\":" << sw.root;
        } else {
            oss << ",\"alpha_top\":" << sw.alpha_top;
            oss << ",\"alpha_bottom\":" << sw.alpha_bottom;
            oss << ",\"alpha_left\":" << sw.alpha_left;
            oss << ",\"alpha_right\":" << sw.alpha_right;

            // Beta weights
            oss << ",\"beta\":[";
            bool firstBeta = true;
            for (const auto& kv : sw.beta) {
                if (!firstBeta) oss << ",";
                firstBeta = false;
                oss << "{\"i\":" << kv.first.first
                    << ",\"j\":" << kv.first.second
                    << ",\"weight\":" << kv.second << "}";
            }
            oss << "]";

            // Gamma weights
            oss << ",\"gamma\":[";
            bool firstGamma = true;
            for (const auto& kv : sw.gamma) {
                if (!firstGamma) oss << ",";
                firstGamma = false;
                oss << "{\"i\":" << kv.first.first
                    << ",\"j\":" << kv.first.second
                    << ",\"weight\":" << kv.second << "}";
            }
            oss << "]";
        }

        oss << "}";
    }

    oss << "]";

    // Add double edge ratios with numerator/denominator
    oss << ",\"doubleEdgeRatios\":[";
    first = true;
    for (const auto& der : g_doubleEdgeRatios) {
        if (!first) oss << ",";
        first = false;
        oss << "{\"k\":" << der.k;
        oss << ",\"top\":{\"num\":" << der.num_top << ",\"den\":" << der.den_top << ",\"ratio\":" << der.ratio_top << "}";
        oss << ",\"bottom\":{\"num\":" << der.num_bottom << ",\"den\":" << der.den_bottom << ",\"ratio\":" << der.ratio_bottom << "}";
        oss << ",\"left\":{\"num\":" << der.num_left << ",\"den\":" << der.den_left << ",\"ratio\":" << der.ratio_left << "}";
        oss << ",\"right\":{\"num\":" << der.num_right << ",\"den\":" << der.den_right << ",\"ratio\":" << der.ratio_right << "}";
        oss << "}";
    }
    oss << "]";

    // Add beta edge ratios with numerator/denominator
    oss << ",\"betaEdgeRatios\":[";
    first = true;
    for (const auto& ber : g_betaEdgeRatios) {
        if (!first) oss << ",";
        first = false;
        oss << "{\"k\":" << ber.k << ",\"ratios\":[";
        bool firstRatio = true;
        for (const auto& [pos, ratio] : ber.ratios) {
            if (!firstRatio) oss << ",";
            firstRatio = false;
            auto numIt = ber.numerators.find(pos);
            auto denIt = ber.denominators.find(pos);
            mp_real num = (numIt != ber.numerators.end()) ? numIt->second : mp_real(1);
            mp_real den = (denIt != ber.denominators.end()) ? denIt->second : mp_real(1);
            oss << "{\"i\":" << pos.first << ",\"j\":" << pos.second
                << ",\"num\":" << num << ",\"den\":" << den << ",\"ratio\":" << ratio << "}";
        }
        oss << "]}";
    }
    oss << "]";

    oss << "}";
    return oss.str();
}

// Generate JSON for Aztec graph
static std::string getAztecGraphJSONInternal() {
    std::ostringstream oss;
    oss << std::setprecision(15);
    oss << "{";
    oss << "\"level\":" << g_aztecLevel;
    oss << ",\"reductionStep\":" << g_aztecReductionStep;

    // Build vertex index remapping (old index -> new compact index)
    std::vector<int> vertexRemap(g_aztecVertices.size(), -1);
    int newVertexIdx = 0;
    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        if (g_aztecVertices[i].active) {
            vertexRemap[i] = newVertexIdx++;
        }
    }

    // Output only active vertices
    oss << ",\"vertices\":[";
    bool firstVertex = true;
    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        if (!g_aztecVertices[i].active) continue;
        if (!firstVertex) oss << ",";
        firstVertex = false;
        oss << "{\"x\":" << g_aztecVertices[i].x
            << ",\"y\":" << g_aztecVertices[i].y
            << ",\"isWhite\":" << (g_aztecVertices[i].isWhite ? "true" : "false")
            << ",\"inVgauge\":" << (g_aztecVertices[i].inVgauge ? "true" : "false")
            << ",\"toContract\":" << (g_aztecVertices[i].toContract ? "true" : "false")
            << "}";
    }
    oss << "]";

    // Output only active edges with remapped vertex indices
    oss << ",\"edges\":[";
    bool firstEdge = true;
    for (size_t i = 0; i < g_aztecEdges.size(); i++) {
        if (!g_aztecEdges[i].active) continue;
        int v1 = g_aztecEdges[i].v1;
        int v2 = g_aztecEdges[i].v2;
        // Skip edges with inactive endpoints
        if (v1 < 0 || v1 >= (int)vertexRemap.size() || vertexRemap[v1] < 0) continue;
        if (v2 < 0 || v2 >= (int)vertexRemap.size() || vertexRemap[v2] < 0) continue;
        if (!firstEdge) oss << ",";
        firstEdge = false;
        oss << "{\"v1\":" << vertexRemap[v1]
            << ",\"v2\":" << vertexRemap[v2]
            << ",\"weight\":" << g_aztecEdges[i].weight()  // Convert from log space
            << ",\"isHorizontal\":" << (g_aztecEdges[i].isHorizontal ? "true" : "false")
            << ",\"gaugeTransformed\":" << (g_aztecEdges[i].gaugeTransformed ? "true" : "false")
            << "}";
    }
    oss << "]";

    // Output black quad centers (for shading)
    oss << ",\"blackQuadCenters\":[";
    for (size_t i = 0; i < g_blackQuadCenters.size(); i++) {
        if (i > 0) oss << ",";
        oss << "{\"x\":" << g_blackQuadCenters[i].first
            << ",\"y\":" << g_blackQuadCenters[i].second << "}";
    }
    oss << "]";

    oss << "}";
    return oss.str();
}

// =============================================================================
// EXPORTED FUNCTIONS
// =============================================================================

extern "C" {

EMSCRIPTEN_KEEPALIVE
void clearTembLevels() {
    resetLevels();
}

EMSCRIPTEN_KEEPALIVE
void setN(int n) {
    if (n < 1) n = 1;
    if (n > MAX_N) n = MAX_N;
    g_n = n;
}

EMSCRIPTEN_KEEPALIVE
void initCoefficients() {
    // No-op: Coefficients captured dynamically during Aztec reduction
}

EMSCRIPTEN_KEEPALIVE
void computeTembedding() {
    resetLevels();
    int maxK = 0;
    for (const auto& sw : g_storedWeights) maxK = std::max(maxK, sw.k);
    graphLevel(maxK);
}

EMSCRIPTEN_KEEPALIVE
void freeString(char* str) {
    std::free(str);
}

EMSCRIPTEN_KEEPALIVE
void clearStoredWeightsExport() {
    clearStoredWeights();
}

// -----------------------------------------------------------------------------
// AZTEC GRAPH EXPORTED FUNCTIONS
// -----------------------------------------------------------------------------

EMSCRIPTEN_KEEPALIVE
void setAztecGraphLevel(int k) {
    if (k < 1) k = 1;
    if (k > MAX_N) k = MAX_N;
    g_aztecLevel = k;
}

EMSCRIPTEN_KEEPALIVE
void generateAztecGraph(int k) {
    if (k < 1) k = 1;
    if (k > MAX_N) k = MAX_N;
    g_totalComputeTimeMs = 0.0;  // Reset timer on new graph
    generateAztecGraphInternal(k);
}

EMSCRIPTEN_KEEPALIVE
char* getAztecGraphJSON() {
    std::string result = getAztecGraphJSONInternal();
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

// Get reduced graph after first 5 steps (before Fold 1)
// Runs steps 0-5 if not already done, then exports the graph state
// Returns JSON with vertices, edges (with weights), and level info
EMSCRIPTEN_KEEPALIVE
char* getFirstReductionJSON() {
    // Run reduction steps 0-5 if needed
    while (g_aztecReductionStep < 5) {
        switch (g_aztecReductionStep) {
            case 0: aztecStep1_GaugeTransform(); break;
            case 1: aztecStep2_WhiteGaugeTransform(); break;
            case 2: aztecStep3_Contract(); break;
            case 3: aztecStep4_BlackContraction(); break;
            case 4: aztecStep5_WhiteContraction(); break;
        }
    }

    // Build JSON output
    std::ostringstream oss;
    oss << std::setprecision(15);
    oss << "{";
    oss << "\"level\":" << g_aztecLevel;
    oss << ",\"reductionStep\":" << g_aztecReductionStep;

    // Build vertex index remapping (old index -> new compact index)
    std::vector<int> vertexRemap(g_aztecVertices.size(), -1);
    int newVertexIdx = 0;
    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        if (g_aztecVertices[i].active) {
            vertexRemap[i] = newVertexIdx++;
        }
    }

    // Output only active vertices with their coordinates
    oss << ",\"vertices\":[";
    bool firstVertex = true;
    for (size_t i = 0; i < g_aztecVertices.size(); i++) {
        if (!g_aztecVertices[i].active) continue;
        if (!firstVertex) oss << ",";
        firstVertex = false;
        oss << "{\"x\":" << g_aztecVertices[i].x
            << ",\"y\":" << g_aztecVertices[i].y
            << ",\"isWhite\":" << (g_aztecVertices[i].isWhite ? "true" : "false")
            << "}";
    }
    oss << "]";

    // Output edges with weights (converted from log space)
    oss << ",\"edges\":[";
    bool firstEdge = true;
    for (size_t i = 0; i < g_aztecEdges.size(); i++) {
        if (!g_aztecEdges[i].active) continue;
        int v1 = g_aztecEdges[i].v1;
        int v2 = g_aztecEdges[i].v2;
        if (v1 < 0 || v1 >= (int)vertexRemap.size() || vertexRemap[v1] < 0) continue;
        if (v2 < 0 || v2 >= (int)vertexRemap.size() || vertexRemap[v2] < 0) continue;
        if (!firstEdge) oss << ",";
        firstEdge = false;

        // Get vertex coordinates for edge endpoints
        double x1 = g_aztecVertices[g_aztecEdges[i].v1].x;
        double y1 = g_aztecVertices[g_aztecEdges[i].v1].y;
        double x2 = g_aztecVertices[g_aztecEdges[i].v2].x;
        double y2 = g_aztecVertices[g_aztecEdges[i].v2].y;

        oss << "{\"v1\":" << vertexRemap[v1]
            << ",\"v2\":" << vertexRemap[v2]
            << ",\"weight\":" << g_aztecEdges[i].weight()
            << ",\"x1\":" << x1 << ",\"y1\":" << y1
            << ",\"x2\":" << x2 << ",\"y2\":" << y2
            << ",\"isHorizontal\":" << (g_aztecEdges[i].isHorizontal ? "true" : "false")
            << "}";
    }
    oss << "]";

    oss << "}";

    std::string result = oss.str();
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

// Apply external weights from JS Master Weight Buffer
// Buffer is (4*N) x (4*N) array in row-major order, indexed as buffer[i * dim + j]
// Maps edge midpoint (x, y) to matrix index: i = floor(2*(y + N)), j = floor(2*(x + N))
// Using 2x multiplier preserves half-integer distinctions (horizontal vs vertical edges)
EMSCRIPTEN_KEEPALIVE
void applyExternalWeights(double* weightBuffer, int bufferSize) {
    if (g_aztecEdges.empty() || weightBuffer == nullptr) return;

    int N = g_aztecLevel;
    int dim = 4 * N;  // 4N x 4N matrix to preserve half-integer distinctions

    // Validate buffer size
    if (bufferSize < dim * dim) return;

    const double MIN_WEIGHT = 1e-10;  // Ensure strictly positive

    for (size_t edgeIdx = 0; edgeIdx < g_aztecEdges.size(); edgeIdx++) {
        AztecEdge& edge = g_aztecEdges[edgeIdx];
        if (!edge.active) continue;

        // Get edge midpoint from vertex coordinates
        double x1 = g_aztecVertices[edge.v1].x;
        double y1 = g_aztecVertices[edge.v1].y;
        double x2 = g_aztecVertices[edge.v2].x;
        double y2 = g_aztecVertices[edge.v2].y;
        double midX = (x1 + x2) / 2.0;
        double midY = (y1 + y2) / 2.0;

        // Map to matrix indices using 2x multiplier
        // This preserves half-integer vs integer distinction:
        //   midY = 5.5 -> floor(2*11.5) = 23
        //   midY = 5.0 -> floor(2*11.0) = 22
        int i = static_cast<int>(std::floor(2.0 * (midY + N)));
        int j = static_cast<int>(std::floor(2.0 * (midX + N)));

        // Clamp to valid range
        if (i < 0) i = 0;
        if (i >= dim) i = dim - 1;
        if (j < 0) j = 0;
        if (j >= dim) j = dim - 1;

        int idx = i * dim + j;
        double w = weightBuffer[idx];

        // Ensure weight is strictly positive
        if (w < MIN_WEIGHT) w = MIN_WEIGHT;

        edge.setWeight(mp_real(w));
    }
}

// Reset graph to step 0 while preserving current edge weights
// This clears all history, cached coefficients, and T-embedding caches but keeps the weights
EMSCRIPTEN_KEEPALIVE
void resetAztecGraphPreservingWeights() {
    // Unwind history to return to Step 0 before capturing weights
    while (!g_aztecHistory.empty()) {
        popAztecState();
    }

    if (g_aztecEdges.empty()) return;

    // Clear T-embedding caches
    resetLevels();

    // Save current weights keyed by vertex coordinate pairs
    // Key: "x1,y1,x2,y2" where coordinates are sorted
    std::map<std::string, mp_real> savedWeights;
    for (const auto& e : g_aztecEdges) {
        double x1 = g_aztecVertices[e.v1].x;
        double y1 = g_aztecVertices[e.v1].y;
        double x2 = g_aztecVertices[e.v2].x;
        double y2 = g_aztecVertices[e.v2].y;
        // Sort coordinates for consistent key
        std::ostringstream oss;
        if (x1 < x2 || (x1 == x2 && y1 < y2)) {
            oss << x1 << "," << y1 << "," << x2 << "," << y2;
        } else {
            oss << x2 << "," << y2 << "," << x1 << "," << y1;
        }
        savedWeights[oss.str()] = e.logWeight;  // Save log weight directly
    }

    // Regenerate graph (clears history and cached data including g_storedWeights)
    int n = g_aztecLevel;
    generateAztecGraphInternal(n);

    // Restore weights
    for (auto& e : g_aztecEdges) {
        double x1 = g_aztecVertices[e.v1].x;
        double y1 = g_aztecVertices[e.v1].y;
        double x2 = g_aztecVertices[e.v2].x;
        double y2 = g_aztecVertices[e.v2].y;
        std::ostringstream oss;
        if (x1 < x2 || (x1 == x2 && y1 < y2)) {
            oss << x1 << "," << y1 << "," << x2 << "," << y2;
        } else {
            oss << x2 << "," << y2 << "," << x1 << "," << y1;
        }
        auto it = savedWeights.find(oss.str());
        if (it != savedWeights.end()) {
            e.logWeight = it->second;  // Restore log weight directly
        }
    }
}

EMSCRIPTEN_KEEPALIVE
void aztecGraphStepDown() {
    double t0 = emscripten_get_now();
    aztecStepDown();
    g_totalComputeTimeMs += emscripten_get_now() - t0;
}

EMSCRIPTEN_KEEPALIVE
void aztecGraphStepUp() {
    aztecStepUp();
}

EMSCRIPTEN_KEEPALIVE
int getAztecReductionStep() {
    return g_aztecReductionStep;
}

EMSCRIPTEN_KEEPALIVE
int getAztecLevel() {
    return g_aztecLevel;
}

EMSCRIPTEN_KEEPALIVE
int canAztecStepUp() {
    return g_aztecHistory.empty() ? 0 : 1;
}

EMSCRIPTEN_KEEPALIVE
int canAztecStepDown() {
    // Stop at A'_2 (fold 1: shaded) - step 6 with level 2
    if (g_aztecReductionStep == 6 && g_aztecLevel == 2) return 0;
    // Allow stepping if not at final state (step 11 with level 1)
    if (g_aztecReductionStep < 11) return 1;
    if (g_aztecReductionStep == 11 && g_aztecLevel > 1) return 1;
    return 0;
}

EMSCRIPTEN_KEEPALIVE
double getComputeTimeMs() {
    return g_totalComputeTimeMs;
}

EMSCRIPTEN_KEEPALIVE
char* getAztecFacesJSON() {
    std::string result = getFacesJSON();
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

EMSCRIPTEN_KEEPALIVE
char* getStoredFaceWeightsJSON() {
    std::string result = getStoredWeightsJSON();
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

EMSCRIPTEN_KEEPALIVE
char* getBetaRatiosJSON() {
    std::ostringstream oss;
    oss << "[";
    bool first = true;
    for (const auto& ber : g_betaEdgeRatios) {
        if (!first) oss << ",";
        first = false;
        oss << "{\"k\":" << ber.k << ",\"ratios\":[";
        bool firstRatio = true;
        for (const auto& [pos, ratio] : ber.ratios) {
            if (!firstRatio) oss << ",";
            firstRatio = false;
            oss << "{\"i\":" << pos.first << ",\"j\":" << pos.second
                << ",\"ratio\":" << std::setprecision(15) << ratio << "}";
        }
        oss << "]}";
    }
    oss << "]";
    std::string result = oss.str();
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

EMSCRIPTEN_KEEPALIVE
char* getTembeddingLevelJSON(int k) {
    std::string result = levelJSON(k, false);
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

EMSCRIPTEN_KEEPALIVE
char* getOrigamiLevelJSON(int k) {
    std::string result = levelJSON(k, true);
    char* out = (char*)std::malloc(result.size() + 1);
    std::strcpy(out, result.c_str());
    return out;
}

} // extern "C"
