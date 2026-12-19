// node tools/test-sorting-networks.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {sample, staircase, edelmanGreene, position, projection, largestMiss} =
  require('../js/sorting-networks.js');

// Figure 10 in Angel, Holroyd, Romik and Virág, Random Sorting Networks.
const table = Int32Array.from([
  1, 2, 4, 5, 6, 0,
  3, 7, 9, 12, 0, 0,
  8, 10, 13, 0, 0, 0,
  11, 14, 0, 0, 0, 0,
  15, 0, 0, 0, 0, 0
]);
assert.deepEqual(Array.from(edelmanGreene(6, table), i => i + 1),
  [1, 2, 1, 3, 4, 5, 2, 1, 3, 2, 1, 4, 3, 2, 1]);

// Enumerate standard tableaux independently by removing corners. Every
// word must add one inversion at each step and occur exactly once.
function words(n) {
  const T = new Int32Array(n*n), rows = Array.from({length:n}, (_,i) => n-1-i);
  const seen = new Set();
  function visit(k) {
    if (k) {
      for (let i = 0; i < n - 1; i++) {
        if (rows[i] <= rows[i + 1]) continue;
        T[i*n + --rows[i]] = k;
        visit(k - 1);
        rows[i]++;
      }
      return;
    }
    const swaps = edelmanGreene(n, T);
    const order = Array.from({length:n}, (_,i) => i);
    for (const s of swaps) {
      assert(order[s] < order[s + 1]);
      [order[s], order[s + 1]] = [order[s + 1], order[s]];
    }
    seen.add(swaps.join());
  }
  visit(n*(n-1)/2);
  return seen;
}

// Replay all possible hook walks for small n, including each possible
// starting cell and every subsequent choice inside a hook.
function probabilities(n) {
  const law = new Map(), stop = new Error();
  function visit(prefix, weight) {
    let index = 0, branches;
    try {
      const T = staircase(n, length => {
        if (length === 1) return 0;
        if (index < prefix.length) return prefix[index++];
        branches = length;
        throw stop;
      });
      const key = edelmanGreene(n, T).join();
      law.set(key, (law.get(key) || 0) + weight);
    } catch (err) {
      if (err !== stop) throw err;
      for (let i = 0; i < branches; i++) {
        visit([...prefix, (i + 0.5) / branches], weight / branches);
      }
    }
  }
  visit([], 1);
  return law;
}

for (const [n, count] of [[2, 1], [3, 2], [4, 16], [5, 768]]) {
  const all = words(n);
  assert.equal(all.size, count);
  if (n <= 4) {
    const law = probabilities(n);
    assert.equal(law.size, count);
    for (const key of all) assert(Math.abs(law.get(key) - 1/count) < 1e-12);
  }
}

let seed = 5401;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

// Check the pipelined conversion against individual jeu de taquin slides.
// Sizes around the first complete strip exercise each possible remainder.
function singleSlides(n, T) {
  const total = n*(n-1)/2, swaps = new Uint16Array(total);
  for (let k = total; k > 0; k--) {
    let row = 0, col = n-2;
    while (T[row*n+col] !== k) { row++; col--; }
    swaps[k-1] = col;
    while (row || col) {
      const p = row*n+col;
      if (col && (!row || T[p-1] > T[p-n])) col--;
      else row--;
      T[p] = T[row*n+col];
    }
    T[0] = k-total;
  }
  return swaps;
}
for (let n = 129; n <= 145; n++) {
  const T = staircase(n,random);
  assert.deepEqual(edelmanGreene(n,T),singleSlides(n,T.slice()));
}
assert.throws(() => sample(1), /two particles/);
assert.throws(() => sample(1e9), /exact indexing/);
for (const n of [2, 3, 4, 5, 7, 11, 32, 65, 512]) {
  const network = sample(n, random);
  const {swaps, total, tracks} = network;
  assert.equal(total, n*(n-1)/2);
  assert.equal(tracks[0].times.buffer, tracks[n-1].times.buffer);
  assert.equal(tracks[0].ranks.buffer, tracks[n-1].ranks.buffer);
  const order = Array.from({length:n}, (_,i) => i);
  let max = 0;
  for (let step = 1; step <= total; step++) {
    const s = swaps[step - 1];
    assert(order[s] < order[s + 1]);
    for (const id of [order[s], order[s + 1]]) {
      assert(Math.abs(position(tracks[id], step - 0.5) - (2*s+2-n)/n) < 1e-12);
    }
    [order[s], order[s + 1]] = [order[s + 1], order[s]];
    if (n < 100) {
      for (let i = 0; i < n; i++) {
        const track = tracks[order[i]];
        assert.equal(position(track, step), (2*i+1-n)/n);
        max = Math.max(max, Math.abs(position(track, step) - projection(track, step / total)));
      }
    }
  }
  for (const track of tracks) {
    for (const time of [0, 0.5, 1]) {
      assert(Math.abs(position(track, total * time) - projection(track, time)) < 1e-12);
    }
  }
  const {error, step, particle} = largestMiss(network);
  const track = tracks[particle];
  if (n < 100) assert(Math.abs(error - max) < 1e-12);
  assert.equal(error, Math.abs(position(track, step) - projection(track, step/total)));
}

// Exercise the same-file worker entry point, including ownership transfer
// of the shared trajectory buffers and validation on a bad request.
class WorkerGlobalScope {}
const self = new WorkerGlobalScope();
let reply;
self.postMessage = (message, transfer) => { reply = structuredClone(message, {transfer}); };
vm.runInNewContext(fs.readFileSync(require.resolve('../js/sorting-networks.js'), 'utf8'),
  {self, WorkerGlobalScope});
self.onmessage({data:32});
assert.equal(reply.result.swaps.length, 496);
assert(reply.result.tracks.every((track, i) => track.ranks[31] === 31-i));
assert.deepEqual(reply.result.miss, largestMiss(reply.result));
self.onmessage({data:1});
assert.match(reply.error, /two particles/);
console.log('Sorting networks tests passed');
