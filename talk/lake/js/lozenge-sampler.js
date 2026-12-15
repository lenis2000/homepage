// One WASM instance computes the two extremal tilings. Copy both grids before
// preparing the next region, so concurrent draws never share mutable WASM state.
const lakeLozenges = Promise.all([
    LozengeModule(),
    import('/js/lozenge-cftp.js'),
    new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
]).then(([wasm, cftp]) => {
    const canRunWorker = window.slideEngine.mode !== 'print' && typeof Worker !== 'undefined';

    function read(ptr) {
        try { return JSON.parse(wasm.UTF8ToString(ptr)); }
        finally { wasm._freeString(ptr); }
    }

    function region(triangles, repair = false) {
        const flat = typeof triangles[0] === 'number';
        const count = flat ? triangles.length : 3 * triangles.length;
        const ptr = wasm._malloc(4 * count);
        let result;
        try {
            if (flat) {
                triangles.forEach((v, i) => wasm.setValue(ptr + i * 4, v, 'i32'));
            } else {
                triangles.forEach(({ n, j, type }, i) => {
                    wasm.setValue(ptr + i * 12, n, 'i32');
                    wasm.setValue(ptr + i * 12 + 4, j, 'i32');
                    wasm.setValue(ptr + i * 12 + 8, type, 'i32');
                });
            }
            result = read(wasm._initFromTriangles(ptr, count));
        } finally { wasm._free(ptr); }
        if (repair && result.status === 'invalid') result = read(wasm._repairRegion());
        if (result.status !== 'valid') throw Error('Untileable region');
        read(wasm._initCFTP());
        const bounds = read(wasm._getGridBounds());
        function copy(addr) {
            if (!addr) throw Error('Missing extremal tiling');
            try { return Int32Array.from({ length: bounds.size }, (_, i) => wasm.getValue(addr + 4*i, 'i32')); }
            finally { wasm._free(addr); }
        }
        return makeRegion(bounds, copy(wasm._getCFTPMinGridData()), copy(wasm._getCFTPMaxGridData()));
    }

    function makeRegion(bounds, minGrid, maxGrid) {
        const { minN, minJ, strideJ, size } = bounds;
        let black;
        // A starting horizon only. If chains disagree at time zero, the
        // sampler doubles backwards and replays the identical random suffix.
        const initialSteps = 2 ** Math.ceil(Math.log2(size));
        const input = { minGrid, maxGrid, strideJ, initialSteps };
        function draw(steps = initialSteps) {
            return cftp.sampleUniformLozenges({ ...input, initialSteps: steps }).grid;
        }

        async function drawInWorker(signal) {
            let grid;
            await cftp.sampleInWorkers(input, { signal, onSample(result) { grid = result.grid; } });
            return grid;
        }

        function dimers(grid) {
            // Repair may have trimmed the original patch. The actual black
            // triangles are exactly the nonnegative entries in either grid.
            if (!black) {
                black = [];
                minGrid.forEach((t, i) => {
                    if (t >= 0) black.push({ n: minN + Math.floor(i / strideJ), j: minJ + i % strideJ });
                });
            }
            return cftp.gridToDimers(grid, bounds, black);
        }

        // Dilate each extremal tiling, splitting each face into s² parallel
        // faces. A flip needs all three orientations, hence can only be at
        // an old vertex. The refined endpoints are therefore still extremal.
        // Only the endpoints are refined. The fine grid gets a fresh CFTP run.
        function refine(s) {
            const stride = (strideJ - 4) * s + 4; // WASM pads each edge by two
            const length = ((size / strideJ - 4) * s + 4) * stride;
            function expand(grid) {
                const dest = new Int32Array(length).fill(-1);
                grid.forEach((t, i) => {
                    if (t < 0) return;
                    const n = (Math.floor(i / strideJ) - 2) * s + 2;
                    const j = (i % strideJ - 2) * s + s + 1;
                    for (let u = 0; u < s; u++) {
                        for (let v = 0; v < s; v++) {
                            const x = n + u - (t === 2 ? v : 0);
                            const y = j - (t === 0 ? 0 : u) - (t === 2 ? 0 : v);
                            dest[x * stride + y] = t;
                        }
                    }
                });
                return dest;
            }
            return makeRegion({
                minN: (minN + 2) * s - 2, minJ: (minJ + 2) * s - s - 1,
                size: length, strideJ: stride
            }, expand(minGrid), expand(maxGrid));
        }
        return { minGrid, strideJ, dimers, draw, drawInWorker, refine };
    }

    const boxes = new Map();
    function hexagon(a, b, c) {
        const key = [a, b, c].join(',');
        if (!boxes.has(key)) {
            const data = [];
            for (let n = 0; n < a + b; n++) {
                for (const type of [1, 2]) {
                    const column = n + type - 1;
                    const bottom = -Math.min(column, a);
                    const top = c - Math.max(0, column - b);
                    for (let j = bottom + 1; j <= top; j++) data.push(n, j, type);
                }
            }
            boxes.set(key, region(data));
        }
        const box = boxes.get(key);
        return box.dimers(box.draw());
    }

    async function load(file) {
        const response = await fetch('/letters/' + file + '.json');
        if (!response.ok) throw Error('Cannot load ' + file);
        return region((await response.json()).triangles);
    }
    return { region, hexagon, load, canRunWorker };
});
