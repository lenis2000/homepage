// Shared by the page and its computation worker. Each vertex occupies four
// consecutive doubles (T.re, T.im, O.re, O.im), with the four tips first.
function tembLevelSize(k) {
  return 4 * (2*k*(k+1) + 5);
}

function tembLevelOffset(k) {
  return 4 * (2*k*(k-1)*(k+1)/3 + 5*k);
}

function computeTembGrid(n, weights, allLevels = false) {
  if (!Number.isInteger(n) || n < 1 || n > 1500 || (allLevels && n > 100)) {
    throw new Error('Invalid embedding size.');
  }
  if (weights && (!ArrayBuffer.isView(weights) || weights.BYTES_PER_ELEMENT !== 8 || weights.length !== 4*n*n)) {
    throw new Error('Expected four weights per Aztec cell.');
  }
  const k = Math.max(0, n - 2);
  const length = tembLevelSize(k) + (allLevels ? tembLevelOffset(k) : 0);
  const input = weights ? Module._malloc(weights.byteLength) : 0;
  const out = Module._malloc(length * 8);
  try {
    if (!out || (weights && !input)) throw new Error('Insufficient memory for the embedding.');
    if (weights) Module.HEAPF64.set(weights, input / 8);
    if (!Module._computeEmbeddingGrid(n, input, out, Number(allLevels))) {
      throw new Error('Invalid embedding size.');
    }
    // A later allocation may grow WASM memory and detach a borrowed view.
    const result = Module.HEAPF64.slice(out / 8, out / 8 + length);
    for (let i = 0; i < result.length; ++i) {
      if (!Number.isFinite(result[i])) throw new Error('Embedding exceeds double precision range.');
    }
    return result;
  } finally {
    Module._free(input);
    Module._free(out);
  }
}

if (typeof importScripts === 'function') {
  const ready = new Promise((resolve, reject) => {
    self.Module = { onRuntimeInitialized: resolve, onAbort: reject };
    importScripts('2025-12-11-t-embedding-arbitrary-weights.js');
  });
  self.onmessage = async ({ data }) => {
    try {
      await ready;
      const result = computeTembGrid(data.n, data.weights);
      self.postMessage({ result }, [result.buffer]);
    } catch (error) {
      self.postMessage({ error: String(error.message || error) });
    }
  };
}
