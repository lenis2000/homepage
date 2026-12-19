// Run with node --test tools/test-plancherel-vs-tasep.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const name = '2026-03-11-plancherel-vs-tasep';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read(`_simulations/TASEP-like-systems/${name}.md`);
const insert = new Function(
    page.slice(page.indexOf('function rskInsert'), page.indexOf('function jsRussianProfile')) +
    'return rskInsert;'
)();

function referenceInsert(rows, value) {
    for (const row of rows) {
        const i = row.findIndex(entry => entry > value);
        if (i === -1) {
            row.push(value);
            return;
        }
        [row[i], value] = [value, row[i]];
    }
    rows.push([value]);
}

test('animation matches ordinary row insertion at every step, including ties', () => {
    for (const sequence of [
        [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], [1, 1, 1, 1],
        Array.from({ length: 500 }, (_, i) => ((i * 37 + i * i) % 101) / 101),
    ]) {
        const actual = [], expected = [];
        for (const x of sequence) {
            insert(actual, x);
            referenceInsert(expected, x);
            assert.deepEqual(actual, expected);
        }
    }
});

// Fix random_device at seed 42 without changing the shipped sampling API.
const W = await new Function('crypto',
    read(`js/${name}.js`) + ';return createPlancherelTASEP();'
)({ getRandomValues(bytes) { bytes.fill(0); bytes[0] = 42; return bytes; } });

test('Wasm growth reproduces the partitions from the original binary search', () => {
    for (const [n, expected] of [
        [0, []], [1, [1]], [9, [3, 2, 1, 1, 1, 1]],
        [250, [32, 26, 22, 19, 18, 17, 16, 14, 12, 10, 9, 9, 7, 6, 5, 4, 4, 4, 3, 3, 3, 2, 1, 1, 1, 1, 1]],
    ]) {
        const len = W._plancherelGrow(n);
        const shape = new Int32Array(W.HEAP32.buffer, W._getPartition(), len);
        assert.deepEqual([...shape], expected);
        assert.equal(W._profileHeightAtZero(), 2 * expected.filter((size, i) => size > i).length);
    }
});

test('Wasm replay retains the same moves and times as a direct TASEP run', () => {
    const n = 2000;
    const t = W._tasepSimulate(n);
    const count = W._getTasepParticleCount();
    const particles = new Int32Array(W.HEAP32.buffer, W._getTasepParticles(), count).slice();
    assert.equal(W._tasepPregenerate(n), n);
    const moves = new Int32Array(W.HEAP32.buffer, W._getTasepMoves(), n);
    const times = new Float64Array(W.HEAPF64.buffer, W._getTasepTimes(), n);
    const replay = Int32Array.from({ length: count }, (_, i) => -i);
    for (const k of moves) replay[k]++;
    assert.deepEqual(replay, particles);
    assert.equal(times.at(-1), t);
});
