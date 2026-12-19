// Weighted domino shuffling with path gaps. The coordinates, embedding of a
// hexagon, and gap events follow Christophe Charlier's MATLAB tiling programs.
// All edge matrices below are one-based, with (1,1) at the bottom left.
const TilingGaps = (() => {
  'use strict';

  function inHexagon({A, B, C}, x, y) {
    return x >= 1 && x < 2 * (B + C) &&
      y >= Math.max(1, x - 2 * B + 1) &&
      y <= Math.min(2 * (A + C) - 1, 2 * A + x - 1);
  }

  // Support of the path positions on an interior vertical slice.
  function bounds({model, n, A, B, C}, r) {
    if (model === 'hexagon') {
      return {lo: Math.max(0, r - B) + 0.5, hi: A + Math.min(r, C) - 0.5};
    }
    return {lo: 1 - n + Math.floor(r / 2), hi: Math.ceil(r / 2)};
  }

  function edgeWeights(config, weights, N) {
    const {model, B, C, A} = config;
    const stride = N + 2;
    const w = new Float64Array(stride * stride);
    const rows = weights.length, cols = weights[0].length;
    for (let x = 1; x <= N; x++) {
      for (let y = 1; y <= N; y++) {
        const i = x + y * stride;
        if (model === 'aztec') {
          w[i] = weights[rows - 1 - (y - 1) % rows][(x - 1) % cols];
        } else if (inHexagon(config, x, y)) {
          w[i] = (x | y) & 1;
        } else {
          // Complete the complement of the hexagon with forced dominoes.
          // Sweep columns from bottom to top. Only previously visited edges
          // can block a placement, including one diagonal in the last column.
          const odd = (x + y) & 1;
          const diagonal = i - 1 + (odd ? -stride : stride);
          if ((odd || (x >= 2 * (B + C) && y >= 2 * (A + C))) &&
              !w[i - 1] && !w[i - stride] && !w[diagonal]) w[i] = 1;
        }
      }
    }
    // Apply the weights after fixing the exterior, so zeros inside the
    // hexagon cannot affect which edges are used for the padding.
    if (model === 'hexagon') {
      for (let x = 1; x < 2 * (B + C); x += 2) {
        for (let y = 1; y <= N; y++) {
          if (inHexagon(config, x, y)) {
            w[x + y * stride] = weights[rows - 1 - (y - 1) % rows][((x - 1) / 2) % cols];
          }
        }
      }
    }
    return w;
  }

  function removeGaps(config, w, N) {
    const hex = config.model === 'hexagon';
    const last = hex ? config.B + config.C : N;
    for (const {r, lo, hi} of config.gaps) {
      const shift = hex ? 0.5 : 0;
      if (!Number.isInteger(r) || r <= 0 || r >= last ||
          !Number.isInteger(lo - shift) || !Number.isInteger(hi - shift) || hi < lo) {
        throw new RangeError('Invalid gap slice or interval');
      }
      const range = bounds(config, r);
      const x = hex ? 2 * r - 1 : r | 1;
      // A visited point corresponds to one of two possible path steps.
      // Forbid both edges. The extra border absorbs a missing boundary edge.
      for (let k = Math.max(range.lo, lo); k <= Math.min(range.hi, hi); k++) {
        const y = hex ? 2 * k : N - r + 2 * k;
        // Charlier's Draw_Aztec_gap_paths also forbids the vertical step
        // into an even slice site. Remove all three incoming edges.
        if (!hex && config.event === 'paths' && r % 2 === 0) {
          w[r-1 + y * (N+2)] = 0;
          w[r-1 + (y+1) * (N+2)] = w[r + (y+1) * (N+2)] = 0;
          continue;
        }
        w[x + y * (N + 2)] = w[x + (y - 1) * (N + 2)] = 0;
      }
    }
  }

  // Keep the leading term exp(log[i]) * epsilon^power[i] for each edge.
  // This gives exact support even when both products in a cell vanish.
  function reduce(w, N, levels, progress, first = 1, last = N / 2, coins = null) {
    const stride = N + 2;
    // Overwrite the input so the full weight and log matrices never coexist.
    const log = w;
    const power = new Int32Array(w.length);
    for (let i = 0; i < w.length; i++) {
      if (w[i] === 0) power[i] = 1;
      else log[i] = Math.log(w[i]);
    }
    let logZ = 0, correction = 0, degree = 0;
    for (let n = N / 2; n >= first; n--) {
      const start = N / 2 - n + 1;
      const probabilities = levels && n <= last && (levels[n] = coins
        ? new Uint32Array(Math.ceil(n * n / 32)) : new Float64Array(n * n));
      let j = 0;
      for (let y = start; y < start + 2 * n; y += 2) {
        for (let x = start; x < start + 2 * n; x += 2) {
          const a = y * stride + x, b = a + 1, c = a + stride, d = c + 1;
          const ad = log[a] + log[d], bc = log[b] + log[c];
          const u = power[a] + power[d], v = power[b] + power[c];
          const exponent = Math.min(u, v);
          let factor, p;
          if (u === v && ad === bc) {
            // In a uniform region most cells stay symmetric until the
            // expanding dependency cone of a forbidden edge reaches them.
            factor = ad + Math.LN2;
            p = 0.5;
          } else if (u === v) {
            const t = Math.exp(-Math.abs(ad - bc));
            factor = Math.max(ad, bc) + Math.log1p(t);
            p = (bc >= ad ? 1 : t) / (1 + t);
          } else {
            factor = u < v ? ad : bc;
            p = u < v ? 0 : 1;
          }
          if (probabilities) {
            if (!coins) probabilities[j] = p;
            else if (p === 1 || (p > 0 && coins(p) < p)) probabilities[j >>> 5] |= 1 << (j & 31);
            j++;
          }
          // Sum the log cell factors with compensation for cancellation.
          degree += exponent;
          const delta = factor - correction, next = logZ + delta;
          correction = (next - logZ) - delta;
          logZ = next;

          // Rotate the cell by 180 degrees and divide by its factor.
          // Increasing start discards the outer ring without copying.
          const la = log[a], lb = log[b], pa = power[a], pb = power[b];
          log[a] = log[d] - factor;
          log[b] = log[c] - factor;
          log[c] = lb - factor;
          log[d] = la - factor;
          power[a] = power[d] - exponent;
          power[b] = power[c] - exponent;
          power[c] = pb - exponent;
          power[d] = pa - exponent;
        }
      }
      if (progress) progress(1 - (n - 1) ** 3 / (N / 2) ** 3);
    }
    return degree === 0 ? logZ : -Infinity;
  }

  function shuffle(m, levels, N, random, first, last, progress) {
    const stride = N + 2;
    for (let n = first; n <= last; n++) {
      const start = N / 2 - n + 1;
      const probabilities = levels?.[n];
      const packed = probabilities instanceof Uint32Array;
      let j = 0;
      for (let y = start; y < start + 2 * n; y += 2) {
        for (let x = start; x < start + 2 * n; x += 2, j++) {
          const a = y * stride + x, b = a + 1, c = a + stride, d = c + 1;
          const count = m[a] + m[b] + m[c] + m[d];
          if (count === 0) {
            const p = packed ? (probabilities[j >>> 5] >>> (j & 31)) & 1 : (probabilities?.[j] ?? 0.5);
            if (p === 1 || (p > 0 && random(p) < p)) m[b] = m[c] = 1;
            else m[a] = m[d] = 1;
          } else if (count === 1) {
            const ma = m[a], mb = m[b];
            m[a] = m[d];
            m[b] = m[c];
            m[c] = mb;
            m[d] = ma;
          } else {
            m[a] = m[b] = m[c] = m[d] = 0;
          }
        }
      }
      if (progress) progress((n ** 3 - (first-1) ** 3) / (last ** 3 - (first-1) ** 3));
    }
  }

  // The unrestricted partition functions have closed forms for constant
  // weights. Avoid a second full reduction in this common case.
  function uniformLogZ({model, n, A, B, C}, weight) {
    if (model === 'aztec') return n * (n + 1) * (Math.LN2 / 2 + Math.log(weight));
    let z = A * (B + C) * Math.log(weight);
    for (let i = 1; i <= A; i++) {
      for (let j = 1; j <= B; j++) z += Math.log1p(C / (i + j - 1));
    }
    return z;
  }

  // Keep creation probabilities for fast repeated sampling of small boards.
  // For large boards toss the independent coins during reduction, storing
  // one bit per cell, including unused coins. Replay the reduction in blocks
  // if necessary. The workspace then scales as the area, not the volume.
  function blocks(order, bytes) {
    const ends = [];
    let used = 0;
    for (let n = 1; n <= order; n++) {
      const size = Math.ceil(n * n / 32) * 4;
      if (used && used + size > bytes) {
        ends.push(n - 1);
        used = 0;
      }
      used += size;
    }
    ends.push(order);
    return ends;
  }

  // Reuse the unconditioned partition function while a gap moves.
  let previousKey, previousLogZ;
  function prepare(config, {progress, cacheBytes = 16 * 1024 * 1024, blockBytes} = {}) {
    const {model, n, A, B, C, weights = [[1]], gaps = []} = config;
    const sides = model === 'hexagon' ? [A, B, C] : [n];
    if ((model !== 'aztec' && model !== 'hexagon') ||
        !sides.every(x => Number.isSafeInteger(x) && x > 0)) {
      throw new RangeError('Choose a tiling model and positive integer side lengths');
    }
    if (!Array.isArray(weights) || !weights[0]?.length ||
        !weights.every(row => Array.isArray(row) && row.length === weights[0].length &&
          row.every(x => Number.isFinite(x) && x >= 0))) {
      throw new RangeError('Expected a rectangular matrix of finite nonnegative weights');
    }
    const N = 2 * (model === 'hexagon' ? A + B + C - 1 : n);
    const order = N / 2;
    const constant = weights[0][0] > 0 && weights.every(row => row.every(x => x === weights[0][0]));
    const fair = model === 'aztec' && !gaps.length && constant;
    const packed = order * (order + 1) * (2 * order + 1) * 8 / 6 > cacheBytes;
    const ends = packed && !fair ? blocks(order, blockBytes ?? Math.max(cacheBytes, 6 * N * N)) : [order];
    const report = stage => progress && (ratio => progress(stage, ratio));
    const key = JSON.stringify([model, sides, weights]);
    if (gaps.length && key !== previousKey) {
      previousLogZ = constant ? uniformLogZ(config, weights[0][0])
        : reduce(edgeWeights(config, weights, N), N, null, report('Unrestricted tilings'));
      previousKey = key;
    }
    function run(levels, block, random) {
      const w = edgeWeights(config, weights, N);
      if (gaps.length) removeGaps(config, w, N);
      const stage = ends.length === 1 ? 'Reducing weights' : 'Reducing block ' + (block + 1) + ' of ' + ends.length;
      return reduce(w, N, levels, report(stage), (ends[block - 1] || 0) + 1, ends[block], random);
    }
    let cached = fair ? null : [];
    const logZ = fair ? uniformLogZ(config, weights[0][0]) : run(cached, 0, packed ? Math.random : null);
    if (!gaps.length) {
      previousLogZ = logZ;
      previousKey = key;
    }
    const logZ0 = previousLogZ;
    if (logZ0 === -Infinity) throw new RangeError('The weights allow no tiling');
    const logP = Math.min(0, logZ - logZ0);
    const possible = logZ !== -Infinity;
    if (!possible) cached = null;
    function sampleArray(random = Math.random) {
      if (!possible) return null;
      const m = new Uint8Array((N + 2) ** 2);
      for (let block = 0; block < ends.length; block++) {
        let levels = cached;
        if (packed && !fair) {
          cached = null;
          if (!levels || random !== Math.random) {
            levels = [];
            run(levels, block, random);
          }
        }
        shuffle(m, levels, N, random, (ends[block - 1] || 0) + 1, ends[block], report('Shuffling'));
      }
      return m;
    }
    function sample(random) {
      const m = sampleArray(random);
      return m && ((x, y) => m[x + y * (N + 2)]);
    }
    return {N, logZ, logZ0, logP, possible, sample, sampleArray};
  }

  return {prepare, inHexagon, bounds};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = TilingGaps;
