// node tools/test-asm-growth.cjs [--large]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const rng = require('./asm-test-rng.cjs');
const {grow, extreme} = require('../js/asm-explorer.js');
const wasm = new WebAssembly.Module(fs.readFileSync(require.resolve('../js/asm-kernel.wasm')));
const {memory, __heap_base, seed, growTo} = new WebAssembly.Instance(wasm).exports;

function sample(n, state, batch) {
  const base = __heap_base.value, bytes = 4*n*n + 65536;
  const pages = Math.ceil((base + bytes + 16 - memory.buffer.byteLength) / 65536);
  if (pages > 0) memory.grow(pages);
  const workspace = new Uint8Array(memory.buffer, base, bytes+16);
  workspace.fill(0xa5);
  seed(...state);
  if (!batch) growTo(0, n, n, base);
  else for (let start = 0; start < n; start += batch) {
    growTo(start, Math.min(n, start+batch), n, base);
  }
  assert(workspace.subarray(bytes).every(byte => byte === 0xa5));
  return new Int16Array(memory.buffer, base, (n+1)**2).slice();
}

// Feed the scalar corner-sum recurrence the exact same coins. The packed
// kernel visits rows in reverse and consumes one word for each 64 columns,
// including the boundary column n even when the last word has no free site.
function compare(state, orders) {
  const next = rng(...state);
  let c = extreme(0, true);
  for (let n = 0; n <= orders.at(-1); n++) {
    if (orders.includes(n)) {
      assert.deepEqual(sample(n, state, 0), c, 'one batch, order ' + n);
      if (n) assert.deepEqual(sample(n, state, 7), c, 'seven-step batches, order ' + n);
    }
    const coins = new Uint8Array(n*n);
    for (let i = n-1; i >= 0; i--) {
      for (let j = 0; j <= n; j += 64) {
        let bits = next();
        for (let k = j; k < Math.min(n, j+64); k++) {
          coins[i*n+k] = Number(bits & 1n);
          bits >>= 1n;
        }
      }
    }
    c = grow(c, coins);
  }
}

compare([0, 0, 0, 0], [0, 1, 2, 3, 4, 11, 33, 65]);
compare([0xf2019777, 0x87ab2345, 0x37740abc, 0xd024babe],
  [1, 2, 3, 4, 11, 32, 63, 64, 65, 66, 127, 128, 129, 130, 193, 257]);
console.log('Packed ASM growth matches scalar corner sums, including batch and word boundaries.');

if (process.argv.includes('--large')) {
  const n = 4000;
  const c = sample(n, [101, 202, 303, 404], 8);
  for (let i = 0; i <= n; i++) {
    assert.equal(c[i], 0);
    assert.equal(c[i*(n+1)], 0);
    assert.equal(c[n*(n+1)+i], i);
    assert.equal(c[i*(n+1)+n], i);
    if (!i) continue;
    for (let j = 1; j <= n; j++) {
      const k = i*(n+1)+j;
      if ((c[k]-c[k-1] >>> 0) > 1 || (c[k]-c[k-n-1] >>> 0) > 1) {
        assert.fail('Invalid corner difference at ' + i + ',' + j);
      }
    }
  }
  console.log('Order 4000 passed boundary and adjacent increment checks.');
}
