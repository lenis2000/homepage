// Run with node --test tools/test-rsk-sampling.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const name = '2025-12-04-RSK-sampling';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const page = read('_simulations/domino_tilings/' + name + '.md');
const context = vm.createContext({
    console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout,
    // mt19937 uses one random_device draw when the module starts.
    crypto: { getRandomValues: bytes => bytes.fill(27) }
});
vm.runInContext(read('js/' + name + '.js'), context);

async function sample(n, q, highPrecision = false, x = [], y = []) {
    const module = await context.createRSKModule();
    module._setHighPrecision(+highPrecision);
    assert.equal(module._getHighPrecision(), +highPrecision);
    const run = module.cwrap('sampleAztecRSK', 'number', ['number', 'string', 'string', 'number'], { async: true });
    const ptr = await run(n, JSON.stringify(x), JSON.stringify(y), q);
    assert.ok(ptr);
    try {
        assert.equal(module._getProgress(), 100);
        return JSON.parse(module.UTF8ToString(ptr));
    } finally {
        module._freeString(ptr);
    }
}

function section(first, after) {
    const start = page.indexOf(first);
    const end = page.indexOf(after, start);
    assert.ok(start >= 0 && end > start);
    return page.slice(start, end);
}

const geometry = new Function('currentN',
    section('function getParticleCount(', '// Zoom setup') +
    section('function partitionToSubset(', '// Get domino color') +
    'return { getParticleCount, partitionToSubset, generateLatticePoints, computeDominoes };');

// Reference matcher from the sort-based algorithm. Check order as well
// as coverage, since domino orientation, colors and exports use this order.
function reference(points) {
    const lookup = new Map(points.map(p => [[p.hx, p.hy].join(), p]));
    const used = new Set();
    const result = [];
    for (const particle of [true, false]) {
        const ordered = (p, q) => (particle ? 1 : -1) * (p.diag - q.diag || p.hx - q.hx);
        for (const p of points.filter(p => p.inSubset === particle).sort(ordered)) {
            if (used.has(p)) continue;
            const q = [[1,0], [-1,0], [0,1], [0,-1]]
                .map(([dx, dy]) => lookup.get([p.hx + dx, p.hy + dy].join()))
                .filter(q => q && q.inSubset === particle && !used.has(q)).sort(ordered)[0];
            assert.ok(q);
            used.add(p);
            used.add(q);
            const isHorizontal = p.hx !== q.hx;
            result.push({
                cx: (p.x + q.x)/2, cy: (p.y + q.y)/2,
                width: isHorizontal ? 40 : 20, height: isHorizontal ? 20 : 40,
                type: particle ? 'particle' : 'hole', isHorizontal
            });
        }
    }
    return result;
}

test('fixed draws reproduce the original Schur, q-RSK and high-precision samples', async () => {
    assert.deepEqual(await sample(5, 0),
        [[],[2],[1],[4,1],[3,1],[3,2,1],[2,2,1],[2,2,1,1],[1,1,1],[1,1,1,1],[]]);
    const common = [[],[3],[2],[4,1],[4,1],[5,4,1],[4,4],[4,4,2],[3,3,2],[3,3,3,1],[3,3,2,1],
        [3,3,3,2,1],[2,2,2,1,1],[2,2,2,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1,1],[]];
    assert.deepEqual(await sample(8, 0.5), common);
    assert.deepEqual(await sample(8, 0.5, true), common);
    assert.deepEqual(await sample(8, 0.99999999999, true),
        [[],[2],[2],[5],[5],[6,4],[5,3],[5,3,2],[4,2,2],[4,3,2,1],[3,3,2,1],
         [3,3,3,2,1],[2,2,2,1,1],[2,2,2,1,1,1],[1,1,1,1,1,1],[1,1,1,1,1,1,1],[]]);
});

test('diagonal sweeps agree with subsets and four-neighbor matching', async () => {
    for (const n of [1, 2, 7, 16, 31]) {
        const { getParticleCount, partitionToSubset, generateLatticePoints, computeDominoes } = geometry(n);
        for (const q of [0, 0.5, 0.99999999999]) {
            const parts = await sample(n, q, q > 0.9, [0, 0.5, 3], [2, 0.1]);
            assert.equal(parts.length, 2*n + 1);
            const { latticePoints, geomDiagonals, bounds } = generateLatticePoints(parts);
            assert.equal(latticePoints.length, 2*n*(n+1));
            assert.equal(bounds.maxX, (n-0.5)*20);
            assert.equal(bounds.minY, -bounds.maxX);
            geomDiagonals.forEach((row, idx) => {
                const subset = partitionToSubset(parts[idx], getParticleCount(idx), row.length);
                assert.deepEqual(row.filter(p => p.inSubset).map(p => p.posInDiag), subset);
            });
            const dominoes = computeDominoes(geomDiagonals);
            assert.equal(dominoes.length, n*(n+1));
            assert.deepEqual(dominoes, reference(latticePoints));
        }
    }
});
