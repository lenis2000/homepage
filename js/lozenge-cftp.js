// Uniform lozenges only. The two starting matchings come from the WASM sampler.
// One bit per black triangle in each of three masks, one mask per orientation.
// Within column n, word r holds heights j = r, r + width, r + 2*width, ...
// Spacing them by at least two makes the 32 flips in a word disjoint.
export function sampleUniformLozenges({ minGrid, maxGrid, strideJ, initialSteps = 1 }, progress) {
    if (!Number.isInteger(strideJ) || strideJ < 1 || !minGrid.length ||
        minGrid.length !== maxGrid.length || minGrid.length % strideJ ||
        !Number.isSafeInteger(initialSteps) || initialSteps < 1) {
        throw new Error('Invalid lozenge CFTP input');
    }
    if (minGrid.every((v, i) => v === maxGrid[i])) return { grid: minGrid.slice(), steps: 0 };

    const width = Math.max(2, Math.ceil(strideJ / 32));
    const size = minGrid.length / strideJ * width;

    function pack(grid) {
        const masks = [new Int32Array(size), new Int32Array(size), new Int32Array(size)];
        for (let i = 0; i < grid.length; i++) {
            if (grid[i] < 0) continue;  // outside the region
            const j = i % strideJ;
            const word = Math.floor(i / strideJ) * width + j % width;
            masks[grid[i]][word] |= 1 << Math.floor(j / width);
        }
        return masks;
    }

    // Around (n,j), the black triangles A=(n,j), B=(n,j+1), C=(n-1,j+1)
    // admit the flip (2,1,0) <-> (0,2,1). Set each flippable hexagon to
    // the orientation chosen by its fair coin, shared by both chains.
    function update(masks, a, b, c, shift, coins) {
        const zero = masks[0], one = masks[1], two = masks[2];
        const flips = (two[a] & ((one[b] & zero[c]) >>> shift) & coins)
                    | (zero[a] & ((two[b] & one[c]) >>> shift) & ~coins);
        zero[a] ^= flips;
        two[a] ^= flips;
        const next = flips << shift;
        one[b] ^= next;
        two[b] ^= next;
        zero[c] ^= next;
        one[c] ^= next;
    }

    function run(lower, upper, { steps, seed }) {
        // Replay the same xoshiro128** stream whenever this block is revisited.
        let [s0, s1, s2, s3] = seed;
        for (let t = 0; t < steps; t++) {
            for (let a = width; a < size; a++) {
                // At the last word in a column, j+1 wraps to bit i+1 of word 0.
                const shift = (a + 1) % width === 0 ? 1 : 0;
                const b = a + 1 - shift * width, c = b - width;
                const v = Math.imul(s1, 5);
                const coins = Math.imul((v << 7) | (v >>> 25), 9);
                const tmp = s1 << 9;
                s2 ^= s0; s3 ^= s1; s1 ^= s2; s0 ^= s3; s2 ^= tmp;
                s3 = (s3 << 11) | (s3 >>> 21);
                update(lower, a, b, c, shift, coins);
                update(upper, a, b, c, shift, coins);
            }
        }
    }

    function unpack(masks) {
        return minGrid.map((type, i) => {
            if (type < 0) return type;
            const j = i % strideJ;
            const word = Math.floor(i / strideJ) * width + j % width;
            const bit = 1 << Math.floor(j / width);
            return masks.findIndex(mask => mask[word] & bit);
        });
    }

    // Prepend independent blocks, retaining the entire random suffix on a
    // doubling. Test only at time zero, even if the chains met earlier.
    const blocks = [];
    for (let steps = initialSteps; steps <= 2 ** 30; steps *= 2) {
        const seed = new Uint32Array(4);
        do { crypto.getRandomValues(seed); } while (seed.every(v => v === 0));
        blocks.unshift({ steps: blocks.length ? steps / 2 : steps, seed });
        const lower = pack(minGrid), upper = pack(maxGrid);
        for (const block of blocks) run(lower, upper, block);
        if (lower.every((mask, t) => mask.every((v, i) => v === upper[t][i]))) {
            return { grid: unpack(lower), steps };
        }
        if (progress && steps >= 1024) {
            progress({ steps, lower: unpack(lower), upper: unpack(upper) });
        }
    }
    throw new Error('Lozenge CFTP did not coalesce');
}

// Keep the original triangle order for rendering, WASM and height calculations.
export function gridToDimers(grid, { minN, minJ, strideJ }, blackTriangles) {
    return blackTriangles.map(({ n, j }) => {
        const t = grid[(n - minN) * strideJ + j - minJ];
        if (t !== 0 && t !== 1 && t !== 2) throw new Error('Missing lozenge');
        return { bn: n, bj: j, wn: t === 2 ? n - 1 : n, wj: t === 1 ? j - 1 : j, t };
    });
}

// The same module runs in a worker for live samples and synchronously in print.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
    self.onmessage = ({ data }) => {
        const report = data.progress ? state => self.postMessage(state) : null;
        const result = sampleUniformLozenges(data.input, report);
        self.postMessage(result, [result.grid.buffer]);
    };
}

// Reuse a bounded number of workers for averages. Each draw starts with fresh
// seeds. Callers can stop a long sweep immediately, even in the middle of a block.
export async function sampleInWorkers(input, { count = 1, signal, onSample, onProgress }) {
    if (!Number.isSafeInteger(count) || count < 1) throw new RangeError('Invalid sample count');
    const pool = [];
    let cancel;
    try {
        await new Promise((resolve, reject) => {
            cancel = () => reject(new DOMException('Sampling stopped', 'AbortError'));
            if (signal?.aborted) return cancel();
            signal?.addEventListener('abort', cancel, { once: true });
            let started = 0, finished = 0;
            const concurrency = Math.min(count, 4, navigator.hardwareConcurrency || 2);
            for (let i = 0; i < concurrency; i++) {
                const worker = new Worker(import.meta.url, { type: 'module' });
                pool.push(worker);
                // Assign the sample index before the draw. Completion order
                // could bias which height is subtracted in a signed difference.
                let index;
                function start() {
                    if (started >= count) return;
                    index = started++;
                    worker.postMessage({ input, progress: !!onProgress });
                }
                worker.onerror = event => {
                    event.preventDefault();
                    reject(new Error(event.message || 'Unable to load the lozenge worker'));
                };
                worker.onmessage = ({ data }) => {
                    try {
                        if (signal?.aborted) return;
                        if (!data.grid) return onProgress?.(data);
                        onSample(data, index);
                        if (++finished === count) resolve();
                        else start();
                    } catch (err) { reject(err); }
                };
                start();
            }
        });
    } finally {
        signal?.removeEventListener('abort', cancel);
        for (const worker of pool) worker.terminate();
    }
}
