// Run with node --test tools/test-triangular-dimers.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const Module = {};
const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
const asset = new URL('../js/2025-12-08-triangular-dimers.js', import.meta.url);
vm.runInNewContext(readFileSync(asset, 'utf8'), {
    Module, console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout
});
await ready;

function init(size) {
    Module._setSeed(424242);
    const count = size * size;
    const ptr = Module._malloc(count * 8);
    let k = ptr >>> 2;
    for (let n = 0; n < size; n++) {
        for (let j = 0; j < size; j++) {
            Module.HEAP32[k++] = n - 2;
            Module.HEAP32[k++] = j - 3;
        }
    }
    const result = Module._initFromCoords(ptr, count);
    Module._free(ptr);
    return result;
}

function packed(second) {
    const count = Module._getDimerCount(second);
    const start = Module._getDimerCoords(second) >>> 2;
    return Array.from({ length: count }, (_, i) => {
        const k = start + 4 * i;
        return Array.from(Module.HEAP32.subarray(k, k + 4));
    });
}

// Independently count the edges in each connected component of the union.
// Open components have degree-one endpoints and must be excluded by the filter.
function checkLoops() {
    const configs = [packed(0), packed(1)];
    for (const [index, edges] of configs.entries()) {
        const text = Module.UTF8ToString(index ? Module._exportDimers2() : Module._exportDimers());
        assert.equal(edges.join(';'), text);
    }
    const all = configs.flat().map(([a, b, c, d]) => [a + ',' + b, c + ',' + d]);
    const incident = new Map();
    for (const [i, edge] of all.entries()) {
        for (const v of edge) {
            if (!incident.has(v)) incident.set(v, []);
            incident.get(v).push(i);
        }
    }
    let cycles = 0;
    const sizes = [];
    for (let i = 0; i < all.length; i++) {
        if (sizes[i] !== undefined) continue;
        const component = new Set([i]);
        let closed = true;
        for (const edge of component) {
            for (const v of all[edge]) {
                if (incident.get(v).length !== 2) closed = false;
                for (const neighbor of incident.get(v)) component.add(neighbor);
            }
        }
        for (const edge of component) sizes[edge] = closed ? component.size : 0;
        if (closed && component.size > 2) cycles++;
    }
    const start = Module._getLoopSizes() >>> 2;
    assert.deepEqual(Array.from(Module.HEAP32.subarray(start, start + all.length)), sizes);
    assert.equal(Module._getLoopCount(), cycles);
    return sizes;
}

test('packed edges, cycles and open paths stay current across moves and resets', () => {
    assert.equal(init(12), 144);
    Module._resetDimers2();
    assert.ok(checkLoops().every(n => n === 2));
    assert.equal(Module._performGlauberSteps(5000), 1);
    assert.ok(checkLoops().some(n => n > 2));
    assert.equal(Module._performGlauberSteps2(5000), 1);
    checkLoops();
    Module._setHolesInConfig2(0, 0, 6, 5);
    assert.ok(checkLoops().includes(0));
    const path = Module.UTF8ToString(Module._getHolePath()).split(';');
    assert.match(path[0], /^0,0,/);
    assert.match(path.at(-1), /,6,5$/);
    Module._clearHolesInConfig2();
    assert.ok(checkLoops().every(n => n >= 2));
    Module._clearDimers2();
    assert.equal(Module._getLoopCount(), 0);
    assert.equal(Module._getDimerCount(1), 0);
    assert.equal(init(3), -2);
    assert.equal(Module._getDimerCount(0), 0);
});

test('vertex indices above 32767 survive initialization and flips', () => {
    assert.equal(init(192), 36864);
    Module._performGlauberSteps(10000);
    const used = new Set();
    for (const [n, j, m, k] of packed(0)) {
        const dn = n - m, dj = j - k;
        assert.equal(dn * dn + dn * dj + dj * dj, 1);
        used.add(n + ',' + j);
        used.add(m + ',' + k);
    }
    assert.equal(used.size, 36864);
});
