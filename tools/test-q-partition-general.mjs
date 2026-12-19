// node --test tools/test-q-partition-general.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const Module = {};
const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
const asset = new URL('../js/2026-01-04-q-partition-cftp-general.js', import.meta.url);
vm.runInNewContext(readFileSync(asset, 'utf8'), {
  Module, console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout,
  Date: {now: () => 12345 * 1000} // initSimulationWithBoundary seeds from time(nullptr)
});
await ready;
const init = Module.cwrap('initSimulationWithBoundary', null, ['string', 'number']);

function read(field) {
  const ptr = Module['_get'+field+'Data']();
  const json = Module.UTF8ToString(ptr);
  Module._freeString(ptr);
  return JSON.parse(json);
}

// Fixed-seed results from the step-vector implementation, including the
// continuation of the RNG stream when resuming Glauber after coalescence.
for (const [boundary, q, time, exact, continued] of [
  [[8,7,5,5,2,1], 0.82, 512, [7,4,2,2,0,0], [7,6,5,4,2,1]],
  [[7,6,5,4,3,2,1], 1, 512, [6,4,4,4,3,0,0], [4,2,1,1,0,0,0]],
  [[6,6,6,6], 2.5, 512, [6,6,6,4], [1,0,0,0]],
  [[1], 1, 1, [0], [1]],
  [[13], 1, 1024, [12], [1]]
]) {
  test('coupling and Glauber for boundary ' + boundary, () => {
    init(boundary.join(','), q);
    assert.deepEqual(read('Boundary'), boundary);
    assert.deepEqual(read('Upper'), boundary);
    assert.deepEqual(read('Lower'), boundary.map(() => 0));
    for (let t = 1; t <= time; t *= 2) {
      assert.equal(Module._runCFTPEpoch(), Number(t === time));
      assert.equal(Module._getCftpT(), t);
      const lo = read('Lower'), hi = read('Upper');
      // Up steps occur after the row length plus the preceding up steps.
      const up = parts => parts.map((col,i) => col + parts.length - i - 1);
      const upperUp = new Set(up(hi));
      assert.equal(Module._getGap(), up(lo).filter(i => !upperUp.has(i)).length);
      for (let i = 0; i < boundary.length; i++) {
        assert(0 <= lo[i] && lo[i] <= hi[i] && hi[i] <= boundary[i]);
        if (i) assert(lo[i] <= lo[i-1] && hi[i] <= hi[i-1]);
      }
    }
    assert.deepEqual(read('Lower'), exact);
    assert.deepEqual(read('Upper'), exact);
    assert.deepEqual(read('Partition'), exact);
    assert.equal(Module._getArea(), boundary[0]*boundary.length - exact.reduce((a,b) => a+b));
    Module._setQ(1/q);
    Module._runGlauberSteps(2000);
    assert.deepEqual(read('Partition'), continued);
  });
}
