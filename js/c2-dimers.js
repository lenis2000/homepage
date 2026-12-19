// Shared by the Glauber and CFTP pages. Only the matching changes between
// frames. Keep the graph in the same black-triangle order as the WASM grid.
class C2DimerFrames {
    loadGeometry() {
        const ptr = this.exportDimersWasm();
        const json = Module.UTF8ToString(ptr);
        this.freeStringWasm(ptr);
        const {boundary, black, white} = JSON.parse(json);
        this.boundary = boundary;
        this.blackTriangles = black;
        this.whiteTriangles = white;
        const byPosition = new Map(white.map(w => [`${w.n},${w.j}`, w]));
        this.neighbors = black.map(({n, j}) => [
            byPosition.get(`${n},${j}`),
            byPosition.get(`${n},${j - 1}`),
            byPosition.get(`${n - 1},${j}`)
        ]);
        this.refreshDimers();
    }

    refreshDimers() {
        this.readMatching(Module._getDimerTypes(), this.dimers);
    }

    readMatching(ptr, output) {
        const types = Module.HEAP8;
        let count = 0;
        for (let i = 0; i < this.blackTriangles.length; ++i) {
            const t = types[ptr + i];
            if (t === -1) continue; // unmatched black triangle
            const b = this.blackTriangles[i];
            const w = this.neighbors[i][t];
            const d = output[count] ??= {};
            d.index = i;
            d.bn = b.n;
            d.bj = b.j;
            d.wn = w.n;
            d.wj = w.j;
            d.t = t;
            ++count;
        }
        output.length = count;
        return output;
    }
}

class C2DimerRenderer {
    drawGrid(ctx, sim, centerX, centerY, scale) {
        const slope = 1 / Math.sqrt(3), deltaC = 2 / Math.sqrt(3);
        // Draw triangular lattice grid
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const v of sim.boundary) {
            minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
            minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
        }
        const gridMinN = Math.floor(minX) - 1;
        const gridMaxN = Math.ceil(maxX) + 1;
        const gridMinJ = Math.floor(minY / deltaC) - gridMaxN - 2;
        const gridMaxJ = Math.ceil(maxY / deltaC) + gridMaxN + 2;

        ctx.strokeStyle = 'rgba(150, 150, 150, 0.3)';
        ctx.lineWidth = 1;
        // Vertical lines
        for (let k = gridMinN; k <= gridMaxN; k++) {
            const y1 = slope * k + gridMinJ * deltaC - 2;
            const y2 = slope * k + gridMaxJ * deltaC + 2;
            const [x1c, y1c] = this.toCanvas(k, y1, centerX, centerY, scale);
            const [x2c, y2c] = this.toCanvas(k, y2, centerX, centerY, scale);
            ctx.beginPath(); ctx.moveTo(x1c, y1c); ctx.lineTo(x2c, y2c); ctx.stroke();
        }
        // +30° lines
        for (let k = gridMinJ - 5; k <= gridMaxJ + 5; k++) {
            const cVal = k * deltaC;
            const [x1c, y1c] = this.toCanvas(gridMinN - 2, slope * (gridMinN - 2) + cVal, centerX, centerY, scale);
            const [x2c, y2c] = this.toCanvas(gridMaxN + 2, slope * (gridMaxN + 2) + cVal, centerX, centerY, scale);
            ctx.beginPath(); ctx.moveTo(x1c, y1c); ctx.lineTo(x2c, y2c); ctx.stroke();
        }
        // -30° lines
        for (let k = gridMinJ - 5; k <= gridMaxJ + 5; k++) {
            const cVal = k * deltaC;
            const [x1c, y1c] = this.toCanvas(gridMinN - 2, -slope * (gridMinN - 2) + cVal, centerX, centerY, scale);
            const [x2c, y2c] = this.toCanvas(gridMaxN + 2, -slope * (gridMaxN + 2) + cVal, centerX, centerY, scale);
            ctx.beginPath(); ctx.moveTo(x1c, y1c); ctx.lineTo(x2c, y2c); ctx.stroke();
        }

        // Draw hex graph edges (gray)
        ctx.strokeStyle = 'rgba(100, 100, 100, 0.4)';
        ctx.lineWidth = 1;
        for (let i = 0; i < sim.blackTriangles.length; ++i) {
            const b = sim.blackTriangles[i];
            const [bcx, bcy] = this.toCanvas(b.cx, b.cy, centerX, centerY, scale);
            for (const w of sim.neighbors[i]) {
                if (w) {
                    const [wcx, wcy] = this.toCanvas(w.cx, w.cy, centerX, centerY, scale);
                    ctx.beginPath(); ctx.moveTo(bcx, bcy); ctx.lineTo(wcx, wcy); ctx.stroke();
                }
            }
        }
    }

    drawDimerView(ctx, sim, palette, centerX, centerY, scale) {
        const totalVertices = sim.blackTriangles.length + sim.whiteTriangles.length;

        // Only cache the live canvas. Exports have an independent scale and
        // can be much larger. The graph stays fixed for the entire matching run.
        const canvas = this.canvas;
        if (canvas && ctx.canvas === canvas && totalVertices >= 2000) {
            const background = ctx.fillStyle;
            const cache = this.gridCache;
            if (cache && cache.boundary === sim.boundary && cache.background === background) {
                ctx.save();
                ctx.resetTransform();
                ctx.drawImage(cache.image, 0, 0);
                ctx.restore();
            } else {
                this.drawGrid(ctx, sim, centerX, centerY, scale);
                const image = document.createElement('canvas');
                image.width = canvas.width;
                image.height = canvas.height;
                const willReadFrequently = ctx.getContextAttributes?.().willReadFrequently;
                image.getContext('2d', {willReadFrequently}).drawImage(canvas, 0, 0);
                this.gridCache = {boundary: sim.boundary, background, image};
            }
        } else {
            this.drawGrid(ctx, sim, centerX, centerY, scale);
        }

        // Draw dimer edges (black, not colored by type)
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        for (const dimer of sim.dimers) {
            const bc = sim.blackTriangles[dimer.index];
            const wc = sim.neighbors[dimer.index][dimer.t];
            if (bc && wc) {
                const [bcx, bcy] = this.toCanvas(bc.cx, bc.cy, centerX, centerY, scale);
                const [wcx, wcy] = this.toCanvas(wc.cx, wc.cy, centerX, centerY, scale);
                ctx.beginPath(); ctx.moveTo(bcx, bcy); ctx.lineTo(wcx, wcy); ctx.stroke();
            }
        }

        // Only draw vertices if total count <= 120
        if (totalVertices <= 120) {
            for (const b of sim.blackTriangles) {
                const [cx, cy] = this.toCanvas(b.cx, b.cy, centerX, centerY, scale);
                ctx.fillStyle = '#000';
                ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 2 * Math.PI); ctx.fill();
            }
            for (const w of sim.whiteTriangles) {
                const [cx, cy] = this.toCanvas(w.cx, w.cy, centerX, centerY, scale);
                ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
            }
        }
    }
}
