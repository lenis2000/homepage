#pragma once

// One byte per black triangle, in the same order as exportDimers(). The
// caller consumes this borrowed buffer before the next frame or memory growth.
static const int8_t* packDimerTypes(const std::vector<int8_t>& grid) {
    static std::vector<int8_t> types;
    types.resize(blackTriangles.size());
    for (size_t i = 0; i < blackTriangles.size(); ++i) {
        const auto& b = blackTriangles[i];
        size_t index = getGridIdx(b.n, b.j);
        types[i] = index < grid.size() ? grid[index] : -1;
    }
    return types.data();
}

extern "C" EMSCRIPTEN_KEEPALIVE
const int8_t* getDimerTypes() {
    return packDimerTypes(dimerGrid);
}
