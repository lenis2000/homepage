// APPROVED: Do not modify without explicit user request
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

    const sampler = await lakeLozenges;
    await Promise.all(panels.map(async panel => {
        panel.region = await sampler.load(panel.file);
    }));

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
        const finish = grid => {
            if (signal.aborted) return;
            panel.dimers = panel.region.dimers(grid);
            paint(panel);
        };
        if (!sampler.canRunWorker) return finish(panel.region.draw());
        panel.region.drawInWorker(signal).then(finish, error => {
            if (signal.aborted) return;
            console.warn('Arctic worker unavailable, sampling locally', error);
            finish(panel.region.draw());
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

    function curves(k) {
        for (const el of document.querySelectorAll('#surfaces-arctic .ac-curve')) {
            el.style.opacity = k >= 1 ? 1 : 0;
        }
    }

    window.addEventListener('resize', () => { if (visit) show(); });
    window.slideEngine.registerSimulation('surfaces-arctic', {
        steps: 1,
        onSlideEnter() { show(); curves(0); },
        reset() { show(); curves(0); },
        onStep: curves,
        onStepBack: curves,
        onSlideLeave() {
            visit?.abort();
            visit = null;
        }
    }, 0);
}

initArcticCircleSim().catch(err => console.error('Arctic circle:', err));
