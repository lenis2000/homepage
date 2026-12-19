// node tools/test-tiling-gaps.cjs
const assert = require('node:assert/strict');
const {prepare, bounds, inHexagon} = require('../js/tiling-gaps-engine.js');

function near(actual, expected) {
  if (actual === expected) return;
  assert(Math.abs(actual - expected) < 1e-10, actual + ' vs ' + expected);
}

function key(edges) {
  return edges.map(([x, y]) => x + ',' + y).sort().join('|');
}

function weightAt(weights, col, y) {
  return weights[weights.length - 1 - (y - 1) % weights.length][(col - 1) % weights[0].length];
}

// Independent enumeration of perfect matchings on the rotated square grid.
function dominoes({n, weights, event}) {
  const N = 2 * n, neighbors = new Map(), used = new Set(), tilings = [];
  for (let x = 1; x <= N; x++) {
    for (let y = 1; y <= N; y++) {
      const odd = (x + y) % 2;
      const a = x - 1 + (N + 1) * (y - odd);
      const b = x + (N + 1) * (y - 1 + odd);
      for (const v of [a, b]) {
        if (!neighbors.has(v)) neighbors.set(v, []);
        neighbors.get(v).push({a, b, x, y});
      }
    }
  }
  function visit(edges, points, weight) {
    if (!weight) return;
    for (const [v, options] of neighbors) {
      if (used.has(v)) continue;
      for (const {a, b, x, y} of options) {
        if (used.has(a) || used.has(b)) continue;
        used.add(a);
        used.add(b);
        const h = (x + y) / 2 - n;
        const step = x % 2 ? [[x - 1, Math.floor(h)], [x, Math.ceil(h)]] : [];
        // A path gap excludes every vertex, including the right end of
        // each horizontal step and both ends of a vertical step.
        if (event === 'paths') {
          if (x % 2) step.push([x + 1, Math.ceil(h)]);
          else if (y % 2) step.push([x, Math.ceil(h)], [x, Math.floor(h)]);
        }
        visit([...edges, [x, y]], [...points, ...step], weight * weightAt(weights, x, y));
        used.delete(a);
        used.delete(b);
      }
      return;
    }
    tilings.push({key: key(edges), points, weight});
  }
  visit([], [], 1);
  return tilings;
}

// Enumerate nonintersecting Bernoulli paths directly, without Aztec padding.
function lozenges({A, B, C, weights}) {
  const tilings = [];
  function visit(r, h, next, steps, points, weight) {
    if (!weight) return;
    if (r > B + C) {
      tilings.push({key: key(steps), points, weight});
      return;
    }
    const i = next.length;
    if (i === A) return visit(r + 1, next, [], steps, points, weight);
    for (const jump of [0, 1]) {
      const pos = h[i] + jump, end = i + 0.5 + C;
      if (pos > end || pos + B + C - r < end || (i && pos <= next[i - 1])) continue;
      const y = 2 * h[i] + jump;
      visit(r, h, [...next, pos], [...steps, [2 * r - 1, y]],
        [...points, [r, pos]], weight * weightAt(weights, r, y));
    }
  }
  visit(1, Array.from({length: A}, (_, i) => i + 0.5), [], [], [], 1);
  return tilings;
}

// Branch on every nontrivial creation coin and combine histories giving
// the same tiling. This checks the complete sampling law without statistics.
function distribution(config, sampler) {
  const law = new Map(), stop = new Error();
  function visit(prefix, mass) {
    let i = 0, p;
    try {
      const m = sampler.sample(probability => {
        if (i < prefix.length) return prefix[i++];
        p = probability;
        throw stop;
      });
      const edges = [];
      let count = 0;
      for (let x = 1; x <= sampler.N; x++) {
        for (let y = 1; y <= sampler.N; y++) {
          if (!m(x, y)) continue;
          if (config.model === 'hexagon') {
            if (!inHexagon(config, x, y)) continue;
            count++;
            if (x % 2 === 0) continue;
          }
          edges.push([x, y]);
        }
      }
      if (config.model === 'hexagon') {
        const {A, B, C} = config;
        assert.equal(count, A * B + B * C + C * A);
      }
      const k = key(edges);
      law.set(k, (law.get(k) || 0) + mass);
    } catch (err) {
      if (err !== stop) throw err;
      visit([...prefix, p / 2], mass * p);
      visit([...prefix, (1 + p) / 2], mass * (1 - p));
    }
  }
  visit([], 1);
  return law;
}

function check(config) {
  const hex = config.model === 'hexagon';
  const tilings = hex ? lozenges(config) : dominoes(config);
  const total = list => list.reduce((sum, t) => sum + t.weight, 0);
  const logZ0 = Math.log(total(tilings));
  function checkGaps(gaps, sample = true) {
    const s = prepare({...config, gaps});
    const allowed = tilings.filter(t => !t.points.some(([x, y]) =>
      gaps.some(({r, lo, hi}) => r === x && lo <= y && y <= hi)));
    const Z = total(allowed);
    near(s.logZ0, logZ0);
    near(s.logZ, Math.log(Z));
    near(s.logP, Math.log(Z) - logZ0);
    assert.equal(s.possible, Z > 0);
    if (!Z) return assert.equal(s.sample(), null);
    if (sample) {
      const actual = distribution(config, s);
      assert.equal(actual.size, allowed.length);
      for (const t of allowed) near(actual.get(t.key), t.weight / Z);
    }
  }
  checkGaps([]);
  const last = hex ? config.B + config.C : 2 * config.n;
  for (let r = 1; r < last; r++) {
    const {lo, hi} = bounds(config, r);
    for (let k = lo; k <= hi; k++) {
      checkGaps([{r, lo: k, hi: k}]);
      checkGaps([{r, lo: k, hi: hi + 5}], false);
    }
    if (r > 1) {
      const prev = bounds(config, r - 1);
      checkGaps([{r: r - 1, lo: prev.hi, hi: prev.hi}, {r, lo, hi: lo}]);
    }
  }
}

for (const n of [1, 2, 3]) {
  const config = {model: 'aztec', n, weights: [[2, 7, 3], [3, 1, 2], [1, 4, 2]]};
  check(config);
  check({...config, event: 'paths'});
  const s = prepare({model: 'aztec', n});
  near(s.logZ, n * (n + 1) / 2 * Math.LN2);
}
check({model: 'aztec', n: 3, weights: [[1, 0], [3, 2]]});
for (const [A, B, C] of [[1, 1, 1], [1, 2, 2], [2, 2, 1], [2, 1, 2], [2, 2, 2]]) {
  check({model: 'hexagon', A, B, C, weights: [[3, 1], [4, 2], [5, 2], [1, 2]]});
}
check({model: 'hexagon', A: 1, B: 2, C: 2, weights: [[1, 0], [2, 3]]});

// MacMahon counts, including unequal side lengths.
for (let A = 1; A <= 5; A++) {
  for (let B = 1; B <= 5; B++) {
    for (let C = 1; C <= 5; C++) {
      let logZ = 0;
      for (let a = 1; a <= A; a++) {
        for (let b = 1; b <= B; b++) logZ += Math.log1p(C / (a + b - 1));
      }
      near(prepare({model: 'hexagon', A, B, C}).logZ, logZ);
    }
  }
}

// Logs remain finite outside the floating point range for Z and P.
const extreme = prepare({model: 'aztec', n: 1, weights: [[1e-280, 1e280], [1e280, 1e-280]],
  gaps: [{r: 1, lo: 0, hi: 0}]});
near(extreme.logP, -1120 * Math.LN10);
assert.equal(extreme.sample()(1, 1), 0);
assert.throws(() => prepare({model: 'aztec', n: 2, weights: [[0]]}), /no tiling/);
assert.throws(() => prepare({model: 'aztec', n: 2, weights: [[-1]]}), /nonnegative/);
assert.throws(() => prepare({model: 'hexagon', A: 1, B: 1, C: 1,
  gaps: [{r: 1, lo: 1, hi: 1}]}), /interval/);

// Force repeated block reductions and compare every selected edge against
// a dense run with the same threshold. Reusing packed levels would retain
// old coin outcomes, so exercise a second threshold on the same sampler.
for (const config of [
  {model: 'aztec', n: 23, weights: [[1, 40], [40, 1]], gaps: [{r: 17, lo: 0, hi: 1}]},
  {model: 'hexagon', A: 7, B: 9, C: 10, gaps: [{r: 8, lo: 4.5, hi: 4.5}]}
]) {
  const dense = prepare(config);
  let replays = 0;
  const packed = prepare(config, {cacheBytes: 0, blockBytes: 96,
    progress: stage => { if (stage.startsWith('Reducing block 2 ')) replays++; }});
  assert(packed.possible);
  near(packed.logP, dense.logP);
  for (const threshold of [0.37, 0.81]) {
    assert.deepEqual(packed.sampleArray(() => threshold), dense.sampleArray(() => threshold));
  }
  assert(replays > 0);
}

// Both sizes exceed the former input limits and use packed creation coins.
for (const config of [
  {model: 'aztec', n: 191, gaps: [{r: 191, lo: -2, hi: 3}]},
  {model: 'hexagon', A: 63, B: 65, C: 66, gaps: [{r: 65, lo: 31.5, hi: 33.5}]}
]) {
  const s = prepare(config);
  assert(s.possible && Number.isFinite(s.logP) && s.logP < 0);
  const cells = s.sampleArray();
  const order = s.N / 2;
  assert.equal(cells.reduce((a,b) => a + b, 0), order * (order + 1));
  const {r,lo,hi} = config.gaps[0];
  const hex = config.model === 'hexagon';
  for (let k = lo; k <= hi; k++) {
    const x = hex ? 2*r - 1 : r;
    const y = hex ? 2*k : s.N - r + 2*k;
    assert.equal(cells[x + y * (s.N + 2)] + cells[x + (y-1) * (s.N + 2)], 0);
  }
}
console.log('Tiling gaps tests passed');
