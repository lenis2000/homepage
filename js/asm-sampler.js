// Web Worker and Node entry point for the packed ASM kernel.
function sampleASM(kernel, n, uniform, progress, randomSeed, firstWindow = 3*n*n) {
  const {memory, __heap_base, seed, reset, sweeps, coupled, unpack, growTo} = kernel;
  const base = __heap_base.value;
  const cells = (n+1)**2;
  const state = base + Math.ceil(2*cells / 16)*16;
  const bytes = uniform ? state + 64*(n+1)*(Math.ceil(n/128)+1) :
    state + 8*(2*n+3)*(Math.floor(n/64)+2);
  if (bytes > memory.buffer.byteLength) memory.grow(Math.ceil((bytes-memory.buffer.byteLength)/65536));
  const result = new Int16Array(memory.buffer,base,cells);
  if (!uniform) {
    seed(...randomSeed());
    for (let i = 0; i < n;) {
      const end = Math.min(n,i+64);
      growTo(i,end,n,base);
      i = end;
      progress('Growing · order ' + i + ' of ' + n);
    }
    return result.slice();
  }

  // Store one starting PRNG state for each *new* block. Replay the old
  // blocks, in order, at the end of every doubled horizon. Memory is
  // quadratic in n plus logarithmic in the number of sweeps.
  // Start near the observed coupling times instead of replaying from
  // one sweep. The initial window depends only on n, never on the coins.
  // It is not a burn-in: exact agreement is still required.
  const blocks = [];
  for (let horizon = firstWindow; ; horizon *= 2) {
    blocks.unshift({count:blocks.length ? horizon/2 : horizon, initial:randomSeed()});
    reset(n,state);
    let done = 0;
    for (const {count,initial} of blocks) {
      seed(...initial);
      for (let i = 0; i < count; i += 512) {
        const batch = Math.min(count-i,512);
        sweeps(n,state,batch);
        done += batch;
        progress('Coupling · ' + done.toLocaleString() + ' / ' + horizon.toLocaleString() + ' sweeps');
      }
    }
    if (coupled(n,state)) {
      unpack(n,state,base,0);
      return result.slice();
    }
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = sampleASM;
else self.onmessage = async ({data:{n,uniform}}) => {
  try {
    const response = await fetch('asm-kernel.wasm');
    if (!response.ok) throw new Error('Could not load the ASM sampler.');
    const {instance} = await WebAssembly.instantiate(await response.arrayBuffer());
    let last = 0;
    const result = sampleASM(instance.exports,n,uniform,status=>{
      const now = performance.now();
      if (now-last >= 150) {
        self.postMessage({status});
        last = now;
      }
    }, () => crypto.getRandomValues(new Uint32Array(4)));
    self.postMessage({result},[result.buffer]);
  } catch (error) {
    const message = error instanceof WebAssembly.CompileError
      ? 'The sampler requires a browser with WebAssembly SIMD support.' : error.message;
    self.postMessage({error:message});
  }
};
