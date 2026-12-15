// Run with node --test tools/test-lozenge-cftp.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { gridToDimers, sampleInWorkers, sampleUniformLozenges } from '../js/lozenge-cftp.js';

// Translated 1 x 1 x 2 boxes. Five black triangles, three possible tilings.
// Separate copies exercise independent flips in both low and high bits.
function boxes(strideJ, offsets) {
    const minGrid = new Int32Array(2 * strideJ).fill(-1);
    const maxGrid = minGrid.slice();
    for (const j of offsets) {
        minGrid.set([0, 0], j + 1);
        minGrid.set([2, 1, 1], strideJ + j);
        maxGrid.set([1, 1], j + 1);
        maxGrid.set([0, 0, 2], strideJ + j);
    }
    return { minGrid, maxGrid, strideJ };
}

function recordSeeds(t) {
    const seeds = [];
    let state = 1234567;
    t.mock.method(crypto, 'getRandomValues', seed => {
        for (let i = 0; i < seed.length; i++) {
            state = (Math.imul(1664525, state) + 1013904223) >>> 0;
            seed[i] = state;
        }
        seeds.push(seed.slice());
        return seed;
    });
    return seeds;
}

// Reference sweep on individual sites. Explicitly save every coin, then
// prepend earlier sweeps and replay the original suffix after each miss.
function reference({ minGrid, maxGrid, strideJ }, seeds) {
    const width = Math.max(2, Math.ceil(strideJ / 32));
    let history = [];
    for (const seed of seeds) {
        const block = [];
        const s = seed.slice();
        const length = history.length || 1;
        for (let t = 0; t < length; t++) {
            const row = [];
            for (let r = 0; r < width; r++) {
                const x = s[1] * 5;
                const word = ((x << 7) | (x >>> 25)) * 9;
                const tmp = s[1] << 9;
                s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3]; s[2] ^= tmp;
                s[3] = (s[3] << 11) | (s[3] >>> 21);
                for (let j = r, bit = 0; j + 1 < strideJ; j += width, bit++) {
                    row.push([j, (word >>> bit) & 1]);
                }
            }
            block.push(row);
        }
        history = block.concat(history);
        const lower = minGrid.slice(), upper = maxGrid.slice();
        for (const row of history) {
            for (const [j, up] of row) {
                const a = strideJ + j, b = a + 1, c = j + 1;
                for (const g of [lower, upper]) {
                    if (up && g[a] === 2 && g[b] === 1 && g[c] === 0) {
                        g[a] = 0; g[b] = 2; g[c] = 1;
                    } else if (!up && g[a] === 0 && g[b] === 2 && g[c] === 1) {
                        g[a] = 2; g[b] = 1; g[c] = 0;
                    }
                }
            }
        }
        if (lower.every((v, i) => v === upper[i])) return { grid: lower, steps: history.length };
    }
    assert.fail('The packed sampler stopped before coalescence');
}

test('coupled sweeps match individual flips across word boundaries and doublings', t => {
    const seeds = recordSeeds(t);
    let doublings = 0;
    for (const stride of [3, 31, 32, 33, 64, 65, 96, 97, 128, 132]) {
        const offsets = [];
        for (let j = stride - 3; j >= 0; j -= 5) offsets.push(j);
        const input = boxes(stride, offsets);
        for (let run = 0; run < 12; run++) {
            seeds.length = 0;
            const result = sampleUniformLozenges(input);
            doublings += seeds.length - 1;
            assert.deepEqual(result, reference(input, seeds));
        }
    }
    assert.ok(doublings > 0);
});

test('a fixed tiling needs no random updates', () => {
    const grid = Int32Array.of(-1, 0, 1, 2);
    const result = sampleUniformLozenges({ minGrid: grid, maxGrid: grid, strideJ: 2 });
    assert.deepEqual(result, { grid, steps: 0 });
});

test('the three tilings have equal frequencies within sampling error', t => {
    recordSeeds(t);
    const input = boxes(3, [0]);
    const counts = [0, 0, 0];
    for (let run = 0; run < 6000; run++) {
        const { grid } = sampleUniformLozenges(input);
        const signature = grid.slice(1).join('');
        const height = ['00211', '10021', '11002'].indexOf(signature);
        assert.notEqual(height, -1);
        counts[height]++;
    }
    for (const count of counts) assert.ok(Math.abs(count - 2000) < 175, counts.join(', '));
});

test('dimer conversion respects the origin and all three edge directions', () => {
    const bounds = { minN: -1, minJ: -2, strideJ: 3 };
    const black = [-2, -1, 0].map(j => ({ n: -1, j }));
    assert.deepEqual(gridToDimers(Int32Array.of(2, 1, 0), bounds, black), [
        { bn: -1, bj: -2, wn: -2, wj: -2, t: 2 },
        { bn: -1, bj: -1, wn: -1, wj: -2, t: 1 },
        { bn: -1, bj: 0, wn: -1, wj: 0, t: 0 }
    ]);
});

test('workers preserve draw order and stop without returning a partial sample', async t => {
    const workers = [];
    const previous = globalThis.Worker;
    globalThis.Worker = class {
        constructor() { workers.push(this); }
        postMessage() {}
        terminate() { this.stopped = true; }
    };
    t.after(() => {
        if (previous) globalThis.Worker = previous;
        else delete globalThis.Worker;
    });
    t.mock.getter(navigator, 'hardwareConcurrency', () => 4);
    const pair = [];
    const jobs = sampleInWorkers(boxes(3, [0]), {
        count: 2,
        onSample({ grid }, index) { pair[index] = grid; }
    });
    workers[1].onmessage({ data: { grid: 'second' } });
    workers[0].onmessage({ data: { grid: 'first' } });
    await jobs;
    assert.deepEqual(pair, ['first', 'second']);
    assert.ok(workers.every(w => w.stopped));

    const controller = new AbortController();
    const pending = sampleInWorkers(boxes(3, [0]), {
        count: 10, signal: controller.signal, onSample: () => assert.fail('cancelled')
    });
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    assert.ok(workers.every(w => w.stopped));
});
