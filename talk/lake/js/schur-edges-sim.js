// Resolve old bookmarks before the slide engine handles the hash.
function redirectLakeKernel() {
    if (location.hash === '#schur-kernel') history.replaceState(history.state, '', '#schur-edges');
}
redirectLakeKernel();
window.addEventListener('hashchange', redirectLakeKernel);

// Both panels use the same notched polygon from Part II. The field compares
// two independent tilings of a finer mesh of that polygon.
Promise.all([lakeLozenges, lakeSurfaces]).then(async ([sampler, surfaces]) => {
    const slide = document.getElementById('schur-edges');
    if (!slide) return;
    const engine = window.slideEngine;
    const airy = slide.querySelector('#schur-airy');
    const field = slide.querySelector('#schur-gff');
    const status = slide.querySelector('#schur-gff-status');
    const ctx = airy.getContext('2d');
    const [green, blue, black, gray] = ColorSchemes.find(s => s.name === 'IPAM').colors;
    const dx = Math.sqrt(3) / 2;
    const notched = await sampler.load('cardio');
    // Match the vertical foreshortening of the field's opening view.
    const camera = [-70, 127, 0];
    const tilt = camera[1] / Math.hypot(...camera);
    const initialSize = 35;
    const noMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let overview, detail, crop, frame, step, entering, view;

    function preparePaths(grid) {
        // In cardio.json the vertical sides are at n = -80, -16 and 64.
        // Each non-horizontal tile joins (n,j) to (n+1,j-t) at its edge midpoints.
        const batches = [], outer = new Path2D();
        const xAt = n => (n + 8) * dx;
        const yAt = (n, j) => 3 - j - n / 2;
        let outerJ = 47, top = Infinity;
        outer.moveTo(xAt(-16), yAt(-16, outerJ) + 0.5);
        // dimers() scans in increasing n. The highest path entering at the
        // notch starts at (-16,47), above the paths from the far left.
        for (const [i, { bn: n, bj: j, t }] of notched.dimers(grid).entries()) {
            // Growing one Path2D across thousands of tiles is slow in Chrome.
            if (i % 256 === 0) batches.push({
                tiles: [new Path2D(), new Path2D(), new Path2D()], paths: new Path2D()
            });
            const { tiles, paths } = batches[batches.length - 1];
            const x = xAt(n), y = yAt(n, j);
            const tile = tiles[t];
            tile.moveTo(x, y);
            if (t === 2) {
                tile.lineTo(x + dx, y + 0.5);
                tile.lineTo(x, y + 1);
                tile.lineTo(x - dx, y + 0.5);
            } else {
                tile.lineTo(x + dx, y + t - 0.5);
                tile.lineTo(x + dx, y + t + 0.5);
                tile.lineTo(x, y + 1);
                paths.moveTo(x, y + 0.5);
                paths.lineTo(x + dx, y + t);
                if (n >= -16 && j === outerJ) {
                    outer.lineTo(x + dx, y + t);
                    top = Math.min(top, y + t);
                    outerJ -= t;
                }
            }
            tile.closePath();
        }
        crop = { x: xAt(32) - 16, y: top - 1.6, w: 32, h: 10 / tilt };

        // Rasterize each scale once, from the same vector paths. The zoom
        // only has to move the two images, even on a large projector.
        function render(bounds, resolution, close) {
            const canvas = document.createElement('canvas');
            canvas.width = bounds.w * resolution;
            canvas.height = bounds.h * resolution;
            const c = canvas.getContext('2d');
            c.fillStyle = 'white';
            c.fillRect(0, 0, canvas.width, canvas.height);
            c.scale(resolution, resolution);
            c.translate(-bounds.x, -bounds.y);
            c.lineJoin = 'round';
            [blue, black, green].forEach((color, t) => {
                // Lighten the carriers in the zoom so the eye follows each path
                // across both orientations of lozenge.
                if (close) c.globalAlpha = t === 2 ? 0.62 : 0.3;
                c.fillStyle = color;
                c.lineWidth = close ? 0.035 : 0.045;
                c.strokeStyle = !close && t === 1 ? gray : black;
                for (const { tiles } of batches) {
                    c.fill(tiles[t]);
                    c.stroke(tiles[t]);
                }
            });
            c.globalAlpha = 1;
            c.lineCap = 'round';
            c.lineWidth = close ? 0.28 : 0.26;
            c.strokeStyle = close ? black : gray;
            for (const { paths } of batches) c.stroke(paths);
            c.lineWidth = close ? 0.54 : 1.26;
            c.strokeStyle = black;
            c.stroke(outer);
            c.lineWidth = close ? 0.35 : 0.74;
            c.strokeStyle = '#ff1010';
            c.stroke(outer);
            return canvas;
        }
        overview = render({ x: -64, y: -60, w: 128, h: 120 }, 12, false);
        detail = render(crop, 64, true);
    }

    function paint(t) {
        const unit = (initialSize * (1 - t) + 20 * t / tilt) / 120;
        const vertical = unit * tilt;
        const cy = 18 + 7.5 * t;
        ctx.setTransform(40, 0, 0, 40, 0, 0);
        ctx.clearRect(0, 0, 44, 36);
        ctx.drawImage(overview, 22 - 64 * unit, cy - 60 * vertical, 128 * unit, 120 * vertical);
        const x = 22 + crop.x * unit, y = cy + crop.y * vertical;
        ctx.lineWidth = 0.24;
        ctx.strokeStyle = 'white';
        ctx.strokeRect(x, y, crop.w * unit, crop.h * vertical);
        ctx.lineWidth = 0.12;
        ctx.strokeStyle = black;
        ctx.strokeRect(x, y, crop.w * unit, crop.h * vertical);
        if (t === 0) return;
        const margin = 1.27; // Align the outer stroke with the slide title.
        const left = x + (margin - x) * t, upper = y + (0.4 - y) * t;
        const width = crop.w * unit * (1 - t) + (44 - 2 * margin) * t;
        const height = width * crop.h * tilt / crop.w;
        ctx.strokeStyle = '#7991a9';
        ctx.lineWidth = 0.14;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(left, upper + height);
        ctx.moveTo(x + crop.w * unit, y);
        ctx.lineTo(left + width, upper + height);
        ctx.stroke();
        ctx.drawImage(detail, left, upper, width, height);
        ctx.strokeStyle = black;
        ctx.strokeRect(left, upper, width, height);
    }

    function build(next) {
        cancelAnimationFrame(frame);
        const zoom = !entering && next === 1 && step === 0 && engine.mode === 'main' && !noMotion.matches;
        step = next;
        if (!overview) return;
        if (!zoom) return paint(step);
        const start = performance.now();
        function tick(now) {
            const t = Math.min(1, Math.max(0, (now - start) / 880));
            paint(t * t * (3 - 2 * t));
            if (t < 1) frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
    }

    const factor = 3;  // 10,752 lozenges in the preview, 96,768 in the fine mesh.
    let region, difference, matching, scale, started = false;

    function heightDifference(a, b, stride) {
        // Along a vertical lattice edge the height increases by one exactly
        // when it is covered by a horizontal lozenge. The two boundary
        // heights agree, so a column sum gives the difference at each vertex.
        const result = new Int8Array(a.length);
        for (let n = 0; n < a.length; n += stride) {
            let h = 0;
            for (let i = n; i < n + stride; i++) {
                h += (a[i] === 2) - (b[i] === 2);
                result[i] = h;
            }
        }
        return result;
    }

    function fieldGeometry({ minGrid, strideJ: s }, delta, refinement) {
        const positions = new Float32Array(3 * minGrid.length);
        const colors = new Float32Array(positions.length);
        const indices = new Uint32Array(6 * minGrid.reduce((n, t) => n + (t >= 0), 0));
        const used = new Uint8Array(minGrid.length);
        let p = 0;
        // Use the actual triangular domain, including its reentrant corners.
        // Every black triangle has one of three possible white partners.
        minGrid.forEach((t, i) => {
            if (t < 0) return;
            const j = t === 0 ? i : t === 1 ? i - 1 : i - s;
            indices[p++] = i - 1;
            indices[p++] = i + s - 1;
            indices[p++] = i;
            indices[p++] = j;
            indices[p++] = j + s - 1;
            indices[p++] = j + s;
        });
        for (const v of indices) used[v] = 1;
        // Keep the flat facets light gray under the scene lights, right up to the boundary.
        const zero = new THREE.Color(gray).multiplyScalar(0.88);
        const high = new THREE.Color(green), low = new THREE.Color(blue);
        const color = new THREE.Color();
        const box = new THREE.Box3();
        const point = new THREE.Vector3();
        used.forEach((present, v) => {
            if (!present) return;
            const n = Math.floor(v / s), j = v % s, h = delta[v] / Math.SQRT2;
            // Exaggerate the vertical scale to see individual fluctuations.
            point.set((j + n / 2) / refinement, 2.5 * h, n * dx / refinement);
            box.expandByPoint(point);
            point.toArray(positions, 3 * v);
            color.copy(zero);
            if (h) color.lerp(h > 0 ? high : low, Math.tanh(1.95 * Math.abs(h)));
            color.toArray(colors, 3 * v);
        });
        const geometry = new THREE.BufferGeometry();
        geometry.setIndex(new THREE.BufferAttribute(indices, 1));
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        box.getCenter(point);
        geometry.translate(-point.x, 0, -point.z);
        return geometry;
    }

    function showSamples() {
        if (!difference || !slide.classList.contains('active')) return;
        if (!overview) {
            preparePaths(matching);
            paint(step);
        }
        if (!view) {
            view = surfaces.createView(field);
            // The polygon spans 120 lattice units in a panel 36 slide units high.
            view.move(camera, [0, 0, 0], 120 * 36 / initialSize);
        }
        view.show(fieldGeometry(region, difference, scale));
        status.textContent = scale === factor ? '' : 'Sampling finer mesh…';
    }

    function sendSamples() {
        if (engine.mode === 'main' && matching) {
            engine.channel?.postMessage({ type: 'lake-edge-samples', matching, difference, scale });
        }
    }

    // Draw on first entry, with no stored samples. Keep the two panels
    // unchanged through the zoom and reverse navigation in this run.
    async function sample() {
        started = true;
        const fine = notched.refine(factor);
        let pair;
        if (sampler.canRunWorker) {
            // Even the small draws can stall a slide change on the main thread.
            const draw = shape => shape.drawInWorker().catch(() => shape.draw());
            const [a, b] = await Promise.all([draw(notched), draw(notched)]);
            matching = a;
            region = notched;
            scale = 1;
            difference = heightDifference(a, b, notched.strideJ);
            sendSamples();
            showSamples();
            try {
                pair = await Promise.all([fine.drawInWorker(), fine.drawInWorker()]);
            } catch (error) {
                status.textContent = 'Coarse mesh';
                console.warn('Could not sample the finer mesh', error);
                return;
            }
        } else {
            // Print captures the canvas synchronously.
            matching = notched.draw();
            pair = [fine.draw(), fine.draw()];
        }
        region = fine;
        scale = factor;
        difference = heightDifference(pair[0], pair[1], fine.strideJ);
        sendSamples();
        showSamples();
    }

    // The two presenter frames follow the actual draws on the projector.
    engine.channel?.addEventListener('message', ({ data }) => {
        if (data.type === 'lake-edge-request') sendSamples();
        if (engine.mode !== 'mirror' || data.type !== 'lake-edge-samples') return;
        ({ matching, difference, scale } = data);
        region = scale === 1 ? notched : notched.refine(scale);
        showSamples();
    });
    engine.registerSimulation(slide.id, {
        steps: 1,
        onSlideEnter() {
            // A backward jump restores step 1 synchronously, before the next keypress.
            entering = true;
            queueMicrotask(() => { entering = false; });
            step = 0;
            if (engine.mode === 'mirror' && engine.channel) {
                engine.channel.postMessage({ type: 'lake-edge-request' });
                if (!matching) status.textContent = 'Live samples on entry';
            } else if (!started) return sample();
            if (overview) paint(0);
            showSamples();
        },
        reset() { if (step !== 0) build(0); },
        onStep: build,
        onStepBack: build,
        onSlideLeave() {
            cancelAnimationFrame(frame);
            view?.dispose();
            view = null;
        }
    }, 0);
});
