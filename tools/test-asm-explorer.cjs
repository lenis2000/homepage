// node tools/test-asm-explorer.cjs
const assert = require('node:assert/strict');
const {
  extreme, matrix, grow, dominoSample, heatBath, uniformSample, dominoes, arrows, fullyPacked
} = require('../js/asm-explorer.js');

function checkASM(c, n) {
  const a = matrix(c);
  assert.equal(a.length, n * n);
  const columns = Array(n).fill(0);
  for (let i = 0; i < n; ++i) {
    let row = 0, corner = 0;
    for (let j = 0; j < n; ++j) {
      row += a[i * n + j];
      columns[j] += a[i * n + j];
      assert(row === 0 || row === 1);
      assert(columns[j] === 0 || columns[j] === 1);
      corner += columns[j];
      assert.equal(c[(i + 1) * (n + 1) + j + 1], corner);
      const mask = arrows(c, n, i, j);
      assert([3, 5, 6, 9, 10, 12].includes(mask));
      if (i) assert.notEqual(!!(mask & 1), !!(arrows(c, n, i - 1, j) & 4));
      if (j) assert.notEqual(!!(mask & 8), !!(arrows(c, n, i, j - 1) & 2));
    }
    assert.equal(row, 1);
  }
  assert(columns.every(x => x === 1));
  return a;
}

function checkLoops(c, n) {
  const paths = fullyPacked(c);
  const vertices = new Set(), boundary = new Set();
  paths.forEach((path, k) => {
    const last = path.at(-1);
    for (let t = 1; t < path.length; ++t) {
      const [x, y] = path[t], [u, v] = path[t - 1];
      assert.equal(Math.abs(x - u) + Math.abs(y - v), 1);
    }
    if (k < n) {
      for (const pt of [path[0], last]) {
        assert(pt.includes(-1) || pt.includes(n));
        boundary.add(pt.join());
      }
    } else assert.deepEqual(path[0], last);
    for (const pt of path.slice(k < n ? 1 : 0, -1)) {
      assert(pt.every(x => x >= 0 && x < n));
      assert(!vertices.has(pt.join()));
      vertices.add(pt.join());
    }
  });
  assert.equal(vertices.size, n * n);
  assert.equal(boundary.size, 2 * n);
}

function matching(c, a, coins, n) {
  // Check the geometry of the actual rotated rectangles drawn by the page.
  const tiles = [], squares = new Set();
  dominoes(c, a, coins, (i, j, v, h) => {
    const x = j - i, y = j + i;
    const sx = h === 1 ? 1 : -1, sy = v === 2 ? 1 : -1;
    const p = [x - sy / 2, y + sy / 2], q = [x + sx / 2, y + sx / 2];
    for (const [u, w] of [p, q]) {
      assert(Math.abs(u) + Math.abs(w - (n - 1)) <= n);
      squares.add([u, w].join());
    }
    tiles.push([p, q].sort().join('/'));
  });
  assert.equal(tiles.length, n * (n + 1));
  assert.equal(squares.size, tiles.length * 2);
  return tiles.sort().join('|');
}

// Exhaust every coin assignment up through order four. Uniform tilings map to
// ASMs with multiplicity 2^(number of +1s). The growth step pushes this law
// forward, since every successor has 2^(number of -1s) predecessors.
let states = new Map([['0,0,0,1', { c: extreme(1, true), incoming: 1 }]]);
for (let n = 1; n <= 5; ++n) {
  assert.equal(states.size, [0, 1, 2, 7, 42, 429][n]);
  const next = new Map(), tilings = new Set();
  for (const { c, incoming } of states.values()) {
    const a = checkASM(c, n);
    checkLoops(c, n);
    const free = [...a.keys()].filter(k => a[k] === 1);
    assert.equal(incoming, 2 ** (free.length - n));
    // Check both heat-bath choices, including forced sites, against the
    // enumerated state space. They depend only on the other corners.
    for (let i = 1; i < n; ++i) {
      for (let j = 1; j < n; ++j) {
        const k = i * (n + 1) + j;
        const low = c.slice(), high = c.slice();
        heatBath(low, k, n + 1, false);
        heatBath(high, k, n + 1, true);
        assert(states.has(low.join()) && states.has(high.join()));
        assert(low[k] <= c[k] && c[k] <= high[k]);
        assert(high[k] - low[k] <= 1);
        heatBath(low, k, n + 1, true);
        assert.equal(low[k], high[k]);
      }
    }
    if (n === 5) continue;
    for (let bits = 0; bits < 2 ** free.length; ++bits) {
      const coins = new Uint8Array(a.length);
      free.forEach((k, t) => { coins[k] = (bits >> t) & 1; });
      tilings.add(matching(c, a, coins, n));
      const b = grow(c, coins), key = b.join();
      if (!next.has(key)) next.set(key, { c: b, incoming: 0 });
      ++next.get(key).incoming;
    }
  }
  if (n < 5) assert.equal(tilings.size, 2 ** (n * (n + 1) / 2));
  states = next;
}

// Reproducible random stream for CFTP. A doubled horizon only draws the
// previously unseen half. Count calls to detect accidental rerandomization.
for (const n of [1, 2, 3, 8, 24]) {
  let seed = 2843, calls = 0, window;
  const gen = uniformSample(n, () => {
    ++calls;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  let result;
  while (!(result = gen.next()).done) {
    window = result.value;
    assert(window <= 65536);
  }
  assert.equal(calls, window * Math.ceil((n - 1) ** 2 / 32));
  checkASM(result.value, n);
}
checkASM(dominoSample(100), 100);
console.log('ASM explorer passed enumeration, domino matching, loop, growth and CFTP checks.');
