#pragma once

#include <array>
#include <vector>

// Hopcroft-Karp for the honeycomb and square grids. Each black vertex has
// up to Degree neighbors, with -1 for missing neighbors.
// Keep both halves of a partial matching for the Make Tileable operation.
struct TriangleMatching {
    std::vector<int> whiteForBlack, blackForWhite;

    template <std::size_t Degree>
    int solve(const std::vector<std::array<int, Degree>>& neighbors, int numWhite) {
        const int numBlack = neighbors.size();
        whiteForBlack.assign(numBlack, -1);
        blackForWhite.assign(numWhite, -1);
        std::vector<int> level(numBlack), queue(numBlack);
        int matched = 0;

        // This is the first (length-one) phase. Visit triangles and neighbors
        // in the same order as the source and adjacency lists in Dinic's flow.
        for (int b = 0; b < numBlack; ++b) {
            for (int w : neighbors[b]) {
                if (w < 0 || blackForWhite[w] >= 0) continue;
                whiteForBlack[b] = w;
                blackForWhite[w] = b;
                ++matched;
                break;
            }
        }

        while (matched < numBlack && matched < numWhite) {
            // BFS through alternating paths. Contract each matched white-black
            // pair into one step and stop at the first reachable free whites.
            int tail = 0;
            for (int b = 0; b < numBlack; ++b) {
                level[b] = whiteForBlack[b] < 0 ? 0 : -1;
                if (level[b] == 0) queue[tail++] = b;
            }
            const int roots = tail;
            int lastLevel = -1;
            for (int head = 0; head < tail && lastLevel < 0; ++head) {
                const int b = queue[head];
                for (int w : neighbors[b]) {
                    if (w < 0) continue;
                    const int other = blackForWhite[w];
                    if (other < 0) {
                        lastLevel = level[b];
                        break;
                    }
                    if (level[other] < 0) {
                        level[other] = level[b] + 1;
                        queue[tail++] = other;
                    }
                }
            }
            if (lastLevel < 0) break;

            // Find disjoint shortest paths. A visited black triangle is
            // either on a chosen path or exhausted for this phase.
            auto augment = [&](auto&& self, int b) -> bool {
                const int depth = level[b];
                level[b] = -1;
                for (int w : neighbors[b]) {
                    if (w < 0) continue;
                    const int other = blackForWhite[w];
                    if (other < 0) {
                        if (depth != lastLevel) continue;
                    } else {
                        if (depth >= lastLevel || level[other] != depth + 1) continue;
                        if (!self(self, other)) continue;
                    }
                    whiteForBlack[b] = w;
                    blackForWhite[w] = b;
                    return true;
                }
                return false;
            };
            for (int i = 0; i < roots; ++i) {
                if (augment(augment, queue[i])) ++matched;
            }
        }
        return matched;
    }
};
