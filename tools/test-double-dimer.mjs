// Run with node --test tools/test-double-dimer.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

async function load(name) {
    const Module = {};
    const ready = new Promise((resolve, reject) => {
        Module.onRuntimeInitialized = resolve;
        Module.onAbort = reject;
    });
    // Fix the seed inputs only at startup. During sampling, use the real
    // monotonic clock so large orders exercise Asyncify and progress polling.
    const context = vm.createContext({
        Module, console, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout,
        Date: { now: () => 123456789 }, performance: { now: () => 250 },
        crypto: { getRandomValues: bytes => bytes.fill(27) }
    });
    vm.runInContext(readFileSync(new URL('../js/' + name + '.js', import.meta.url), 'utf8'), context);
    await ready;
    context.performance = performance;
    return async (entry, ...args) => {
        const run = Module.cwrap(entry, 'number', args.map(() => 'number'), { async: true });
        const ptr = await run(...args);
        assert.ok(ptr);
        try {
            assert.equal(Module._getProgress(), 100);
            return JSON.parse(Module.UTF8ToString(ptr));
        } finally {
            Module._freeString(ptr);
        }
    };
}

const general = await load('2025-05-27-double-dimer');
const gamma = await load('2025-11-18-double-dimer-gamma');

function checkPair({ config1, config2, weightMatrix }, n) {
    const side = Math.min(8, 2*n);
    assert.equal(weightMatrix.length, side);
    assert.ok(weightMatrix.every(row => row.length === side && row.every(Number.isFinite)));
    for (const dominoes of [config1, config2]) {
        assert.equal(dominoes.length, n * (n+1));
        const occupied = new Uint8Array(4*n*n);
        let last = -1;
        for (const { x, y, w, h, color } of dominoes) {
            assert.ok(w === 40 && h === 20 || w === 20 && h === 40);
            assert.ok(x % 20 === 0 && y % 20 === 0);
            // Invert the coordinate map and check marker order and color.
            const i = n - 1 - (x + y)/20;
            const j = i + x/10 + w/20;
            const index = i * 2*n + j;
            assert.ok(i >= 0 && i < 2*n && j >= 0 && j < 2*n && index > last);
            last = index;
            assert.equal(color, ['green', 'red', 'yellow', 'blue'][2*(i & 1) + (j & 1)]);
            for (let u = x/20; u < (x+w)/20; ++u) {
                for (let v = y/20-1; v < (y+h)/20-1; ++v) {
                    assert.ok(Math.abs(u+0.5) + Math.abs(v+0.5) <= n);
                    assert.equal(occupied[(v+n)*2*n + u+n]++, 0);
                }
            }
        }
    }
}

test('all distributions, zero edges, extreme weights and legacy entry points', async () => {
    checkPair(await general('simulateAztec', 24), 24);
    const largest = await general('simulateAztecWithWeights', 2, Number.MAX_VALUE, Number.MAX_VALUE, 1);
    checkPair(largest, 2);
    assert.ok(largest.weightMatrix.flat().every(w => w === Number.MAX_VALUE));
    for (const [dist, a, b, p] of [[0, 0, 1, 0.5], [0, 1e-150, 1e150, 0.5], [1, 5, 0, 0], [2, 0.1, 0, 0]]) {
        const result = await general('simulateAztecWithWeightsAndDist', 32, dist, a, b, p);
        checkPair(result, 32);
        if (dist === 2) assert.ok(result.weightMatrix.every((row, i) => !(i % 2) || row.every(w => w === 1)));
    }
    const constant = await general('simulateAztecWithWeights', 2, 0.5, 1.5, 0);
    checkPair(constant, 2);
    assert.ok(constant.weightMatrix.flat().every(w => w === 1.5));
    checkPair(await gamma('simulateBiasedGamma', 38, 0.01, 0.01), 38);
});

test('order one shares the Gamma weights and draws independent creation coins', async () => {
    // Given p = Gamma(beta) / (Gamma(beta) + Gamma(alpha)), each tiling
    // is horizontal with probability p. The pair is horizontal with p^2.
    const count = 4096, alpha = 0.25, beta = 0.75;
    let first = 0, second = 0, both = 0;
    for (let k = 0; k < count; ++k) {
        const pair = await gamma('simulateBiasedGamma', 1, alpha, beta);
        checkPair(pair, 1);
        assert.deepEqual(pair.weightMatrix[1], [1, 1]);
        const a = pair.config1[0].w === 40;
        const b = pair.config2[0].w === 40;
        first += a;
        second += b;
        both += a && b;
    }
    const mean = beta / (alpha + beta);
    const secondMoment = mean * (beta+1) / (alpha+beta+1);
    assert.ok(Math.abs(first/count - mean) < 0.04);
    assert.ok(Math.abs(second/count - mean) < 0.04);
    assert.ok(Math.abs(both/count - secondMoment) < 0.04);
});

test('advertised maximum on both pages', async () => {
    checkPair(await general('simulateAztec', 400), 400);
    checkPair(await gamma('simulateBiasedGamma', 400, 0.2, 0.25), 400);
});
