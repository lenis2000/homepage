// node tools/test-asm-cftp.cjs [--large]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const rng = require('./asm-test-rng.cjs');
const {extreme, heatBath} = require('../js/asm-explorer.js');
const sampleASM = require('../js/asm-sampler.js');
const wasm = new WebAssembly.Module(fs.readFileSync(require.resolve('../js/asm-kernel.wasm')));
const kernel = new WebAssembly.Instance(wasm).exports;
const {memory, __heap_base, seed, reset, sweeps, coupled, unpack} = kernel;
const base = __heap_base.value;

// Test every individual checkerboard pass against the scalar heat bath
// using the very same coins, including across the 64-bit word boundaries.
function scalar(n, chains, next) {
  for (let phase = 0; phase <= 1; ++phase) {
    for (let i = 1; i < n; ++i) {
      let bits;
      for (let j = (i+phase)%2 ? 1 : 2; j < n; j+=2) {
        if (j%128 === 1 || j%128 === 2) bits = next();
        for (const c of chains) heatBath(c,i*(n+1)+j,n+1,Number(bits & 1n));
        bits >>= 1n;
      }
    }
  }
}
const init = [0x9fc04cb0,0x16e78eba,0x11ac99e8,0x20153121];
for (const n of [1,2,3,12,31,64,127,128,129,130,131,256,257,258,800]) {
  const state = base+16*Math.ceil((n+1)**2/8);
  const bytes = state+64*(n+1)*(Math.ceil(n/128)+1);
  if (memory.buffer.byteLength < bytes) memory.grow(Math.ceil((bytes-memory.buffer.byteLength)/65536));
  const out = new Int16Array(memory.buffer,base,(n+1)**2);
  const chains = [extreme(n,false),extreme(n,true)];
  reset(n,state);
  seed(...init);
  const next = rng(...init);
  for (let t = 0; t < 4; ++t) {
    sweeps(n,state,1);
    scalar(n,chains,next);
    for (let h = 0; h < 2; ++h) {
      unpack(n,state,base,h);
      assert.deepEqual(out,chains[h]);
    }
    assert.equal(Boolean(coupled(n,state)),chains[0].every((v,k)=>v===chains[1][k]));
  }
}

// Independently replay the doubled horizon in chronological order.
for (const n of [1,2,3,9,13]) {
  const seeds = [];
  const sample = sampleASM(kernel,n,true,()=>{},()=>{
    const s = [...init];
    s[1] += seeds.length;
    seeds.push(s);
    return s;
  },1);
  const chains = [extreme(n,false),extreme(n,true)];
  for (let i = seeds.length-1; i >= 0; --i) {
    const next = rng(...seeds[i]);
    for (let k = 0; k < Math.max(1,2**(i-1)); ++k) scalar(n,chains,next);
  }
  assert.deepEqual(sample,chains[0]);
  assert.deepEqual(sample,chains[1]);
}
console.log('Packed ASM checkerboard sweeps and doubled-window replay match scalar heat baths.');
for (const n of process.argv.includes('--large') ? [80,200,800] : [80,101]) {
  const start = performance.now();
  let key = 1, status;
  const c = sampleASM(kernel,n,true,msg=>{status=msg},()=>[key++,12345678,3535567318,2785524263]);
  for (let i = 0; i <= n; ++i) {
    assert.equal(c[i],0);
    assert.equal(c[i*(n+1)],0);
    assert.equal(c[i*(n+1)+n],i);
    assert.equal(c[n*(n+1)+i],i);
    for (let j = 1; i && j <= n; ++j) {
      const k = i*(n+1)+j;
      assert((c[k]-c[k-1] >>> 0) <= 1);
      assert((c[k]-c[k-n-1] >>> 0) <= 1);
    }
  }
  console.log(n,status,Math.round(performance.now()-start)+' ms');
}
