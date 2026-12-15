// Sample the ellipse, cardioid and general polygon in parallel. Each worker
// receives copies of its own WASM extremal grids, never shared sampler state.
async function initArcticCircleSim() {
    'use strict';

    const panels = [
        { name: 'hex', file: 'hex' },
        { name: 'cardio', file: 'cardio', angle: -Math.PI / 3 },
        { name: 'general', file: 'shape_for_arctic' }
    ];
    for (const panel of panels) {
        panel.canvas = document.getElementById('ac-' + panel.name + '-canvas');
        if (!panel.canvas) return;
        panel.ctx = panel.canvas.getContext('2d');
    }
    const [green, blue, black] = ColorSchemes.find(s => s.name === 'IPAM').colors;
    const colors = [blue, black, green];

    const [sampler, wasm] = await Promise.all([
        import('/js/lozenge-cftp.js'),
        LozengeModule(),
        ...panels.map(async panel => {
            const response = await fetch('/letters/' + panel.file + '.json');
            if (!response.ok) throw new Error('Could not load ' + panel.file);
            panel.triangles = (await response.json()).triangles;
        })
    ]);

    // Geometry helpers
    const slope = 1 / Math.sqrt(3);
    const deltaC = 2 / Math.sqrt(3);
    function getVertex(n, j) { return { x: n, y: slope * n + j * deltaC }; }

    function getLozengeVerts(dimer) {
        const { bn, bj, t } = dimer;
        if (t === 0) {
            return [getVertex(bn, bj), getVertex(bn+1, bj), getVertex(bn+1, bj-1), getVertex(bn, bj-1)];
        } else if (t === 1) {
            return [getVertex(bn, bj), getVertex(bn+1, bj-1), getVertex(bn+1, bj-2), getVertex(bn, bj-1)];
        } else {
            return [getVertex(bn-1, bj), getVertex(bn, bj), getVertex(bn+1, bj-1), getVertex(bn, bj-1)];
        }
    }

    function toCanvas(x, y, centerX, centerY, scale) {
        return [centerX + x * scale, centerY - y * scale];
    }

    function resize(canvas, ctx) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w === 0 || h === 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(ctx, canvas, dimerList, colors, angle) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);

        if (dimerList.length === 0) return;

        // Precompute all vertex positions
        const allVerts = dimerList.map(d => getLozengeVerts(d));

        // Rotate around centroid if angle given
        if (angle) {
            let cx = 0, cy = 0, count = 0;
            for (const verts of allVerts) {
                for (const v of verts) { cx += v.x; cy += v.y; count++; }
            }
            cx /= count; cy /= count;
            const cos = Math.cos(angle), sin = Math.sin(angle);
            for (const verts of allVerts) {
                for (const v of verts) {
                    const dx = v.x - cx, dy = v.y - cy;
                    v.x = cx + dx * cos - dy * sin;
                    v.y = cy + dx * sin + dy * cos;
                }
            }
        }

        // Compute bounds
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const verts of allVerts) {
            for (const v of verts) {
                if (v.x < minX) minX = v.x;
                if (v.x > maxX) maxX = v.x;
                if (v.y < minY) minY = v.y;
                if (v.y > maxY) maxY = v.y;
            }
        }

        const worldW = maxX - minX;
        const worldH = maxY - minY;
        const padding = 0.1;
        const scale = Math.min(w / (worldW * (1 + padding)), h / (worldH * (1 + padding)));
        const centerX = w / 2 - (minX + maxX) / 2 * scale;
        const centerY = h / 2 + (minY + maxY) / 2 * scale;

        for (let i = 0; i < dimerList.length; i++) {
            const verts = allVerts[i];
            const canvasVerts = verts.map(v => toCanvas(v.x, v.y, centerX, centerY, scale));

            ctx.fillStyle = colors[dimerList[i].t];
            ctx.beginPath();
            ctx.moveTo(canvasVerts[0][0], canvasVerts[0][1]);
            for (let j = 1; j < canvasVerts.length; j++) {
                ctx.lineTo(canvasVerts[j][0], canvasVerts[j][1]);
            }
            ctx.closePath();
            ctx.fill();

        }
    }

    // The WASM module is only used for the geometry and extremal states.
    // Each call copies both grids before the next region is initialized.
    function prepare(panel) {
        const read = ptr => {
            try { return JSON.parse(wasm.UTF8ToString(ptr)); }
            finally { wasm._freeString(ptr); }
        };
        const triangles = panel.triangles;
        const ptr = wasm._malloc(triangles.length * 12);
        try {
            triangles.forEach(({ n, j, type }, i) => {
                wasm.setValue(ptr + i * 12, n, 'i32');
                wasm.setValue(ptr + i * 12 + 4, j, 'i32');
                wasm.setValue(ptr + i * 12 + 8, type, 'i32');
            });
            if (read(wasm._initFromTriangles(ptr, 3 * triangles.length)).status !== 'valid') {
                throw new Error('Invalid region: ' + panel.file);
            }
        } finally { wasm._free(ptr); }
        read(wasm._initCFTP());
        panel.bounds = read(wasm._getGridBounds());
        panel.black = triangles.filter(t => t.type === 1);
        const { size, strideJ } = panel.bounds;
        function copyGrid(addr) {
            if (!addr) throw new Error('Missing extremal state');
            try { return Int32Array.from({ length: size }, (_, i) => wasm.getValue(addr + i * 4, 'i32')); }
            finally { wasm._free(addr); }
        }
        // Start close to the measured coupling times for these fixed regions.
        // A failed coupling still doubles backwards and replays the suffix.
        panel.input = { strideJ, initialSteps: 2 ** Math.ceil(Math.log2(size)),
            minGrid: copyGrid(wasm._getCFTPMinGridData()),
            maxGrid: copyGrid(wasm._getCFTPMaxGridData()) };
    }

    function paint({ canvas, ctx, dimers, angle }) {
        if (dimers) return draw(ctx, canvas, dimers, colors, angle);
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#555';
        ctx.font = getComputedStyle(canvas.closest('.lk-live')).font;
        ctx.textAlign = 'center';
        ctx.fillText('Sampling…', w / 2, h / 2);
    }

    function sample(panel, signal) {
        if (!panel.input) prepare(panel);
        function finish({ grid }) {
            if (signal.aborted) return;
            panel.dimers = sampler.gridToDimers(grid, panel.bounds, panel.black);
            paint(panel);
        }
        if (window.slideEngine.mode === 'print' || typeof Worker === 'undefined') {
            finish(sampler.sampleUniformLozenges(panel.input));
            return;
        }
        sampler.sampleInWorkers(panel.input, { signal, onSample: finish }).catch(error => {
            if (signal.aborted) return;
            console.warn('Arctic worker unavailable, sampling locally', error);
            finish(sampler.sampleUniformLozenges(panel.input));
        });
    }

    let visit;
    function show() {
        for (const id of ['ac-frozen-pane', 'ac-liquid-pane', 'ac-boundary-pane']) {
            document.getElementById(id).style.display = '';
        }
        for (const panel of panels) {
            resize(panel.canvas, panel.ctx);
            paint(panel);
        }
        if (visit) return;
        visit = new AbortController();
        for (const panel of panels) {
            if (!panel.dimers) sample(panel, visit.signal);
        }
    }

    if (!window.slideEngine) {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    }
    window.addEventListener('resize', () => { if (visit) show(); });
    window.slideEngine.registerSimulation('surfaces-arctic', {
        onSlideEnter: show,
        reset: show,
        onSlideLeave() {
            visit?.abort();
            visit = null;
        }
    }, 0);
}

function startArcticSlide() {
    initArcticCircleSim().catch(err => console.error('Arctic circle:', err));
}

if (typeof LozengeModule !== 'undefined') startArcticSlide();
else window.addEventListener('wasm-loaded', startArcticSlide, { once: true });
