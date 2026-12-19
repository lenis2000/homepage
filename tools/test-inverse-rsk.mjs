// Run with node --test tools/test-inverse-rsk.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import createHookModule from '../js/2025-12-17-inverse-rsk.js';

const wasm = await createHookModule();
const inverse = wasm.cwrap('inverseRSK', 'number', ['string', 'string']);
const runHeatmap = wasm.cwrap('runHeatmapSimulation', 'number', ['string', 'number']);
function status(ptr) {
    try { return wasm.UTF8ToString(ptr); }
    finally { wasm._freeString(ptr); }
}
const encode = rows => rows.map(row => row.join(',')).join(';');
const readPerm = () => Array.from({ length: wasm._getPermutationSize() },
    (_, i) => wasm._getPermutationEntry(i));

// Independent oracle: reconstruct P and Q by ordinary forward row insertion.
function forward(perm) {
    const P = [], Q = [];
    for (let t = 0; t < perm.length; ++t) {
        let value = perm[t];
        for (let r = 0; ; ++r) {
            if (!P[r]) { P.push([]); Q.push([]); }
            const col = P[r].findIndex(x => x > value);
            if (col === -1) {
                P[r].push(value);
                Q[r].push(t + 1);
                break;
            }
            [P[r][col], value] = [value, P[r][col]];
        }
    }
    return { P, Q };
}

test('inverse RSK recovers every permutation of seven elements', () => {
    const perm = [1, 2, 3, 4, 5, 6, 7];
    function visit(start) {
        if (start === perm.length) {
            const { P, Q } = forward(perm);
            assert.equal(status(inverse(encode(P), encode(Q))), 'OK');
            assert.deepEqual(readPerm(), perm);
            return;
        }
        for (let i = start; i < perm.length; ++i) {
            [perm[i], perm[start]] = [perm[start], perm[i]];
            visit(start + 1);
            [perm[i], perm[start]] = [perm[start], perm[i]];
        }
    }
    visit(0);
});

test('invalid recording labels and mismatched shapes return an error', () => {
    for (const q of ['1,2;2', '1,2;4', '1,2,3', '3,2;1']) {
        assert.equal(status(inverse('1,2;3', q)), 'ERR');
        assert.equal(wasm._getPermutationSize(), 0);
    }
});

test('heatmap batches preserve shape, last sample and full-resolution export', () => {
    const shape = Array.from({ length: 40 }, (_, i) => 40 - i);
    const n = shape.reduce((a, b) => a + b);
    wasm._initHeatmap(n);
    for (const count of [3, 2]) assert.equal(status(runHeatmap(shape.join(','), count)), 'OK');
    assert.equal(wasm._getStoredN(), n);
    assert.equal(wasm._getStoredPermutationCount(), 5);
    const size = wasm._getHeatmapSize();
    const expected = new Uint32Array(size * size);
    for (let k = 0; k < 5; ++k) {
        const perm = Array.from({ length: n }, (_, i) => wasm._getStoredPermEntry(k, i));
        assert.deepEqual(forward(perm).P.map(row => row.length), shape);
        assert.equal(new Set(perm).size, n);
        if (k === 4) assert.deepEqual(perm, readPerm());
        for (let i = 0; i < n; ++i) {
            const x = Math.floor(i / n * size);
            const y = Math.floor((perm[i] - 1) / n * size);
            expected[y * size + x]++;
        }
    }
    const grid = new Uint32Array(wasm.HEAPU32.buffer, wasm._getHeatmapBuffer(), expected.length);
    assert.deepEqual(grid, expected);
    assert.equal(wasm._getHeatmapMax(), Math.max(...expected));
});
