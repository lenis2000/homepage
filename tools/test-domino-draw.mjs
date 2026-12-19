// node --test tools/test-domino-draw.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const name = '2025-12-05-ultimate-domino';
const page = read(`_simulations/domino_tilings/${name}.md`);
const helpers = page.slice(page.indexOf('class DominoSampler'), page.indexOf('Module.onRuntimeInitialized ='));
const fill = page.slice(page.indexOf('function fillScaledCells('), page.indexOf('function setupEventListeners('));
const fillScaledCells = new Function(fill + '\nreturn fillScaledCells;')();

async function sampler() {
    const Module = { print() {} };
    const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
    vm.runInNewContext(read(`js/${name}.js`), {
        Module, console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout
    });
    await ready;
    assert.equal(typeof Module._initFromVerticesCompact, 'function');
    return new Function('Module', helpers + '\nreturn new DominoSampler();')(Module);
}

function rectangle(w, h) {
    const cells = [];
    for (let x = -Math.floor(w / 2); x < Math.ceil(w / 2); ++x) {
        for (let y = -Math.floor(h / 2); y < Math.ceil(h / 2); ++y) cells.push({x, y});
    }
    return cells;
}

function checkTiling(cells, dominoes) {
    const remaining = new Set(cells.map(({x, y}) => `${x},${y}`));
    for (const {x1, y1, x2, y2, type} of dominoes) {
        assert.ok(remaining.delete(`${x1},${y1}`));
        assert.ok(remaining.delete(`${x2},${y2}`));
        assert.equal(Math.abs(x2 - x1) + Math.abs(y2 - y1), 1);
        assert.equal(type, (y1 === y2 ? 0 : 2) + ((x1 + y1) & 1));
    }
    assert.equal(remaining.size, 0);
}

function coalesce(step) {
    for (let i = 0; i < 100; ++i) {
        const result = step();
        if (result.status === 'coalesced') return result.totalSweeps;
        assert.ok(['in_progress', 'not_coalesced'].includes(result.status));
    }
    assert.fail('Sampler did not coalesce');
}

// Reference fingerprints from the previous WASM build, ignoring hash table order.
function fingerprint(edges) {
    const sorted = edges.map(({x1, y1, x2, y2}) => [x1, y1, x2, y2]).sort();
    return createHash('sha256').update(JSON.stringify(sorted)).digest('hex').slice(0, 16);
}

test('seeded single, Glauber and paired sweeps retain the original samples', async () => {
    const sim = await sampler();
    const cells = rectangle(32, 32);
    const initial = sim.initFromVertices(cells);
    assert.deepEqual(initial.dominoes, sim.edgesToDominoes(sim.getEdges().edges));
    assert.equal(sim.initCFTP().status, 'initialized');
    assert.equal(coalesce(() => sim.stepCFTP()), 502);
    const sample = sim.finalizeCFTP();
    checkTiling(cells, sample.dominoes);
    assert.equal(fingerprint(sample.edges), '9ccd911378dafcd5');

    const batch = sim.stepBinary(1_000_000);
    assert.equal(batch.flipCount, 266951);
    assert.equal(fingerprint(batch.dominoes), 'ce91b715d826b800');
    assert.equal(sim.stepBinary(1).flipCount, 266952);

    assert.equal(sim.initFluctuationsCFTP().status, 'initialized');
    assert.equal(coalesce(() => sim.stepFluctuationsCFTP()), 1260);
    for (const [i, expected] of ['3a80c3348a7f1176', '563d325523d6718e'].entries()) {
        const pair = sim.exportFluctuationSample(i);
        checkTiling(cells, pair.dominoes);
        assert.equal(fingerprint(pair.edges), expected);
    }
});

test('odd runs use the flow fallback and changing regions invalidates the old chains', async () => {
    const sim = await sampler();
    for (const [w, h] of [[6, 7], [7, 6]]) {
        const cells = rectangle(w, h);
        assert.equal(sim.initFromVertices(cells).status, 'valid');
        assert.equal(sim.stepCFTP().status, 'error');
        assert.equal(sim.initCFTP().status, 'initialized');
        for (const state of [sim.getCFTPMinState(), sim.getCFTPMaxState()]) {
            checkTiling(cells, state.dominoes);
        }
    }
    const ring = rectangle(12, 10).filter(({x, y}) => x < -2 || x >= 2 || Math.abs(y) > 1);
    assert.equal(sim.initFromVertices(ring).holeCount, 1);
    checkTiling(ring, sim.stepBinary(1000).dominoes);
    assert.equal(sim.initFromVertices(ring.slice(1)).status, 'invalid');
});

test('matching agrees with exhaustive search on every nonempty subset of a 4 by 3 patch', async () => {
    const sim = await sampler();
    const patch = rectangle(4, 3);
    const valid = [true];
    for (let mask = 1; mask < (1 << patch.length); ++mask) {
        const cells = patch.filter((_, i) => mask & (1 << i));
        const first = patch.indexOf(cells[0]);
        valid[mask] = patch.some(({x, y}, i) => (mask & (1 << i)) &&
            Math.abs(x - cells[0].x) + Math.abs(y - cells[0].y) === 1 &&
            valid[mask ^ (1 << first) ^ (1 << i)]);
        const result = sim.initFromVertices(cells);
        assert.equal(result.status === 'valid', valid[mask], 'mask ' + mask);
        if (valid[mask]) checkTiling(cells, result.dominoes);
    }
});

test('repair preserves the original tie break for separated unmatched cells', async () => {
    const sim = await sampler();
    const cells = [{x: -2, y: -1}, {x: 0, y: -1}];
    assert.equal(sim.initFromVertices(cells).status, 'invalid');
    const {vertices} = sim.repair();
    assert.deepEqual(vertices, [{x: -1, y: -1}, {x: -3, y: -1}]);
    const repaired = [...cells, ...vertices];
    checkTiling(repaired, sim.initFromVertices(repaired).dominoes);
});

test('scanline fill matches center ray casting, including holes and diagonal closing edges', () => {
    const polygons = [
        [[-5, -4], [4, -4], [4, 6], [-5, 6]],
        [[-2, 1], [-2, 3], [1, 3], [1, 1]],
        [[6, -3], [12, -3], [12, 3]]
    ].map(loop => loop.map(([x, y]) => ({x, y})));
    const result = new Map(), expected = new Map();
    fillScaledCells(polygons, result);
    for (let x = -5; x < 12; ++x) for (let y = -4; y < 6; ++y) {
        let inside = false;
        for (const poly of polygons) {
            for (let i = 0; i < poly.length; ++i) {
                const a = poly[i], b = poly[(i + 1) % poly.length];
                if ((a.y > y + 0.5) === (b.y > y + 0.5)) continue;
                if (x + 0.5 < (b.x - a.x) * (y + 0.5 - a.y) / (b.y - a.y) + a.x) inside = !inside;
            }
        }
        if (inside) expected.set(`${x},${y}`, {x, y});
    }
    assert.deepEqual([...result], [...expected]);
});
